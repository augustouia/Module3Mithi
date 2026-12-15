/**
 * M3 Inventory Audit API
 * GET /api/m3-inventory-scheduling/audit
 * Paginated audit trail
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@lib/db/mysql';
import { InventoryAudit, InventoryAuditFilters, PaginatedResponse } from '@shared/types/m3-inventory-scheduling';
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
    const auditType = searchParams.get('audit_type') as InventoryAuditFilters['audit_type'] | null;
    const warehouseId = searchParams.get('warehouse_id') ? parseInt(searchParams.get('warehouse_id')!) : null;
    const productId = searchParams.get('product_id') ? parseInt(searchParams.get('product_id')!) : null;
    const performedBy = searchParams.get('performed_by') ? parseInt(searchParams.get('performed_by')!) : null;
    const dateFrom = searchParams.get('date_from') || null;
    const dateTo = searchParams.get('date_to') || null;
    const search = searchParams.get('search') || null;

    const db = getDb();
    const offset = (page - 1) * pageSize;

    // Build WHERE clause
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (auditType) {
      conditions.push('`audit_type` = ?');
      params.push(auditType);
    }
    if (warehouseId) {
      conditions.push('`warehouse_id` = ?');
      params.push(warehouseId);
    }
    if (productId) {
      conditions.push('`product_id` = ?');
      params.push(productId);
    }
    if (performedBy) {
      conditions.push('`performed_by` = ?');
      params.push(performedBy);
    }
    if (dateFrom) {
      conditions.push('DATE(`created_at`) >= ?');
      params.push(dateFrom);
    }
    if (dateTo) {
      conditions.push('DATE(`created_at`) <= ?');
      params.push(dateTo);
    }
    if (search) {
      conditions.push('(`reference` LIKE ? OR `notes` LIKE ? OR `reason` LIKE ?)');
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    // Warehouse scope for non-admin
    if (staff.warehouseId && !can(staff, 'INVENTORY_STAFF')) {
      conditions.push('`warehouse_id` = ?');
      params.push(staff.warehouseId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Count total
    const countSql = `SELECT COUNT(*) as total FROM \`m3_inventory_audit\` ${whereClause}`;
    const [countRows] = await db.query<RowDataPacket[]>(countSql, params);
    const total = countRows[0].total;

    // Get paginated data with joins
    const dataSql = `
      SELECT
        ia.*,
        p.\`m3_sku\` AS product_sku,
        p.\`name\` AS product_name,
        w.\`name\` AS warehouse_name,
        u.\`name\` AS performed_by_name
      FROM \`m3_inventory_audit\` ia
      LEFT JOIN \`products\` p ON ia.\`product_id\` = p.\`id\`
      LEFT JOIN \`warehouses\` w ON ia.\`warehouse_id\` = w.\`id\`
      LEFT JOIN \`users\` u ON ia.\`performed_by\` = u.\`id\`
      ${whereClause}
      ORDER BY ia.\`created_at\` DESC
      LIMIT ? OFFSET ?
    `;
    params.push(pageSize, offset);
    const [rows] = await db.query<RowDataPacket[]>(dataSql, params);

    const response: PaginatedResponse<InventoryAudit> = {
      data: rows as InventoryAudit[],
      total,
      page,
      page_size: pageSize,
      total_pages: Math.ceil(total / pageSize),
    };

    return NextResponse.json({ success: true, data: response });
  } catch (error) {
    console.error('[Inventory Audit GET]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}