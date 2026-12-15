/**
 * M3 Stock Schedule Execute API
 * POST /api/m3-inventory-scheduling/stock-schedules/[id]/execute
 * Execute a stock schedule (replenishment, transfer, allocation)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@lib/db/mysql';
import { ScheduleStatus, ScheduleType, ApiResponse } from '@shared/types/m3-inventory-scheduling';
import { getCurrentStaff } from '@lib/auth/auth';
import { can } from '@lib/wms/permissions';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const staff = await getCurrentStaff();
    if (!staff) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (!can(staff, 'WAREHOUSE_PERSONNEL')) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

    const { id } = await params;
    const scheduleId = parseInt(id);
    if (isNaN(scheduleId)) return NextResponse.json({ success: false, error: 'Invalid ID' }, { status: 400 });

    const db = getDb();
    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      // Get schedule
      const [schedule] = await conn.execute<RowDataPacket[]>(
        `SELECT * FROM \`m3_stock_schedules\` WHERE \`id\` = ?`,
        [scheduleId]
      );

      if (!schedule.length) {
        return NextResponse.json({ success: false, error: 'Stock schedule not found' }, { status: 404 });
      }

      const sched = schedule[0];

      // Check warehouse access
      if (staff.warehouseId && !can(staff, 'INVENTORY_STAFF') && sched.warehouse_id !== staff.warehouseId) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }

      // Check if already executed or cancelled
      if (sched.status === 'COMPLETED') {
        return NextResponse.json({ success: false, error: 'Schedule already completed' }, { status: 400 });
      }
      if (sched.status === 'CANCELLED') {
        return NextResponse.json({ success: false, error: 'Schedule is cancelled' }, { status: 400 });
      }

      // Update status to EXECUTING
      await conn.execute(
        `UPDATE \`m3_stock_schedules\` SET \`status\` = 'EXECUTING' WHERE \`id\` = ?`,
        [scheduleId]
      );

      let executedQty = 0;
      let failureReason = null;

      try {
        // Execute based on schedule type
        if (sched.schedule_type === 'REPLENISHMENT' || sched.schedule_type === 'AVAILABLE_ON') {
          // Make stock available - this is typically just marking as available
          // For AVAILABLE_ON, we might want to move from reserved/pending to available
          // For now, just log the execution
          executedQty = sched.qty_to_make_available || 0;

        } else if (sched.schedule_type === 'TRANSFER') {
          // Transfer stock from source to target warehouse
          if (!sched.source_warehouse_id) {
            throw new Error('Source warehouse required for transfer');
          }

          // Check source inventory
          const [sourceInv] = await conn.execute<RowDataPacket[]>(
            `SELECT * FROM \`inventory\` WHERE \`product_id\` = ? AND \`warehouse_id\` = ?`,
            [sched.product_id, sched.source_warehouse_id]
          );

          if (!sourceInv.length || (sourceInv[0].quantity || 0) < sched.qty_to_make_available) {
            throw new Error('Insufficient stock at source warehouse');
          }

          const qtyToTransfer = sched.qty_to_make_available || 0;

          // Deduct from source
          await conn.execute(
            `UPDATE \`inventory\` SET \`quantity\` = \`quantity\` - ? WHERE \`product_id\` = ? AND \`warehouse_id\` = ?`,
            [qtyToTransfer, sched.product_id, sched.source_warehouse_id]
          );

          // Add to target
          const [targetInv] = await conn.execute<RowDataPacket[]>(
            `SELECT * FROM \`inventory\` WHERE \`product_id\` = ? AND \`warehouse_id\` = ?`,
            [sched.product_id, sched.warehouse_id]
          );

          if (targetInv.length) {
            await conn.execute(
              `UPDATE \`inventory\` SET \`quantity\` = \`quantity\` + ? WHERE \`product_id\` = ? AND \`warehouse_id\` = ?`,
              [qtyToTransfer, sched.product_id, sched.warehouse_id]
            );
          } else {
            await conn.execute(
              `INSERT INTO \`inventory\` (\`product_id\`, \`warehouse_id\`, \`quantity\`, \`reserved\`, \`status\`) VALUES (?, ?, ?, 0, 'active')`,
              [sched.product_id, sched.warehouse_id, qtyToTransfer]
            );
          }

          // Create movement record
          const movementRef = `MOV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
          await conn.execute(
            `INSERT INTO \`inventory_movements\`
              (\`reference\`, \`product_id\`, \`from_warehouse_id\`, \`to_warehouse_id\`, \`quantity\`, \`movement_type\`, \`reference_type\`, \`reference_id\`, \`performed_by\`, \`notes\`)
             VALUES (?, ?, ?, ?, ?, 'TRANSFER', 'STOCK_SCHEDULE', ?, ?, ?)`,
            [movementRef, sched.product_id, sched.source_warehouse_id, sched.warehouse_id, qtyToTransfer, scheduleId, staff.id, `Transfer via stock schedule ${sched.reference}`]
          );

          // Create audit for source (out)
          const [sourceInvBefore] = await conn.execute<RowDataPacket[]>(
            `SELECT * FROM \`inventory\` WHERE \`product_id\` = ? AND \`warehouse_id\` = ?`,
            [sched.product_id, sched.source_warehouse_id]
          );
          const auditRef1 = `AUD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
          await conn.execute(
            `INSERT INTO \`m3_inventory_audit\`
              (\`reference\`, \`audit_type\`, \`product_id\`, \`warehouse_id\`, \`qty_before\`, \`qty_change\`, \`qty_after\`, \`related_entity_type\`, \`related_entity_id\`, \`performed_by\`, \`performed_by_role\`, \`reason\`, \`notes\`)
             VALUES (?, 'TRANSFER', ?, ?, ?, ?, ?, 'STOCK_SCHEDULE', ?, ?, ?, 'Stock transfer out', ?)`,
            [auditRef1, sched.product_id, sched.source_warehouse_id, (sourceInvBefore[0]?.quantity || 0) + qtyToTransfer, -qtyToTransfer, sourceInvBefore[0]?.quantity || 0, scheduleId, staff.id, 'WAREHOUSE_PERSONNEL', `Transfer out via schedule ${sched.reference}`]
          );

          // Create audit for target (in)
          const [targetInvAfter] = await conn.execute<RowDataPacket[]>(
            `SELECT * FROM \`inventory\` WHERE \`product_id\` = ? AND \`warehouse_id\` = ?`,
            [sched.product_id, sched.warehouse_id]
          );
          const auditRef2 = `AUD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
          await conn.execute(
            `INSERT INTO \`m3_inventory_audit\`
              (\`reference\`, \`audit_type\`, \`product_id\`, \`warehouse_id\`, \`qty_before\`, \`qty_change\`, \`qty_after\`, \`related_entity_type\`, \`related_entity_id\`, \`performed_by\`, \`performed_by_role\`, \`reason\`, \`notes\`)
             VALUES (?, 'TRANSFER', ?, ?, ?, ?, ?, 'STOCK_SCHEDULE', ?, ?, ?, 'Stock transfer in', ?)`,
            [auditRef2, sched.product_id, sched.warehouse_id, (targetInvAfter[0]?.quantity || 0) - qtyToTransfer, qtyToTransfer, targetInvAfter[0]?.quantity || 0, scheduleId, staff.id, 'WAREHOUSE_PERSONNEL', `Transfer in via schedule ${sched.reference}`]
          );

          executedQty = qtyToTransfer;

        } else if (sched.schedule_type === 'ALLOCATION') {
          // Allocate stock (reserve for orders)
          const [inventory] = await conn.execute<RowDataPacket[]>(
            `SELECT * FROM \`inventory\` WHERE \`product_id\` = ? AND \`warehouse_id\` = ?`,
            [sched.product_id, sched.warehouse_id]
          );

          if (!inventory.length || (inventory[0].quantity || 0) - (inventory[0].reserved || 0) < sched.qty_to_make_available) {
            throw new Error('Insufficient available stock for allocation');
          }

          const qtyToAllocate = sched.qty_to_make_available || 0;

          // Increase reserved
          await conn.execute(
            `UPDATE \`inventory\` SET \`reserved\` = \`reserved\` + ? WHERE \`product_id\` = ? AND \`warehouse_id\` = ?`,
            [qtyToAllocate, sched.product_id, sched.warehouse_id]
          );

          // Create audit
          const [invAfter] = await conn.execute<RowDataPacket[]>(
            `SELECT * FROM \`inventory\` WHERE \`product_id\` = ? AND \`warehouse_id\` = ?`,
            [sched.product_id, sched.warehouse_id]
          );
          const auditRef = `AUD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
          await conn.execute(
            `INSERT INTO \`m3_inventory_audit\`
              (\`reference\`, \`audit_type\`, \`product_id\`, \`warehouse_id\`, \`qty_before\`, \`qty_change\`, \`qty_after\`, \`reserved_before\`, \`reserved_change\`, \`reserved_after\`, \`related_entity_type\`, \`related_entity_id\`, \`performed_by\`, \`performed_by_role\`, \`reason\`, \`notes\`)
             VALUES (?, 'RESERVATION', ?, ?, ?, 0, ?, ?, ?, ?, 'STOCK_SCHEDULE', ?, ?, ?, 'Stock allocation', ?)`,
            [auditRef, sched.product_id, sched.warehouse_id, invAfter[0]?.quantity || 0, (invAfter[0]?.reserved || 0) - qtyToAllocate, invAfter[0]?.reserved || 0, scheduleId, staff.id, 'WAREHOUSE_PERSONNEL', `Allocated via schedule ${sched.reference}`]
          );

          executedQty = qtyToAllocate;
        }

        // Mark as completed
        await conn.execute(
          `UPDATE \`m3_stock_schedules\`
           SET \`status\` = 'COMPLETED', \`executed_at\` = NOW(), \`executed_by\` = ?, \`qty_to_make_available\` = ?
           WHERE \`id\` = ?`,
          [staff.id, executedQty, scheduleId]
        );

        await conn.commit();

        return NextResponse.json({
          success: true,
          data: {
            schedule_id: scheduleId,
            status: 'COMPLETED',
            executed_at: new Date().toISOString(),
            executed_qty: executedQty,
          },
          message: 'Stock schedule executed successfully'
        });
      } catch (execError: any) {
        // Mark as failed
        await conn.execute(
          `UPDATE \`m3_stock_schedules\`
           SET \`status\` = 'FAILED', \`failure_reason\` = ?
           WHERE \`id\` = ?`,
          [execError.message, scheduleId]
        );
        await conn.commit();

        return NextResponse.json({
          success: false,
          error: execError.message || 'Execution failed'
        }, { status: 500 });
      }
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('[Stock Schedule Execute POST]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}