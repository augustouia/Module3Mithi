/**
 * M3 Audit Trail Table
 * View inventory audit trail with filters and pagination
 */

'use client';

import { useState } from 'react';
import { DataTable } from '@/components/ui/data-table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { useInventoryAudit } from '@hooks/useInventoryScheduling';
import type { InventoryAudit, InventoryAuditFilters, AuditType } from '@shared/types/m3-inventory-scheduling';
import { format, parseISO } from 'date-fns';

interface AuditTrailTableProps {
  warehouseId?: number;
}

export function AuditTrailTable({ warehouseId }: AuditTrailTableProps) {
  const [filters, setFilters] = useState<Required<Pick<InventoryAuditFilters, 'page' | 'pageSize'>> & Omit<InventoryAuditFilters, 'page' | 'pageSize'>>({
    page: 1,
    pageSize: 50,
    warehouse_id: warehouseId,
  });

  const { data, isLoading } = useInventoryAudit(filters);

  const columns = [
    {
      accessorKey: 'id',
      header: 'ID',
      cell: ({ row }) => (
        <span className="font-mono text-sm text-muted-foreground">#{row.getValue('id')}</span>
      ),
    },
    {
      accessorKey: 'reference',
      header: 'Reference',
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.getValue('reference')}</span>
      ),
    },
    {
      accessorKey: 'created_at',
      header: 'Timestamp',
      cell: ({ row }) => {
        const date = row.getValue('created_at');
        if (!date) return <span className="text-muted-foreground">—</span>;
        return (
          <div className="text-sm">
            <div>{format(parseISO(date), 'MMM d, yyyy HH:mm:ss')}</div>
          </div>
        );
      },
    },
    {
      accessorKey: 'audit_type',
      header: 'Action',
      cell: ({ row }) => {
        const type = row.getValue('audit_type') as AuditType;
        const variant =
          type === 'DELIVERY_RECEIVED' ? 'success' :
          type === 'STOCK_CHANGE' ? 'warning' :
          type === 'TRANSFER' ? 'secondary' :
          type === 'MANUAL_ADJUSTMENT' ? 'outline' :
          type === 'DELIVERY_SCHEDULED' ? 'default' :
          type === 'STOCK_SCHEDULED' ? 'default' :
          type === 'CYCLE_COUNT' ? 'secondary' :
          type === 'DAMAGE_RECORDED' ? 'destructive' :
          type === 'EXPIRY_RECORDED' ? 'destructive' :
          type === 'RESERVATION' ? 'warning' :
          type === 'SYSTEM_SYNC' ? 'outline' : 'default';
        return <Badge variant={variant as any}>{type}</Badge>;
      },
    },
    {
      accessorKey: 'related_entity_type',
      header: 'Reference',
      cell: ({ row }) => {
        const refType = row.getValue('related_entity_type') as string;
        const refId = row.getValue('related_entity_id') as number;
        if (!refType) return <span className="text-muted-foreground">—</span>;
        return (
          <span className="font-mono text-sm">
            {refType} #{refId}
          </span>
        );
      },
    },
    {
      accessorKey: 'product_sku',
      header: 'SKU',
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.getValue('product_sku') || '—'}</span>
      ),
    },
    {
      accessorKey: 'product_name',
      header: 'Product',
      cell: ({ row }) => (
        <span className="text-sm">{row.getValue('product_name') || '—'}</span>
      ),
    },
    {
      accessorKey: 'warehouse_name',
      header: 'Warehouse',
      cell: ({ row }) => (
        <span className="text-sm">{row.getValue('warehouse_name') || '—'}</span>
      ),
    },
    {
      accessorKey: 'qty_change',
      header: 'Qty Change',
      cell: ({ row }) => {
        const change = row.getValue('qty_change') as number;
        const color = change > 0 ? 'text-green-600' : change < 0 ? 'text-red-600' : 'text-muted-foreground';
        const prefix = change > 0 ? '+' : '';
        return (
          <span className={`font-mono font-medium ${color}`}>
            {prefix}{change}
          </span>
        );
      },
    },
    {
      accessorKey: 'qty_before',
      header: 'Before',
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">{row.getValue('qty_before')}</span>
      ),
    },
    {
      accessorKey: 'qty_after',
      header: 'After',
      cell: ({ row }) => (
        <span className="text-sm font-medium">{row.getValue('qty_after')}</span>
      ),
    },
    {
      accessorKey: 'performed_by_name',
      header: 'Performed By',
      cell: ({ row }) => (
        <span className="text-sm">{row.getValue('performed_by_name') || 'System'}</span>
      ),
    },
    {
      accessorKey: 'notes',
      header: 'Notes',
      cell: ({ row }) => {
        const notes = row.getValue('notes') as string;
        if (!notes) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm max-w-xs truncate block" title={notes}>{notes}</span>;
      },
    },
  ];

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-4 p-4 bg-card border rounded-lg">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium mb-1">Search</label>
          <Input
            placeholder="Search SKU, notes, reference..."
            value={filters.search || ''}
            onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })}
          />
        </div>
        <div className="min-w-[180px]">
          <label className="block text-sm font-medium mb-1">Audit Type</label>
          <Select value={filters.audit_type || ''} onValueChange={v => setFilters({ ...filters, audit_type: v as AuditType || undefined, page: 1 })}>
            <SelectTrigger>
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All</SelectItem>
              <SelectItem value="STOCK_CHANGE">Stock Change</SelectItem>
              <SelectItem value="DELIVERY_RECEIVED">Delivery Received</SelectItem>
              <SelectItem value="DELIVERY_SCHEDULED">Delivery Scheduled</SelectItem>
              <SelectItem value="STOCK_SCHEDULED">Stock Scheduled</SelectItem>
              <SelectItem value="MANUAL_ADJUSTMENT">Manual Adjustment</SelectItem>
              <SelectItem value="CYCLE_COUNT">Cycle Count</SelectItem>
              <SelectItem value="DAMAGE_RECORDED">Damage Recorded</SelectItem>
              <SelectItem value="EXPIRY_RECORDED">Expiry Recorded</SelectItem>
              <SelectItem value="TRANSFER">Transfer</SelectItem>
              <SelectItem value="RESERVATION">Reservation</SelectItem>
              <SelectItem value="SYSTEM_SYNC">System Sync</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[150px]">
          <label className="block text-sm font-medium mb-1">From Date</label>
          <DatePicker
            selected={filters.date_from ? parseISO(filters.date_from) : undefined}
            onSelect={date => setFilters({ ...filters, date_from: date ? date.toISOString().split('T')[0] : undefined, page: 1 })}
            placeholder="Start date"
          />
        </div>
        <div className="min-w-[150px]">
          <label className="block text-sm font-medium mb-1">To Date</label>
          <DatePicker
            selected={filters.date_to ? parseISO(filters.date_to) : undefined}
            onSelect={date => setFilters({ ...filters, date_to: date ? date.toISOString().split('T')[0] : undefined, page: 1 })}
            placeholder="End date"
          />
        </div>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={data?.data || []}
        isLoading={isLoading}
        pagination={{
          page: filters.page,
          pageSize: filters.pageSize,
          total: data?.total || 0,
          onPageChange: (page: number) => setFilters(f => ({ ...f, page })),
          onPageSizeChange: (pageSize: number) => setFilters(f => ({ ...f, pageSize, page: 1 })),
        }}
      />
    </div>
  );
}