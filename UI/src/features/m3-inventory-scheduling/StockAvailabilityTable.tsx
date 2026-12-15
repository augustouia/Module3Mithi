/**
 * M3 Stock Availability Table
 * Real-time stock availability with in-transit, pending schedules, and listing advice
 */

'use client';

import { useState, useMemo } from 'react';
import { DataTable } from '@/components/ui/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStockAvailability, getListingAdviceBadge, getDeliveryStatusBadge } from '@hooks/useInventoryScheduling';
import type { StockAvailability, ListingAdvice, StockAvailabilityFilters } from '@shared/types/m3-inventory-scheduling';

interface StockAvailabilityTableProps {
  warehouseId?: number;
}

export function StockAvailabilityTable({ warehouseId }: StockAvailabilityTableProps) {
  const [filters, setFilters] = useState<StockAvailabilityFilters>({
    page: 1,
    pageSize: 50,
    warehouse_id: warehouseId,
  });

  const { data, isLoading } = useStockAvailability(filters);

  // Summary stats
  const stats = useMemo(() => {
    const rows = data?.data || [];
    return {
      total: rows.length,
      inStock: rows.filter(r => r.stock_status === 'IN_STOCK').length,
      lowStock: rows.filter(r => r.stock_status === 'LOW_STOCK').length,
      outOfStock: rows.filter(r => r.stock_status === 'OUT_OF_STOCK').length,
      listSoonDelivery: rows.filter(r => r.listing_advice === 'LIST_SOON_DELIVERY_TOMORROW').length,
      doNotList: rows.filter(r => r.listing_advice === 'DO_NOT_LIST_OUT_OF_STOCK').length,
      okToList: rows.filter(r => r.listing_advice === 'OK_TO_LIST').length,
    };
  }, [data]);

  const columns = [
    {
      accessorKey: 'sku',
      header: 'SKU',
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.getValue('sku')}</span>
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
        <span className="text-sm">{row.getValue('warehouse_name')}</span>
      ),
    },
    {
      accessorKey: 'available_stock',
      header: 'Available',
      cell: ({ row }) => (
        <div className="font-mono font-medium">{row.getValue('available_stock')}</div>
      ),
    },
    {
      accessorKey: 'physical_stock',
      header: 'Physical',
      cell: ({ row }) => (
        <div className="text-sm text-muted-foreground">{row.getValue('physical_stock')}</div>
      ),
    },
    {
      accessorKey: 'reserved_stock',
      header: 'Reserved',
      cell: ({ row }) => (
        <div className="text-sm text-muted-foreground">{row.getValue('reserved_stock')}</div>
      ),
    },
    {
      accessorKey: 'in_transit_qty',
      header: 'In Transit',
      cell: ({ row }) => {
        const qty = row.getValue('in_transit_qty') as number;
        if (qty === 0) return <span className="text-muted-foreground">—</span>;
        return (
          <Badge variant="secondary" className="text-blue-600 bg-blue-50 border-blue-200">
            +{qty}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'next_expected_delivery',
      header: 'Next Delivery',
      cell: ({ row }) => {
        const date = row.getValue('next_expected_delivery');
        if (!date) return <span className="text-muted-foreground">—</span>;
        const parsed = new Date(date);
        const now = new Date();
        const diffDays = Math.ceil((parsed.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        return (
          <div className="text-sm">
            <span className={diffDays <= 1 ? 'text-warning' : ''}>
              {parsed.toLocaleDateString()}
            </span>
            {diffDays > 0 && <span className="text-xs text-muted-foreground ml-1">({diffDays}d)</span>}
          </div>
        );
      },
    },
    {
      accessorKey: 'stock_status',
      header: 'Stock Status',
      cell: ({ row }) => {
        const status = row.getValue('stock_status') as string;
        const variant = status === 'OUT_OF_STOCK' ? 'destructive' : status === 'LOW_STOCK' ? 'warning' : 'success';
        return <Badge variant={variant as any}>{status}</Badge>;
      },
    },
    {
      accessorKey: 'listing_advice',
      header: 'Listing Advice',
      cell: ({ row }) => {
        const advice = row.getValue('listing_advice') as ListingAdvice;
        const { label, variant } = getListingAdviceBadge(advice);
        return <Badge variant={variant as any}>{label}</Badge>;
      },
    },
    {
      accessorKey: 'reorder_point',
      header: 'Reorder Pt',
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">{row.getValue('reorder_point')}</span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Total Products" value={stats.total} variant="default" />
        <StatCard title="In Stock" value={stats.inStock} variant="success" />
        <StatCard title="Low Stock" value={stats.lowStock} variant="warning" />
        <StatCard title="Out of Stock" value={stats.outOfStock} variant="destructive" />
        <StatCard title="Delivery Tomorrow" value={stats.listSoonDelivery} variant="secondary" />
        <StatCard title="Do Not List" value={stats.doNotList} variant="secondary" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 p-4 bg-card border rounded-lg">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium mb-1">Search</label>
          <Input
            placeholder="Search SKU, product name..."
            value={filters.search || ''}
            onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })}
          />
        </div>
        <div className="min-w-[150px]">
          <label className="block text-sm font-medium mb-1">Stock Status</label>
          <Select value={filters.stock_status || ''} onValueChange={v => setFilters({ ...filters, stock_status: v as any || undefined, page: 1 })}>
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All</SelectItem>
              <SelectItem value="IN_STOCK">In Stock</SelectItem>
              <SelectItem value="LOW_STOCK">Low Stock</SelectItem>
              <SelectItem value="OUT_OF_STOCK">Out of Stock</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[180px]">
          <label className="block text-sm font-medium mb-1">Listing Advice</label>
          <Select value={filters.listing_advice || ''} onValueChange={v => setFilters({ ...filters, listing_advice: v as any || undefined, page: 1 })}>
            <SelectTrigger>
              <SelectValue placeholder="All Advice" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All</SelectItem>
              <SelectItem value="OK_TO_LIST">OK to List</SelectItem>
              <SelectItem value="DO_NOT_LIST_OUT_OF_STOCK">Do Not List</SelectItem>
              <SelectItem value="LIST_SOON_DELIVERY_TOMORROW">Delivery Tomorrow</SelectItem>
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

// Simple stat card component
function StatCard({ title, value, variant }: { title: string; value: number; variant: 'default' | 'success' | 'warning' | 'destructive' | 'secondary' }) {
  const colors = {
    default: 'bg-blue-50 text-blue-600 border-blue-200',
    success: 'bg-green-50 text-green-600 border-green-200',
    warning: 'bg-yellow-50 text-yellow-600 border-yellow-200',
    destructive: 'bg-red-50 text-red-600 border-red-200',
    secondary: 'bg-gray-50 text-gray-600 border-gray-200',
  };

  return (
    <div className={`rounded-lg border p-4 ${colors[variant]}`}>
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );
}