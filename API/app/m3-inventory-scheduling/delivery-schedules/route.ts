/**
 * M3 Delivery Schedules API
 * GET /api/m3-inventory-scheduling/delivery-schedules
 * POST /api/m3-inventory-scheduling/delivery-schedules
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@lib/db/mysql';
import {
  DeliverySchedule,
  DeliveryScheduleItem,
  CreateDeliveryScheduleInput,
  DeliveryStatus,
  PaginatedResponse,
  ApiResponse
} from '@shared/types/m3-inventory-scheduling';
import { getCurrentStaff } from '@lib/auth/auth';
import { can } from '@lib/wms/permissions';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';

// GET /api/m3-inventory-scheduling/delivery-schedules
export async function GET(request: NextRequest) {
  try {
    const staff = await getCurrentStaff();
    if (!staff) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (!can(staff, 'WAREHOUSE_PERSONNEL')) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const status = searchParams.get('status') as DeliveryStatus | null;
    const warehouseId = searchParams.get('warehouse_id') ? parseInt(searchParams.get('warehouse_id')!) : null;
    const merchantId = searchParams.get('merchant_id') ? parseInt(searchParams.get('merchant_id')!) : null;
    const search = searchParams.get('search') || null;
    const startDate = searchParams.get('start_date') || null;
    const endDate = searchParams.get('end_date') || null;

    const db = getDb();
    const offset = (page - 1) * pageSize;

    // Build WHERE clause
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (status) {
      conditions.push('ds.`status` = ?');
      params.push(status);
    }
    if (warehouseId) {
      conditions.push('ds.`warehouse_id` = ?');
      params.push(warehouseId);
    }
    if (merchantId) {
      conditions.push('ds.`merchant_id` = ?');
      params.push(merchantId);
    }
    if (search) {
      conditions.push('(ds.`reference` LIKE ? OR u.`name` LIKE ? OR u.`email` LIKE ?)');
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }
    if (startDate) {
      conditions.push('ds.`expected_at` >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('ds.`expected_at` <= ?');
      params.push(endDate);
    }

    // Warehouse scope for non-admin
    if (staff.warehouseId && !can(staff, 'INVENTORY_STAFF')) {
      conditions.push('ds.`warehouse_id` = ?');
      params.push(staff.warehouseId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Count total
    const countSql = `
      SELECT COUNT(*) as total
      FROM \`m3_delivery_schedules\` ds
      LEFT JOIN \`users\` u ON ds.\`merchant_id\` = u.\`id\`
      ${whereClause}
    `;
    const [countRows] = await db.query<RowDataPacket[]>(countSql, params);
    const total = countRows[0].total;

    // Get paginated data
    const dataSql = `
      SELECT
        ds.*,
        u.\`name\` AS merchant_name,
        u.\`email\` AS merchant_email,
        wh.\`code\` AS warehouse_code,
        wh.\`name\` AS warehouse_name,
        (SELECT COUNT(*) FROM \`m3_delivery_schedule_items\` WHERE \`delivery_schedule_id\` = ds.\`id\`) AS item_count,
        (SELECT SUM(\`expected_qty\`) FROM \`m3_delivery_schedule_items\` WHERE \`delivery_schedule_id\` = ds.\`id\`) AS total_expected_qty,
        (SELECT SUM(\`received_qty\`) FROM \`m3_delivery_schedule_items\` WHERE \`delivery_schedule_id\` = ds.\`id\`) AS total_received_qty,
        DATEDIFF(ds.\`expected_at\`, NOW()) AS days_until_expected,
        CASE
          WHEN ds.\`status\` = 'IN_TRANSIT' AND ds.\`expected_at\` < NOW() THEN 'OVERDUE'
          WHEN ds.\`status\` = 'ARRIVING_TODAY' THEN 'TODAY'
          WHEN ds.\`status\` = 'IN_TRANSIT' AND ds.\`expected_at\` <= DATE_ADD(NOW(), INTERVAL 1 DAY) THEN 'TOMORROW'
          WHEN ds.\`status\` = 'IN_TRANSIT' AND ds.\`expected_at\` <= DATE_ADD(NOW(), INTERVAL 3 DAY) THEN 'THIS_WEEK'
          ELSE ds.\`status\`
        END AS display_status
      FROM \`m3_delivery_schedules\` ds
      LEFT JOIN \`users\` u ON ds.\`merchant_id\` = u.\`id\`
      LEFT JOIN \`warehouses\` wh ON ds.\`warehouse_id\` = wh.\`id\`
      ${whereClause}
      ORDER BY ds.\`expected_at\` ASC
      LIMIT ? OFFSET ?
    `;
    params.push(pageSize, offset);
    const [rows] = await db.query<RowDataPacket[]>(dataSql, params);

    const response: PaginatedResponse<DeliverySchedule> = {
      data: rows as DeliverySchedule[],
      total,
      page,
      page_size: pageSize,
      total_pages: Math.ceil(total / pageSize),
    };

    return NextResponse.json({ success: true, data: response });
  } catch (error) {
    console.error('[Delivery Schedules GET]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/m3-inventory-scheduling/delivery-schedules
export async function POST(request: NextRequest) {
  try {
    const staff = await getCurrentStaff();
    if (!staff) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (!can(staff, 'WAREHOUSE_PERSONNEL')) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

    const body = await request.json() as CreateDeliveryScheduleInput;

    // Validate
    if (!body.warehouse_id) return NextResponse.json({ success: false, error: 'Warehouse is required' }, { status: 400 });
    if (!body.expected_at) return NextResponse.json({ success: false, error: 'Expected date/time is required' }, { status: 400 });
    if (!body.items?.length) return NextResponse.json({ success: false, error: 'At least one item required' }, { status: 400 });

    const db = getDb();

    // Generate reference
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
    const reference = `DEL-${dateStr}-${randomPart}`;

    // Use transaction
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      // Insert delivery schedule
      const [result] = await conn.execute<ResultSetHeader>(
        `INSERT INTO \`m3_delivery_schedules\`
          (\`reference\`, \`merchant_id\`, \`warehouse_id\`, \`status\`, \`expected_at\`, \`notes\`, \`created_by\`)
         VALUES (?, ?, ?, 'DRAFT', ?, ?, ?)`,
        [reference, body.merchant_id || null, body.warehouse_id, body.expected_at, body.notes || null, staff.id]
      );
      const deliveryId = result.insertId;

      // Insert items
      for (const item of body.items) {
        await conn.execute(
          `INSERT INTO \`m3_delivery_schedule_items\`
            (\`delivery_schedule_id\`, \`product_id\`, \`expected_qty\`, \`unit_cost\`, \`lot_number\`, \`expiry_date\`, \`bin_code\`, \`notes\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [deliveryId, item.product_id, item.expected_qty, item.unit_cost || null, item.lot_number || null, item.expiry_date || null, item.bin_code || null, item.notes || null]
        );
      }

      // Create stock schedules if allowance_days > 0
      for (const item of body.items) {
        if (item.allowance_days && item.allowance_days > 0) {
          const scheduledAt = new Date(new Date(body.expected_at).getTime() - item.allowance_days * 24 * 60 * 60 * 1000);
          const scheduleRef = `SCH-${dateStr}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

          await conn.execute(
            `INSERT INTO \`m3_stock_schedules\`
              (\`reference\`, \`product_id\`, \`warehouse_id\`, \`delivery_schedule_id\`, \`schedule_type\`, \`scheduled_at\`, \`allowance_days\`, \`created_by\`)
             VALUES (?, ?, ?, ?, 'AVAILABLE_ON', ?, ?, ?)`,
            [scheduleRef, item.product_id, body.warehouse_id, deliveryId, scheduledAt.toISOString().slice(0, 19).replace('T', ' '), item.allowance_days, staff.id]
          );
        }
      }

      await conn.commit();

      // Return created delivery with items
      const [delivery] = await conn.execute<RowDataPacket[]>(
        `SELECT ds.*, u.\`name\` AS merchant_name, wh.\`code\` AS warehouse_code
         FROM \`m3_delivery_schedules\` ds
         LEFT JOIN \`users\` u ON ds.\`merchant_id\` = u.\`id\`
         LEFT JOIN \`warehouses\` wh ON ds.\`warehouse_id\` = wh.\`id\`
         WHERE ds.\`id\` = ?`,
        [deliveryId]
      );

      const [items] = await conn.execute<RowDataPacket[]>(
        `SELECT di.*, p.\`name\` AS product_name, p.\`m3_sku\` AS product_sku
         FROM \`m3_delivery_schedule_items\` di
         LEFT JOIN \`products\` p ON di.\`product_id\` = p.\`id\`
         WHERE di.\`delivery_schedule_id\` = ?`,
        [deliveryId]
      );

      return NextResponse.json({
        success: true,
        data: { ...delivery[0], items },
        message: 'Delivery schedule created successfully'
      });
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('[Delivery Schedules POST]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}