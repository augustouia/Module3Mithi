/**
 * M3 Inventory Scheduling - Shared Types
 * Used by both backend (API) and frontend (UI)
 * Matches actual database schema from m3_inventory_scheduling.sql
 */

// ============================================================
// Delivery Schedules (matches m3_delivery_schedules table)
// ============================================================

export type DeliveryStatus =
  | 'DRAFT'
  | 'CONFIRMED'
  | 'IN_TRANSIT'
  | 'ARRIVING_TODAY'
  | 'RECEIVED'
  | 'PARTIAL'
  | 'DELAYED'
  | 'CANCELLED'
  | 'OVERDUE';

export interface DeliverySchedule {
  id: number;
  reference: string;
  merchant_id: number | null;
  warehouse_id: number;
  status: DeliveryStatus;
  expected_at: string; // ISO datetime
  actual_received_at: string | null;
  notes: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  // Joined fields from view
  merchant_name?: string;
  merchant_email?: string;
  warehouse_code?: string;
  warehouse_name?: string;
  item_count?: number;
  total_expected_qty?: number;
  total_received_qty?: number;
  days_until_expected?: number;
  display_status?: string;
}

export interface DeliveryScheduleItem {
  id: number;
  delivery_schedule_id: number;
  product_id: number;
  warehouse_id: number;
  expected_qty: number;
  received_qty: number;
  unit_cost: number | null;
  lot_number: string | null;
  expiry_date: string | null;
  bin_code: string | null;
  notes: string | null;
  // Joined fields
  product_name?: string;
  product_sku?: string;
  warehouse_name?: string;
  storage_bin_code?: string;
}

export interface CreateDeliveryScheduleInput {
  merchant_id?: number;
  warehouse_id: number;
  expected_at: string; // ISO datetime
  notes?: string;
  items: CreateDeliveryScheduleItemInput[];
}

export interface CreateDeliveryScheduleItemInput {
  product_id: number;
  expected_qty: number;
  unit_cost?: number;
  lot_number?: string;
  expiry_date?: string;
  bin_code?: string;
  notes?: string;
  allowance_days?: number;
}

export interface UpdateDeliveryStatusInput {
  status: DeliveryStatus;
  notes?: string;
}

export interface ReceiveDeliveryItemInput {
  item_id: number;
  received_qty: number;
  lot_number?: string;
  expiry_date?: string;
  bin_code?: string;
  notes?: string;
}

// ============================================================
// Stock Schedules (matches m3_stock_schedules table)
// ============================================================

export type ScheduleType =
  | 'AVAILABLE_ON'
  | 'PRE_ORDER_START'
  | 'PRE_ORDER_END'
  | 'RESTOCK'
  | 'SEASONAL_START'
  | 'SEASONAL_END'
  | 'PROMO_START'
  | 'PROMO_END';

export type ScheduleStatus =
  | 'PENDING'
  | 'EXECUTING'
  | 'COMPLETED'
  | 'FAILED'
  | 'SKIPPED'
  | 'CANCELLED';

export interface StockSchedule {
  id: number;
  reference: string;
  schedule_type: ScheduleType;
  product_id: number;
  source_warehouse_id: number | null;
  warehouse_id: number;
  delivery_schedule_id: number | null;
  qty_to_make_available: number | null;
  scheduled_at: string; // ISO datetime
  status: ScheduleStatus;
  executed_at: string | null;
  executed_by: number | null;
  failure_reason: string | null;
  allowance_days: number;
  notes: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  product_name?: string;
  product_sku?: string;
  warehouse_name?: string;
  source_warehouse_name?: string;
  created_by_name?: string;
  delivery_reference?: string;
}

export interface CreateStockScheduleInput {
  schedule_type: ScheduleType;
  product_id: number;
  source_warehouse_id?: number;
  warehouse_id: number;
  qty_to_make_available?: number;
  scheduled_at: string; // ISO datetime
  reference_type?: string;
  reference_id?: number;
  notes?: string;
}

// ============================================================
// Inventory Audit (matches m3_inventory_audit table)
// ============================================================

export type AuditType =
  | 'STOCK_CHANGE'
  | 'DELIVERY_RECEIVED'
  | 'DELIVERY_SCHEDULED'
  | 'STOCK_SCHEDULED'
  | 'MANUAL_ADJUSTMENT'
  | 'CYCLE_COUNT'
  | 'DAMAGE_RECORDED'
  | 'EXPIRY_RECORDED'
  | 'TRANSFER'
  | 'RESERVATION'
  | 'SYSTEM_SYNC';

export interface InventoryAudit {
  id: number;
  reference: string;
  audit_type: AuditType;
  product_id: number;
  warehouse_id: number;
  bin_id: number | null;
  lot_number: string | null;
  qty_before: number;
  qty_change: number;
  qty_after: number;
  reserved_before: number | null;
  reserved_change: number | null;
  reserved_after: number | null;
  related_entity_type: string | null;
  related_entity_id: number | null;
  performed_by: number | null;
  performed_by_role: string | null;
  reason: string | null;
  notes: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  // Joined fields
  product_name?: string;
  product_sku?: string;
  performed_by_name?: string;
  warehouse_name?: string;
}

export interface InventoryAuditFilters {
  audit_type?: AuditType;
  warehouse_id?: number;
  product_id?: number;
  performed_by?: number;
  date_from?: string;
  date_to?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface StockScheduleFilters {
  status?: ScheduleStatus;
  type?: ScheduleType;
  warehouse_id?: number;
  product_id?: number;
  start_date?: string;
  end_date?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

// ============================================================
// Stock Availability View (matches m3_v_stock_availability)
// ============================================================

export type ListingAdvice =
  | 'OK_TO_LIST'
  | 'DO_NOT_LIST_OUT_OF_STOCK'
  | 'LIST_SOON_DELIVERY_TOMORROW';

export interface StockAvailability {
  product_id: number;
  sku: string;
  product_name: string;
  uom: string;
  warehouse_id: number;
  warehouse_code: string;
  warehouse_name: string;
  physical_stock: number;
  reserved_stock: number;
  damaged_stock: number;
  available_stock: number;
  in_transit_qty: number;
  next_expected_delivery: string | null;
  pending_schedule_qty: number;
  reorder_point: number;
  reorder_qty: number;
  stock_status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  listing_advice: ListingAdvice;
}

export interface StockAvailabilityFilters {
  warehouse_id?: number;
  product_id?: number;
  stock_status?: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  listing_advice?: ListingAdvice;
  search?: string;
  page?: number;
  pageSize?: number;
}

// ============================================================
// Delivery Schedule View (matches m3_v_delivery_schedules)
// ============================================================

export type DisplayStatus =
  | 'OVERDUE'
  | 'TODAY'
  | 'TOMORROW'
  | 'THIS_WEEK'
  | 'DRAFT'
  | 'CONFIRMED'
  | 'IN_TRANSIT'
  | 'ARRIVING_TODAY'
  | 'RECEIVED'
  | 'PARTIAL'
  | 'DELAYED'
  | 'CANCELLED';

export interface DeliveryScheduleView extends DeliverySchedule {
  display_status: DisplayStatus;
  days_until_expected: number;
}

// ============================================================
// API Response Types
// ============================================================

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ============================================================
// Dashboard Stats
// ============================================================

export interface InventorySchedulingStats {
  pending_deliveries: number;
  pending_stock_schedules: number;
  out_of_stock_with_delivery: number;
  products_ready_to_list: number;
  deliveries_due_today: number;
}