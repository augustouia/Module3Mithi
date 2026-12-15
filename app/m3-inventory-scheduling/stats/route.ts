/**
 * M3 Inventory Scheduling Dashboard Stats API
 * GET /api/m3-inventory-scheduling/stats
 * Dashboard statistics for inventory scheduling
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@lib/db/mysql';
import { InventorySchedulingStats } from '@shared/types/m3-inventory-scheduling';
import { getCurrentStaff } from '@lib/auth/auth';
import { can } from '@lib/wms/permissions';
import { RowDataPacket } from 'mysql2/promise';

// GET /api/m3-inventory-scheduling/stats
export async function GET(request: NextRequest) {
  try {
    const staff = await getCurrentStaff();
    if (!staff) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (!can(staff, 'WAREHOUSE_PERSONNEL')) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

    const db = getDb();
    const warehouseScope = staff.warehouseId && !can(staff, 'INVENTORY_STAFF') ? staff.warehouseId : null;

    const scopeCondition = warehouseScope ? 'AND ds.`warehouse_id` = ?' : '';
    const scopeParams = warehouseScope ? [warehouseScope] : [];

    // Parallel queries for dashboard stats
    const [
      pendingDeliveries,
      arrivingToday,
      pendingSchedules,
      oosWithDelivery,
      productsReadyToList
    ] = await Promise.all([
      // Total pending deliveries (CONFIRMED, IN_TRANSIT, ARRIVING_TODAY, PARTIAL)
      db.query<RowDataPacket[]>(
        `SELECT COUNT(*) as count FROM \`m3_delivery_schedules\` ds
         WHERE ds.\`status\` IN ('CONFIRMED', 'IN_TRANSIT', 'ARRIVING_TODAY', 'PARTIAL') ${scopeCondition}`,
        scopeParams
      ),
      // Deliveries arriving today
      db.query<RowDataPacket[]>(
        `SELECT COUNT(*) as count FROM \`m3_delivery_schedules\` ds
         WHERE ds.\`status\` IN ('CONFIRMED', 'IN_TRANSIT', 'ARRIVING_TODAY')
         AND DATE(ds.\`expected_at\`) = CURDATE() ${scopeCondition}`,
        scopeParams
      ),
      // Pending stock schedules
      db.query<RowDataPacket[]>(
        `SELECT COUNT(*) as count FROM \`m3_stock_schedules\` ss
         WHERE ss.\`status\` = 'PENDING' ${warehouseScope ? 'AND ss.\`warehouse_id\` = ?' : ''}`,
        warehouseScope ? [warehouseScope] : []
      ),
      // Products OUT OF STOCK but have delivery arriving within 1 day
      db.query<RowDataPacket[]>(
        'SELECT COUNT(DISTINCT di.`product_id`) as count ' +
        'FROM `m3_delivery_schedule_items` di ' +
        'JOIN `m3_delivery_schedules` ds ON di.`delivery_schedule_id` = ds.`id` ' +
        'JOIN `inventory` i ON i.`product_id` = di.`product_id` AND i.`warehouse_id` = ds.`warehouse_id` ' +
        "WHERE ds.`status` IN ('CONFIRMED', 'IN_TRANSIT', 'ARRIVING_TODAY') " +
        'AND ds.`expected_at` <= DATE_ADD(NOW(), INTERVAL 1 DAY) ' +
        'AND (COALESCE(i.`m3_physical`, i.`quantity`, 0) - COALESCE(i.`m3_reserved`, i.`reserved`, 0) - COALESCE(i.`m3_damaged`, 0)) <= 0 ' +
        `${warehouseScope ? 'AND ds.`warehouse_id` = ?' : ''}`,
        warehouseScope ? [warehouseScope] : []
      ),
      // Products IN STOCK and ready to list
      db.query<RowDataPacket[]>(
        `SELECT COUNT(*) as count FROM \`m3_v_stock_availability\`
         WHERE \`stock_status\` = 'IN_STOCK' AND \`listing_advice\` = 'OK_TO_LIST'
         ${warehouseScope ? 'AND \`warehouse_id\` = ?' : ''}`,
        warehouseScope ? [warehouseScope] : []
      )
    ]);

    const stats: InventorySchedulingStats = {
      pending_deliveries: pendingDeliveries[0][0]?.count || 0,
      pending_stock_schedules: pendingSchedules[0][0]?.count || 0,
      out_of_stock_with_delivery: oosWithDelivery[0][0]?.count || 0,
      products_ready_to_list: productsReadyToList[0][0]?.count || 0,
      deliveries_due_today: arrivingToday[0][0]?.count || 0,
    };

    return NextResponse.json({ success: true, data: stats });
  } catch (error) {
    console.error('[Inventory Scheduling Stats GET]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}