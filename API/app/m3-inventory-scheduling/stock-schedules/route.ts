/**
 * M3 Stock Schedules API
 * GET /api/m3-inventory-scheduling/stock-schedules
 * POST /api/m3-inventory-scheduling/stock-schedules
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@lib/db/mysql';
import {
  StockSchedule,
  CreateStockScheduleInput,
  ScheduleType,
  ScheduleStatus,
  PaginatedResponse
} from '@shared/types/m3-inventory-scheduling';
import { getCurrentStaff } from '@lib/auth/auth';
import { can } from '@lib/wms/permissions';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';

// GET /api/m3-inventory-scheduling/stock-schedules
export async function GET(request: NextRequest) {
  try {
    const staff = await getCurrentStaff();
    if (!staff) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (!can(staff, 'WAREHOUSE_PERSONNEL')) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const status = searchParams.get('status') as ScheduleStatus | null;
    const type = searchParams.get('type') as ScheduleType | null;
    const warehouseId = searchParams.get('warehouse_id') ? parseInt(searchParams.get('warehouse_id')!) : null;
    const productId = searchParams.get('product_id') ? parseInt(searchParams.get('product_id')!) : null;
    const startDate = searchParams.get('start_date') || null;
    const endDate = searchParams.get('end_date') || null;

    const db = getDb();
    const offset = (page - 1) * pageSize;

    // Build WHERE clause
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (status) {
      conditions.push('ss.`status` = ?');
      params.push(status);
    }
    if (type) {
      conditions.push('ss.\`schedule_type\` = ?');
      params.push(type);
    }
    if (warehouseId) {
      conditions.push('ss.\`warehouse_id\` = ?');
      params.push(warehouseId);
    }
    if (productId) {
      conditions.push('ss.\`product_id\` = ?');
      params.push(productId);
    }
    if (startDate) {
      conditions.push('ss.\`scheduled_at\` >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('ss.\`scheduled_at\` <= ?');
      params.push(endDate);
    }

    // Warehouse scope for non-admin
    if (staff.warehouseId && !can(staff, 'INVENTORY_STAFF')) {
      conditions.push('ss.\`warehouse_id\` = ?');
      params.push(staff.warehouseId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Count total
    const countSql = `
      SELECT COUNT(*) as total
      FROM \`m3_stock_schedules\` ss
      ${whereClause}
    `;
    const [countRows] = await db.query<RowDataPacket[]>(countSql, params);
    const total = countRows[0].total;

    // Get paginated data
    const dataSql = `
      SELECT
        ss.*,
        p.\`name\` AS product_name,
        p.\`m3_sku\` AS product_sku,
        wh.\`name\` AS warehouse_name,
        sw.\`name\` AS source_warehouse_name,
        u.\`name\` AS created_by_name
      FROM \`m3_stock_schedules\` ss
      LEFT JOIN \`products\` p ON ss.\`product_id\` = p.\`id\`
      LEFT JOIN \`warehouses\` wh ON ss.\`warehouse_id\` = wh.\`id\`
      LEFT JOIN \`warehouses\` sw ON ss.\`source_warehouse_id\` = sw.\`id\`
      LEFT JOIN \`users\` u ON ss.\`created_by\` = u.\`id\`
      ${whereClause}
      ORDER BY ss.\`scheduled_at\` ASC
      LIMIT ? OFFSET ?
    `;
    params.push(pageSize, offset);
    const [rows] = await db.query<RowDataPacket[]>(dataSql, params);

    const response: PaginatedResponse<StockSchedule> = {
      data: rows as StockSchedule[],
      total,
      page,
      page_size: pageSize,
      total_pages: Math.ceil(total / pageSize),
    };

    return NextResponse.json({ success: true, data: response });
  } catch (error) {
    console.error('[Stock Schedules GET]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/m3-inventory-scheduling/stock-schedules
export async function POST(request: NextRequest) {
  try {
    const staff = await getCurrentStaff();
    if (!staff) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (!can(staff, 'WAREHOUSE_PERSONNEL')) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

    const body = await request.json() as CreateStockScheduleInput;
    const {
      schedule_type,
      product_id,
      source_warehouse_id,
      warehouse_id,
      qty_to_make_available,
      scheduled_at,
      reference_type,
      reference_id,
      notes
    } = body;

    // Validation
    if (!schedule_type || !product_id || !warehouse_id || !scheduled_at) {
      return NextResponse.json(
        { success: false, error: 'schedule_type, product_id, warehouse_id, and scheduled_at are required' },
        { status: 400 }
      );
    }

    if (qty_to_make_available !== undefined && qty_to_make_available <= 0) {
      return NextResponse.json({ success: false, error: 'qty_to_make_available must be > 0' }, { status: 400 });
    }

    const db = getDb();
    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      // Generate reference
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
      const reference = `SCH-${dateStr}-${randomPart}`;

      // Create stock schedule
      const [result] = await conn.execute<ResultSetHeader>(
        `INSERT INTO \`m3_stock_schedules\`
         (\`reference\`, \`schedule_type\`, \`product_id\`, \`source_warehouse_id\`, \`warehouse_id\`,
          \`qty_to_make_available\`, \`scheduled_at\`, \`status\`, \`notes\`, \`created_by\`)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)`,
        [
          reference,
          schedule_type,
          product_id,
          source_warehouse_id || null,
          warehouse_id,
          qty_to_make_available || null,
          scheduled_at,
          notes || null,
          staff.id
        ]
      );

      const scheduleId = result.insertId;

      await conn.commit();

      // Return created schedule with details
      const [schedule] = await conn.execute<RowDataPacket[]>(
        `SELECT
           ss.*,
           p.\`name\` AS product_name,
           p.\`m3_sku\` AS product_sku,
           sw.\`name\` AS source_warehouse_name,
           tw.\`name\` AS warehouse_name,
           u.\`name\` AS created_by_name
         FROM \`m3_stock_schedules\` ss
         JOIN \`products\` p ON ss.\`product_id\` = p.\`id\`
         LEFT JOIN \`warehouses\` sw ON ss.\`source_warehouse_id\` = sw.\`id\`
         JOIN \`warehouses\` tw ON ss.\`warehouse_id\` = tw.\`id\`
         JOIN \`users\` u ON ss.\`created_by\` = u.\`id\`
         WHERE ss.\`id\` = ?`,
        [scheduleId]
      );

      return NextResponse.json({ success: true, data: schedule[0], message: 'Stock schedule created' }, { status: 201 });

    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }

  } catch (error) {
    console.error('Create stock schedule error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create stock schedule' },
      { status: 500 }
    );
  }
}