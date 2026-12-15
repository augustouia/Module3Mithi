/**
 * M3 Stock Availability API
 * GET /api/m3-inventory-scheduling/stock-availability
 * Real-time stock availability with in-transit and listing advice
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@lib/db/mysql';
import { StockAvailability, StockAvailabilityFilters, PaginatedResponse } from '@shared/types/m3-inventory-scheduling';
import { getCurrentStaff } from '@lib/auth/auth';
import { can } from '@lib/wms/permissions';
import { RowDataPacket } from 'mysql2/promise';

export async function GET(request: NextRequest) {
  try {
    const staff = await getCurrentStaff();
    if (!staff) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (!can(staff, 'WAREHOUSE_PERSONNEL')) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '50');
    const warehouseId = searchParams.get('warehouse_id') ? parseInt(searchParams.get('warehouse_id')!) : null;
    const productId = searchParams.get('product_id') ? parseInt(searchParams.get('product_id')!) : null;
    const stockStatus = searchParams.get('stock_status') as StockAvailability['stock_status'] | null;
    const listingAdvice = searchParams.get('listing_advice') as StockAvailability['listing_advice'] | null;
    const search = searchParams.get('search') || null;

    const db = getDb();
    const offset = (page - 1) * pageSize;

    // Build WHERE clause - query the view
    const conditions: string[] = ['1=1'];
    const params: (string | number)[] = [];

    if (warehouseId) {
      conditions.push('`warehouse_id` = ?');
      params.push(warehouseId);
    }
    if (productId) {
      conditions.push('`product_id` = ?');
      params.push(productId);
    }
    if (stockStatus) {
      conditions.push('`stock_status` = ?');
      params.push(stockStatus);
    }
    if (listingAdvice) {
      conditions.push('`listing_advice` = ?');
      params.push(listingAdvice);
    }
    if (search) {
      conditions.push('(`sku` LIKE ? OR `product_name` LIKE ?)');
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    // Warehouse scope for non-admin
    if (staff.warehouseId && !can(staff, 'INVENTORY_STAFF')) {
      conditions.push('`warehouse_id` = ?');
      params.push(staff.warehouseId);
    }

    const whereClause = conditions.join(' AND ');

    // Count total
    const countSql = 'SELECT COUNT(*) as total FROM `m3_v_stock_availability` WHERE ' + whereClause;
    const [countRows] = await db.query<RowDataPacket[]>(countSql, params);
    const total = countRows[0].total;

    // Get paginated data
    const dataSql = 'SELECT * FROM `m3_v_stock_availability` WHERE ' + whereClause +
      ' ORDER BY CASE `stock_status` WHEN \'OUT_OF_STOCK\' THEN 1 WHEN \'LOW_STOCK\' THEN 2 ELSE 3 END, `product_name`' +
      ' LIMIT ? OFFSET ?';
    params.push(pageSize, offset);
    const [rows] = await db.query<RowDataPacket[]>(dataSql, params);

    const response: PaginatedResponse<StockAvailability> = {
      data: rows as StockAvailability[],
      total,
      page,
      page_size: pageSize,
      total_pages: Math.ceil(total / pageSize),
    };

    return NextResponse.json({ success: true, data: response });
  } catch (error) {
    console.error('[Stock Availability GET]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}