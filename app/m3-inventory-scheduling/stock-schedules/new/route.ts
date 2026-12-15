/**
 * M3 Stock Schedules - Create New
 * POST /api/m3-inventory-scheduling/stock-schedules/new
 * Matches actual database schema from m3_inventory_scheduling.sql
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@lib/db/mysql';
import { getCurrentStaff } from '@lib/auth/auth';
import { can } from '@lib/wms/permissions';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';

interface CreateStockScheduleBody {
  schedule_type: 'AVAILABLE_ON' | 'PRE_ORDER_START' | 'PRE_ORDER_END' | 'RESTOCK' | 'SEASONAL_START' | 'SEASONAL_END' | 'PROMO_START' | 'PROMO_END';
  product_id: number;
  source_warehouse_id?: number;
  warehouse_id: number;
  qty_to_make_available?: number;
  scheduled_at: string; // ISO datetime
  reference_type?: string;
  reference_id?: number;
  notes?: string;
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

    const body: CreateStockScheduleBody = await request.json();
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