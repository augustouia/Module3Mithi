/**
 * M3 Delivery Schedules - Create New
 * POST /api/m3-inventory-scheduling/delivery-schedules/new
 * Matches actual database schema from m3_inventory_scheduling.sql
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@lib/db/mysql';
import { getCurrentStaff } from '@lib/auth/auth';
import { can } from '@lib/wms/permissions';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';

interface DeliveryScheduleItemInput {
  product_id: number;
  warehouse_id: number;
  expected_qty: number;
  unit_cost?: number;
  lot_number?: string;
  expiry_date?: string;
  bin_code?: string;
  notes?: string;
  allowance_days?: number;
}

interface CreateDeliveryScheduleBody {
  merchant_id?: number;
  warehouse_id: number;
  expected_at: string; // ISO datetime
  notes?: string;
  items: DeliveryScheduleItemInput[];
}

export async function POST(request: NextRequest) {
  try {
    const staff = await getCurrentStaff();
    if (!staff) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    if (!can(staff, 'WAREHOUSE_PERSONNEL')) {
      return NextResponse.json({ success: false, error: 'Forbidden: Requires WAREHOUSE_PERSONNEL role' }, { status: 403 });
    }

    const body: CreateDeliveryScheduleBody = await request.json();
    const { merchant_id, warehouse_id, expected_at, notes, items } = body;

    if (!warehouse_id || !expected_at || !items || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'warehouse_id, expected_at, and items are required' },
        { status: 400 }
      );
    }

    // Validate items
    for (const item of items) {
      if (!item.product_id || !item.warehouse_id || !item.expected_qty || item.expected_qty <= 0) {
        return NextResponse.json(
          { success: false, error: 'Each item requires product_id, warehouse_id, and expected_qty > 0' },
          { status: 400 }
        );
      }
    }

    const db = getDb();
    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      // Generate reference
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
      const reference = `DEL-${dateStr}-${randomPart}`;

      // Create delivery schedule
      const [scheduleResult] = await conn.execute<ResultSetHeader>(
        `INSERT INTO \`m3_delivery_schedules\`
         (\`reference\`, \`merchant_id\`, \`warehouse_id\`, \`status\`, \`expected_at\`, \`notes\`, \`created_by\`)
         VALUES (?, ?, ?, 'DRAFT', ?, ?, ?)`,
        [reference, merchant_id || null, warehouse_id, expected_at, notes || null, staff.id]
      );

      const scheduleId = scheduleResult.insertId;

      // Create delivery schedule items and corresponding stock schedules
      for (const item of items) {
        // Create delivery schedule item
        const [itemResult] = await conn.execute<ResultSetHeader>(
          `INSERT INTO \`m3_delivery_schedule_items\`
           (\`delivery_schedule_id\`, \`product_id\`, \`warehouse_id\`, \`expected_qty\`, \`unit_cost\`, \`lot_number\`, \`expiry_date\`, \`bin_code\`, \`notes\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [scheduleId, item.product_id, item.warehouse_id, item.expected_qty, item.unit_cost || null, item.lot_number || null, item.expiry_date || null, item.bin_code || null, item.notes || null]
        );

        const itemId = itemResult.insertId;

        // Create corresponding stock schedule if allowance_days > 0
        if (item.allowance_days && item.allowance_days > 0) {
          const scheduledAt = new Date(new Date(expected_at).getTime() - item.allowance_days * 24 * 60 * 60 * 1000);
          const scheduleRef = `SCH-${dateStr}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

          await conn.execute<ResultSetHeader>(
            `INSERT INTO \`m3_stock_schedules\`
             (\`reference\`, \`product_id\`, \`warehouse_id\`, \`delivery_schedule_id\`, \`schedule_type\`, \`scheduled_at\`, \`allowance_days\`, \`created_by\`)
             VALUES (?, ?, ?, ?, 'AVAILABLE_ON', ?, ?, ?)`,
            [
              scheduleRef,
              item.product_id,
              item.warehouse_id,
              itemId,
              scheduledAt.toISOString().slice(0, 19).replace('T', ' '),
              item.allowance_days,
              staff.id
            ]
          );
        }
      }

      await conn.commit();

      // Return created schedule with items
      const [schedule] = await conn.execute<RowDataPacket[]>(
        `SELECT ds.*, u.\`name\` AS merchant_name, wh.\`code\` AS warehouse_code
         FROM \`m3_delivery_schedules\` ds
         LEFT JOIN \`users\` u ON ds.\`merchant_id\` = u.\`id\`
         LEFT JOIN \`warehouses\` wh ON ds.\`warehouse_id\` = wh.\`id\`
         WHERE ds.\`id\` = ?`,
        [scheduleId]
      );

      const [scheduleItems] = await conn.execute<RowDataPacket[]>(
        `SELECT di.*, p.\`name\` AS product_name, p.\`m3_sku\` AS product_sku
         FROM \`m3_delivery_schedule_items\` di
         LEFT JOIN \`products\` p ON di.\`product_id\` = p.\`id\`
         WHERE di.\`delivery_schedule_id\` = ?`,
        [scheduleId]
      );

      return NextResponse.json({
        success: true,
        data: { ...schedule[0], items: scheduleItems },
        message: 'Delivery schedule created successfully'
      }, { status: 201 });

    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }

  } catch (error) {
    console.error('Create delivery schedule error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create delivery schedule' },
      { status: 500 }
    );
  }
}