/**
 * M3 Inventory Scheduling Hooks
 * React hooks for inventory scheduling API
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  DeliverySchedule,
  DeliveryScheduleItem,
  CreateDeliveryScheduleInput,
  DeliveryStatus,
  StockSchedule,
  CreateStockScheduleInput,
  ScheduleStatus,
  ScheduleType,
  StockAvailability,
  StockAvailabilityFilters,
  ListingAdvice,
  InventoryAudit,
  InventoryAuditFilters,
  AuditType,
  InventorySchedulingStats,
  PaginatedResponse,
} from '@shared/types/m3-inventory-scheduling';

// ============================================================
// API Base
// ============================================================

const API_BASE = '/api/m3-inventory-scheduling';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ============================================================
// Delivery Schedules
// ============================================================

export function useDeliverySchedules(params?: {
  page?: number;
  pageSize?: number;
  status?: DeliveryStatus;
  warehouse_id?: number;
  merchant_id?: number;
  search?: string;
  start_date?: string;
  end_date?: string;
}) {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.pageSize) searchParams.set('pageSize', params.pageSize.toString());
  if (params?.status) searchParams.set('status', params.status);
  if (params?.warehouse_id) searchParams.set('warehouse_id', params.warehouse_id.toString());
  if (params?.merchant_id) searchParams.set('merchant_id', params.merchant_id.toString());
  if (params?.search) searchParams.set('search', params.search);
  if (params?.start_date) searchParams.set('start_date', params.start_date);
  if (params?.end_date) searchParams.set('end_date', params.end_date);

  return useQuery({
    queryKey: ['delivery-schedules', params],
    queryFn: () => fetchJson<{ success: boolean; data: PaginatedResponse<DeliverySchedule> }>(
      `${API_BASE}/delivery-schedules?${searchParams}`
    ).then(r => r.data),
  });
}

export function useDeliverySchedule(id: number) {
  return useQuery({
    queryKey: ['delivery-schedule', id],
    queryFn: () => fetchJson<{ success: boolean; data: DeliverySchedule & { items: DeliveryScheduleItem[] } }>(
      `${API_BASE}/delivery-schedules/${id}`
    ).then(r => r.data),
    enabled: !!id,
  });
}

export function useCreateDeliverySchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDeliveryScheduleInput) =>
      fetchJson<{ success: boolean; data: DeliverySchedule & { items: DeliveryScheduleItem[] } }>(
        `${API_BASE}/delivery-schedules`,
        { method: 'POST', body: JSON.stringify(input) }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-scheduling-stats'] });
    },
  });
}

export function useUpdateDeliverySchedule(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { status?: DeliveryStatus; notes?: string }) =>
      fetchJson<{ success: boolean; message: string }>(
        `${API_BASE}/delivery-schedules/${id}`,
        { method: 'PATCH', body: JSON.stringify(input) }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['delivery-schedule', id] });
      queryClient.invalidateQueries({ queryKey: ['inventory-scheduling-stats'] });
    },
  });
}

export function useReceiveDelivery(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items: { item_id: number; received_qty: number; lot_number?: string; expiry_date?: string; bin_code?: string; notes?: string }[]) =>
      fetchJson<{ success: boolean; data: { received_items: any[]; delivery_status: string; total_expected: number; total_received: number } }>(
        `${API_BASE}/delivery-schedules/${id}/receive`,
        { method: 'POST', body: JSON.stringify({ items }) }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['delivery-schedule', id] });
      queryClient.invalidateQueries({ queryKey: ['stock-availability'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-scheduling-stats'] });
    },
  });
}

export function useDeleteDeliverySchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      fetchJson<{ success: boolean; message: string }>(
        `${API_BASE}/delivery-schedules/${id}`,
        { method: 'DELETE' }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-scheduling-stats'] });
    },
  });
}

// ============================================================
// Stock Schedules
// ============================================================

export function useStockSchedules(params?: {
  page?: number;
  pageSize?: number;
  status?: ScheduleStatus;
  type?: ScheduleType;
  warehouse_id?: number;
  product_id?: number;
  start_date?: string;
  end_date?: string;
}) {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.pageSize) searchParams.set('pageSize', params.pageSize.toString());
  if (params?.status) searchParams.set('status', params.status);
  if (params?.type) searchParams.set('type', params.type);
  if (params?.warehouse_id) searchParams.set('warehouse_id', params.warehouse_id.toString());
  if (params?.product_id) searchParams.set('product_id', params.product_id.toString());
  if (params?.start_date) searchParams.set('start_date', params.start_date);
  if (params?.end_date) searchParams.set('end_date', params.end_date);

  return useQuery({
    queryKey: ['stock-schedules', params],
    queryFn: () => fetchJson<{ success: boolean; data: PaginatedResponse<StockSchedule> }>(
      `${API_BASE}/stock-schedules?${searchParams}`
    ).then(r => r.data),
  });
}

export function useCreateStockSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateStockScheduleInput) =>
      fetchJson<{ success: boolean; data: StockSchedule }>(
        `${API_BASE}/stock-schedules`,
        { method: 'POST', body: JSON.stringify(input) }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-scheduling-stats'] });
    },
  });
}

export function useExecuteStockSchedule(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      fetchJson<{ success: boolean; data: { schedule_id: number; status: string; executed_at: string; executed_qty: number } }>(
        `${API_BASE}/stock-schedules/${id}/execute`,
        { method: 'POST' }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['stock-availability'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-scheduling-stats'] });
    },
  });
}

// ============================================================
// Stock Availability
// ============================================================

export function useStockAvailability(filters?: StockAvailabilityFilters) {
  const searchParams = new URLSearchParams();
  if (filters?.page) searchParams.set('page', filters.page.toString());
  if (filters?.pageSize) searchParams.set('pageSize', filters.pageSize.toString());
  if (filters?.warehouse_id) searchParams.set('warehouse_id', filters.warehouse_id.toString());
  if (filters?.product_id) searchParams.set('product_id', filters.product_id.toString());
  if (filters?.stock_status) searchParams.set('stock_status', filters.stock_status);
  if (filters?.listing_advice) searchParams.set('listing_advice', filters.listing_advice);
  if (filters?.search) searchParams.set('search', filters.search);

  return useQuery({
    queryKey: ['stock-availability', filters],
    queryFn: () => fetchJson<{ success: boolean; data: PaginatedResponse<StockAvailability> }>(
      `${API_BASE}/stock-availability?${searchParams}`
    ).then(r => r.data),
  });
}

export function useInventorySchedulingStats() {
  return useQuery({
    queryKey: ['inventory-scheduling-stats'],
    queryFn: () => fetchJson<{ success: boolean; data: InventorySchedulingStats }>(
      `${API_BASE}/stats`
    ).then(r => r.data),
  });
}

// ============================================================
// Inventory Audit
// ============================================================

export function useInventoryAudit(filters?: InventoryAuditFilters) {
  const searchParams = new URLSearchParams();
  if (filters?.page) searchParams.set('page', filters.page.toString());
  if (filters?.pageSize) searchParams.set('pageSize', filters.pageSize.toString());
  if (filters?.audit_type) searchParams.set('audit_type', filters.audit_type);
  if (filters?.warehouse_id) searchParams.set('warehouse_id', filters.warehouse_id.toString());
  if (filters?.product_id) searchParams.set('product_id', filters.product_id.toString());
  if (filters?.performed_by) searchParams.set('performed_by', filters.performed_by.toString());
  if (filters?.date_from) searchParams.set('date_from', filters.date_from);
  if (filters?.date_to) searchParams.set('date_to', filters.date_to);
  if (filters?.search) searchParams.set('search', filters.search);

  return useQuery({
    queryKey: ['inventory-audit', filters],
    queryFn: () => fetchJson<{ success: boolean; data: PaginatedResponse<InventoryAudit> }>(
      `${API_BASE}/audit?${searchParams}`
    ).then(r => r.data),
  });
}

// ============================================================
// Helper: Get Display Status Badge
// ============================================================

export function getDeliveryStatusBadge(status: string): { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' } {
  switch (status) {
    case 'DRAFT': return { label: 'Draft', variant: 'outline' };
    case 'CONFIRMED': return { label: 'Confirmed', variant: 'default' };
    case 'IN_TRANSIT': return { label: 'In Transit', variant: 'warning' };
    case 'ARRIVING_TODAY': return { label: 'Arriving Today', variant: 'warning' };
    case 'RECEIVED': return { label: 'Received', variant: 'success' };
    case 'PARTIAL': return { label: 'Partial', variant: 'warning' };
    case 'DELAYED': return { label: 'Delayed', variant: 'destructive' };
    case 'CANCELLED': return { label: 'Cancelled', variant: 'secondary' };
    case 'OVERDUE': return { label: 'Overdue', variant: 'destructive' };
    case 'TODAY': return { label: 'Today', variant: 'warning' };
    case 'TOMORROW': return { label: 'Tomorrow', variant: 'warning' };
    case 'THIS_WEEK': return { label: 'This Week', variant: 'default' };
    default: return { label: status, variant: 'default' };
  }
}

export function getScheduleStatusBadge(status: ScheduleStatus): { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' } {
  switch (status) {
    case 'PENDING': return { label: 'Pending', variant: 'warning' };
    case 'EXECUTING': return { label: 'Executing', variant: 'warning' };
    case 'COMPLETED': return { label: 'Completed', variant: 'success' };
    case 'FAILED': return { label: 'Failed', variant: 'destructive' };
    case 'SKIPPED': return { label: 'Skipped', variant: 'secondary' };
    case 'CANCELLED': return { label: 'Cancelled', variant: 'secondary' };
    default: return { label: status, variant: 'default' };
  }
}

export function getListingAdviceBadge(advice: ListingAdvice): { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' } {
  switch (advice) {
    case 'OK_TO_LIST': return { label: 'OK to List', variant: 'success' };
    case 'DO_NOT_LIST_OUT_OF_STOCK': return { label: 'Do Not List', variant: 'destructive' };
    case 'LIST_SOON_DELIVERY_TOMORROW': return { label: 'Delivery Tomorrow', variant: 'warning' };
    default: return { label: advice, variant: 'default' };
  }
}