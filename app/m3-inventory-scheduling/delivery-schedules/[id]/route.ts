/**
 * M3 Delivery Schedule Detail API
 * GET /api/m3-inventory-scheduling/delivery-schedules/[id]
 * PATCH /api/m3-inventory-scheduling/delivery-schedules/[id]
 * DELETE /api/m3-inventory-scheduling/delivery-schedules/[id]
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@lib/db/mysql';
import { DeliverySchedule, DeliveryScheduleItem, DeliveryStatus, ApiResponse } from '@shared/types/m3-inventory-scheduling';
import { getCurrentStaff } from '@lib/auth/auth';
import { can } from '@lib/wms/permissions';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';

// GET /api/m3-inventory-scheduling/delivery-schedules/[id]
export async function GET(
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

    const db = getDb();
    const conn = await db.getConnection();

    try {
      // Get delivery schedule
      const [delivery] = await conn.execute<RowDataPacket[]>(
        `SELECT ds.*, u.\`name\` AS merchant_name, u.\`email\` AS merchant_email, wh.\`code\` AS warehouse_code, wh.\`name\` AS warehouse_name
         FROM \`m3_delivery_schedules\` ds
         LEFT JOIN \`users\` u ON ds.\`merchant_id\` = u.\`id\`
         LEFT JOIN \`warehouses\` wh ON ds.\`warehouse_id\` = wh.\`id\`
         WHERE ds.\`id\` = ?`,
        [deliveryId]
      );

      if (!delivery.length) {
        return NextResponse.json({ success: false, error: 'Delivery schedule not found' }, { status: 404 });
      }

      // Check warehouse access
      if (staff.warehouseId && !can(staff, 'INVENTORY_STAFF') && delivery[0].warehouse_id !== staff.warehouseId) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }

      // Get items
      const [items] = await conn.execute<RowDataPacket[]>(
        `SELECT di.*, p.\`name\` AS product_name, p.\`m3_sku\` AS product_sku, wh.\`name\` AS warehouse_name, sb.\`code\` AS bin_code
         FROM \`m3_delivery_schedule_items\` di
         LEFT JOIN \`products\` p ON di.\`product_id\` = p.\`id\`
         LEFT JOIN \`warehouses\` wh ON di.\`warehouse_id\` = wh.\`id\`
         LEFT JOIN \`storage_bins\` sb ON di.\`storage_bin_id\` = sb.\`id\`
         WHERE di.\`delivery_schedule_id\` = ?`,
        [deliveryId]
      );

      return NextResponse.json({
        success: true,
        data: { ...delivery[0], items }
      });
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('[Delivery Schedule GET]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/m3-inventory-scheduling/delivery-schedules/[id]
export async function PATCH(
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

    const body = await request.json() as { status?: DeliveryStatus; notes?: string };
    const { status, notes } = body;

    const db = getDb();
    const conn = await db.getConnection();

    try {
      // Check existing delivery
      const [existing] = await conn.execute<RowDataPacket[]>(
        `SELECT * FROM \`m3_delivery_schedules\` WHERE \`id\` = ?`,
        [deliveryId]
      );

      if (!existing.length) {
        return NextResponse.json({ success: false, error: 'Delivery schedule not found' }, { status: 404 });
      }

      // Check warehouse access
      if (staff.warehouseId && !can(staff, 'INVENTORY_STAFF') && existing[0].warehouse_id !== staff.warehouseId) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }

      // Build update
      const updates: string[] = [];
      const values: (string | number)[] = [];

      if (status) {
        updates.push('`status` = ?');
        values.push(status);
      }
      if (notes !== undefined) {
        updates.push('`notes` = ?');
        values.push(notes);
      }

      if (updates.length === 0) {
        return NextResponse.json({ success: false, error: 'No fields to update' }, { status: 400 });
      }

      values.push(deliveryId);
      await conn.execute(
        `UPDATE \`m3_delivery_schedules\` SET ${updates.join(', ')} WHERE \`id\` = ?`,
        values
      );

      return NextResponse.json({ success: true, message: 'Delivery schedule updated' });
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('[Delivery Schedule PATCH]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/m3-inventory-scheduling/delivery-schedules/[id]
export async function DELETE(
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

    const db = getDb();
    const conn = await db.getConnection();

    try {
      // Check existing delivery
      const [existing] = await conn.execute<RowDataPacket[]>(
        `SELECT * FROM \`m3_delivery_schedules\` WHERE \`id\` = ?`,
        [deliveryId]
      );

      if (!existing.length) {
        return NextResponse.json({ success: false, error: 'Delivery schedule not found' }, { status: 404 });
      }

      // Check warehouse access
      if (staff.warehouseId && !can(staff, 'INVENTORY_STAFF') && existing[0].warehouse_id !== staff.warehouseId) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }

      // Only allow deletion of DRAFT or CANCELLED
      if (!['DRAFT', 'CANCELLED'].includes(existing[0].status)) {
        return NextResponse.json({
          success: false,
          error: 'Can only delete DRAFT or CANCELLED delivery schedules'
        }, { status: 400 });
      }

      // Delete (items cascade)
      await conn.execute(`DELETE FROM \`m3_delivery_schedules\` WHERE \`id\` = ?`, [deliveryId]);

      return NextResponse.json({ success: true, message: 'Delivery schedule deleted' });
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('[Delivery Schedule DELETE]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}