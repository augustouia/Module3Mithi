/**
 * M3 Delivery Schedule Receive API
 * POST /api/m3-inventory-scheduling/delivery-schedules/[id]/receive
 * Receive items from a delivery schedule, update inventory, create movements and audit trail
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@lib/db/mysql';
import { ReceiveDeliveryItemInput, ApiResponse } from '@shared/types/m3-inventory-scheduling';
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
    const deliveryId = parseInt(id);
    if (isNaN(deliveryId)) return NextResponse.json({ success: false, error: 'Invalid ID' }, { status: 400 });

    const body = await request.json() as { items: ReceiveDeliveryItemInput[] };
    const { items } = body;

    if (!items?.length) {
      return NextResponse.json({ success: false, error: 'No items to receive' }, { status: 400 });
    }

    const db = getDb();
    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      // Check delivery exists and get details
      const [delivery] = await conn.execute<RowDataPacket[]>(
        `SELECT * FROM \`m3_delivery_schedules\` WHERE \`id\` = ?`,
        [deliveryId]
      );

      if (!delivery.length) {
        return NextResponse.json({ success: false, error: 'Delivery schedule not found' }, { status: 404 });
      }

      // Check warehouse access
      if (staff.warehouseId && !can(staff, 'INVENTORY_STAFF') && delivery[0].warehouse_id !== staff.warehouseId) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }

      // Get delivery items to validate
      const [deliveryItems] = await conn.execute<RowDataPacket[]>(
        `SELECT * FROM \`m3_delivery_schedule_items\` WHERE \`delivery_schedule_id\` = ?`,
        [deliveryId]
      );

      const deliveryItemMap = new Map(deliveryItems.map(di => [di.id, di]));

      const receivedItems: any[] = [];
      let totalExpected = 0;
      let totalReceived = 0;

      for (const item of items) {
        const deliveryItem = deliveryItemMap.get(item.item_id);
        if (!deliveryItem) {
          throw new Error(`Delivery item ${item.item_id} not found`);
        }

        const receivedQty = item.received_qty;
        if (receivedQty <= 0) {
          throw new Error(`Received quantity must be > 0 for item ${item.item_id}`);
        }

        // Check not over-receiving
        const remaining = deliveryItem.expected_qty - deliveryItem.received_qty;
        if (receivedQty > remaining) {
          throw new Error(`Cannot receive ${receivedQty}, only ${remaining} remaining for item ${item.item_id}`);
        }

        // Update delivery item received_qty
        const newReceivedQty = deliveryItem.received_qty + receivedQty;
        await conn.execute(
          `UPDATE \`m3_delivery_schedule_items\` SET \`received_qty\` = ?, \`lot_number\` = COALESCE(?, \`lot_number\`), \`expiry_date\` = COALESCE(?, \`expiry_date\`), \`bin_code\` = COALESCE(?, \`bin_code\`), \`notes\` = COALESCE(?, \`notes\`) WHERE \`id\` = ?`,
          [newReceivedQty, item.lot_number || null, item.expiry_date || null, item.bin_code || null, item.notes || null, item.item_id]
        );

        // Update inventory
        const [inventory] = await conn.execute<RowDataPacket[]>(
          `SELECT * FROM \`inventory\` WHERE \`product_id\` = ? AND \`warehouse_id\` = ?`,
          [deliveryItem.product_id, deliveryItem.warehouse_id]
        );

        let qtyBefore = 0;
        if (inventory.length) {
          qtyBefore = inventory[0].quantity || 0;
          await conn.execute(
            `UPDATE \`inventory\` SET \`quantity\` = \`quantity\` + ? WHERE \`product_id\` = ? AND \`warehouse_id\` = ?`,
            [receivedQty, deliveryItem.product_id, deliveryItem.warehouse_id]
          );
        } else {
          // Create inventory record
          await conn.execute(
            `INSERT INTO \`inventory\` (\`product_id\`, \`warehouse_id\`, \`quantity\`, \`reserved\`, \`status\`) VALUES (?, ?, ?, 0, 'active')`,
            [deliveryItem.product_id, deliveryItem.warehouse_id, receivedQty]
          );
        }

        // Get qty after
        const [inventoryAfter] = await conn.execute<RowDataPacket[]>(
          `SELECT * FROM \`inventory\` WHERE \`product_id\` = ? AND \`warehouse_id\` = ?`,
          [deliveryItem.product_id, deliveryItem.warehouse_id]
        );
        const qtyAfter = inventoryAfter[0]?.quantity || receivedQty;

        // Create inventory movement
        const movementRef = `MOV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
        await conn.execute(
          `INSERT INTO \`inventory_movements\`
            (\`reference\`, \`product_id\`, \`from_warehouse_id\`, \`to_warehouse_id\`, \`quantity\`, \`movement_type\`, \`reference_type\`, \`reference_id\`, \`performed_by\`, \`notes\`)
           VALUES (?, ?, NULL, ?, ?, 'RECEIPT', 'DELIVERY_SCHEDULE', ?, ?, ?)`,
          [movementRef, deliveryItem.product_id, deliveryItem.warehouse_id, receivedQty, deliveryId, staff.id, `Received from delivery ${delivery[0].reference}`]
        );

        // Create audit trail
        const auditRef = `AUD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
        await conn.execute(
          `INSERT INTO \`m3_inventory_audit\`
            (\`reference\`, \`audit_type\`, \`product_id\`, \`warehouse_id\`, \`qty_before\`, \`qty_change\`, \`qty_after\`, \`related_entity_type\`, \`related_entity_id\`, \`performed_by\`, \`performed_by_role\`, \`reason\`, \`notes\`)
           VALUES (?, 'DELIVERY_RECEIVED', ?, ?, ?, ?, ?, 'DELIVERY_SCHEDULE', ?, ?, ?, 'Delivery receipt', ?)`,
          [auditRef, deliveryItem.product_id, deliveryItem.warehouse_id, qtyBefore, receivedQty, qtyAfter, deliveryId, staff.id, 'WAREHOUSE_PERSONNEL', `Received ${receivedQty} units from delivery ${delivery[0].reference}`]
        );

        receivedItems.push({
          item_id: item.item_id,
          product_id: deliveryItem.product_id,
          warehouse_id: deliveryItem.warehouse_id,
          received_qty: receivedQty,
          lot_number: item.lot_number,
          expiry_date: item.expiry_date,
          bin_code: item.bin_code,
        });

        totalExpected += deliveryItem.expected_qty;
        totalReceived += receivedQty;
      }

      // Update delivery status
      let newStatus = delivery[0].status;
      if (totalReceived >= totalExpected) {
        newStatus = 'RECEIVED';
      } else if (totalReceived > 0) {
        newStatus = 'PARTIAL';
      }

      await conn.execute(
        `UPDATE \`m3_delivery_schedules\` SET \`status\` = ?, \`actual_received_at\` = CASE WHEN ? = 'RECEIVED' THEN NOW() ELSE \`actual_received_at\` END WHERE \`id\` = ?`,
        [newStatus, newStatus, deliveryId]
      );

      await conn.commit();

      return NextResponse.json({
        success: true,
        data: {
          received_items: receivedItems,
          delivery_status: newStatus,
          total_expected: totalExpected,
          total_received: totalReceived,
        },
        message: 'Items received successfully'
      });
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  } catch (error: any) {
    console.error('[Delivery Receive POST]', error);
    return NextResponse.json({ success: false, error: error.message || 'Internal server error' }, { status: 500 });
  }
}