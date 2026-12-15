/**
 * M3 Stock Schedule Table
 * Manage and execute stock schedules (availability, pre-orders, restock, seasonal, promo)
 */

'use client';

import { useState } from 'react';
import { DataTable } from '@/components/ui/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format, parseISO } from 'date-fns';
import { useStockSchedules, useExecuteStockSchedule } from '@hooks/useInventoryScheduling';
import type { StockSchedule, StockScheduleFilters, ScheduleStatus, ScheduleType } from '@shared/types/m3-inventory-scheduling';

interface StockScheduleTableProps {
  warehouseId?: number;
}

export function StockScheduleTable({ warehouseId }: StockScheduleTableProps) {
  const [filters, setFilters] = useState<StockScheduleFilters>({
    page: 1,
    pageSize: 20,
    warehouse_id: warehouseId,
  });

  const { data, isLoading } = useStockSchedules(filters);
  const executeMutation = useExecuteStockSchedule();

  const columns = [
    {
      accessorKey: 'reference',
      header: 'Reference',
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.getValue('reference')}</span>
      ),
    },
    {
      accessorKey: 'schedule_type',
      header: 'Type',
      cell: ({ row }) => {
        const type = row.getValue('schedule_type') as ScheduleType;
        const variant =
          type === 'AVAILABLE_ON' ? 'success' :
          type === 'PRE_ORDER_START' ? 'secondary' :
          type === 'PRE_ORDER_END' ? 'secondary' :
          type === 'RESTOCK' ? 'default' :
          type === 'SEASONAL_START' ? 'outline' :
          type === 'SEASONAL_END' ? 'outline' :
          type === 'PROMO_START' ? 'warning' :
          type === 'PROMO_END' ? 'warning' : 'default';
        return <Badge variant={variant as any}>{type}</Badge>;
      },
    },
    {
      accessorKey: 'product_sku',
      header: 'SKU',
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.getValue('product_sku')}</span>
      ),
    },
    {
      accessorKey: 'product_name',
      header: 'Product',
      cell: ({ row }) => (
        <span className="font-medium">{row.getValue('product_name')}</span>
      ),
    },
    {
      accessorKey: 'warehouse_name',
      header: 'Warehouse',
      cell: ({ row }) => (
        <span className="text-sm font-medium">{row.getValue('warehouse_name')}</span>
      ),
    },
    {
      accessorKey: 'source_warehouse_name',
      header: 'From Warehouse',
      cell: ({ row }) => (
        <span className="text-sm">{row.getValue('source_warehouse_name') || '—'}</span>
      ),
    },
    {
      accessorKey: 'qty_to_make_available',
      header: 'Qty to Make Available',
      cell: ({ row }) => (
        <div className="font-mono font-medium">{row.getValue('qty_to_make_available') || 'All'}</div>
      ),
    },
    {
      accessorKey: 'scheduled_at',
      header: 'Scheduled',
      cell: ({ row }) => {
        const date = row.getValue('scheduled_at');
        if (!date) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm">{format(parseISO(date), 'MMM d, yyyy HH:mm')}</span>;
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.getValue('status') as ScheduleStatus;
        const variant =
          status === 'COMPLETED' ? 'success' :
          status === 'EXECUTING' ? 'secondary' :
          status === 'FAILED' ? 'destructive' :
          status === 'CANCELLED' ? 'secondary' :
          status === 'SKIPPED' ? 'outline' : 'warning';
        return <Badge variant={variant as any}>{status}</Badge>;
      },
    },
    {
      accessorKey: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const status = row.getValue('status') as ScheduleStatus;
        const id = row.getValue('id') as number;

        if (status === 'PENDING') {
          return (
            <Button
              variant="primary"
              size="sm"
              onClick={() => executeMutation.mutate(id)}
              disabled={executeMutation.isPending}
            >
              {executeMutation.isPending ? 'Executing...' : 'Execute'}
            </Button>
          );
        }
        return <span className="text-muted-foreground text-sm">—</span>;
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
            placeholder="Search reference, SKU..."
            value={filters.search || ''}
            onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })}
          />
        </div>
        <div className="min-w-[180px]">
          <label className="block text-sm font-medium mb-1">Type</label>
          <Select value={filters.type || ''} onValueChange={v => setFilters({ ...filters, type: v as ScheduleType || undefined, page: 1 })}>
            <SelectTrigger>
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All</SelectItem>
              <SelectItem value="AVAILABLE_ON">Available On</SelectItem>
              <SelectItem value="PRE_ORDER_START">Pre-Order Start</SelectItem>
              <SelectItem value="PRE_ORDER_END">Pre-Order End</SelectItem>
              <SelectItem value="RESTOCK">Restock</SelectItem>
              <SelectItem value="SEASONAL_START">Seasonal Start</SelectItem>
              <SelectItem value="SEASONAL_END">Seasonal End</SelectItem>
              <SelectItem value="PROMO_START">Promo Start</SelectItem>
              <SelectItem value="PROMO_END">Promo End</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[150px]">
          <label className="block text-sm font-medium mb-1">Status</label>
          <Select value={filters.status || ''} onValueChange={v => setFilters({ ...filters, status: v as ScheduleStatus || undefined, page: 1 })}>
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="EXECUTING">Executing</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
              <SelectItem value="SKIPPED">Skipped</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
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