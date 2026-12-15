/**
 * M3 Delivery Schedule Table
 * Lists delivery schedules with status, items, and actions
 */

'use client';

import { useState } from 'react';
import { DataTable } from '@/components/ui/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useDeliverySchedules, useUpdateDeliverySchedule, useReceiveDelivery, getDeliveryStatusBadge } from '@hooks/useInventoryScheduling';
import type { DeliverySchedule, DeliveryScheduleItem, DeliveryStatus, ReceiveDeliveryItemInput } from '@shared/types/m3-inventory-scheduling';

interface DeliveryScheduleTableProps {
  warehouseId?: number;
  initialFilters?: {
    status?: string;
    startDate?: string;
    endDate?: string;
  };
}

export function DeliveryScheduleTable({ warehouseId, initialFilters }: DeliveryScheduleTableProps) {
  const [filters, setFilters] = useState({
    status: (initialFilters?.status as DeliveryStatus) || undefined,
    startDate: initialFilters?.startDate || '',
    endDate: initialFilters?.endDate || '',
    search: '',
    page: 1,
    pageSize: 20,
  });

  const [selectedDelivery, setSelectedDelivery] = useState<{
    delivery: any;
    items: any[];
  } | null>(null);
  const [receiveModalOpen, setReceiveModalOpen] = useState(false);
  const [receivingItems, setReceivingItems] = useState<Record<number, number>>({});

  const { data, isLoading } = useDeliverySchedules({
    page: filters.page,
    pageSize: filters.pageSize,
    status: filters.status || undefined,
    start_date: filters.startDate || undefined,
    end_date: filters.endDate || undefined,
    warehouse_id: warehouseId,
  });

  const updateStatus = useUpdateDeliverySchedule(0);
  const receiveDelivery = useReceiveDelivery(0);

  const columns = [
    {
      accessorKey: 'reference',
      header: 'Reference',
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.getValue('reference')}</span>
      ),
    },
    {
      accessorKey: 'merchant_name',
      header: 'Merchant',
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.getValue('merchant_name') || '—'}</p>
          <p className="text-xs text-muted-foreground">{row.getValue('merchant_email') || ''}</p>
        </div>
      ),
    },
    {
      accessorKey: 'warehouse_name',
      header: 'Warehouse',
      cell: ({ row }) => (
        <span className="font-medium">{row.getValue('warehouse_name') || '—'}</span>
      ),
    },
    {
      accessorKey: 'expected_at',
      header: 'Expected',
      cell: ({ row }) => {
        const date = row.getValue('expected_at');
        if (!date) return <span className="text-muted-foreground">—</span>;
        const parsed = parseISO(date);
        return (
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3 text-muted-foreground" />
            <span>{format(parsed, 'MMM d, yyyy HH:mm')}</span>
          </div>
        );
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.getValue('status') as string;
        const displayStatus = row.getValue('display_status') as string;
        const { label, variant } = getDeliveryStatusBadge(displayStatus);
        return <Badge variant={variant}>{label}</Badge>;
      },
    },
    {
      accessorKey: 'items',
      header: 'Items / Qty',
      cell: ({ row }) => (
        <div className="text-sm">
          <p className="font-medium">{row.getValue('item_count')} items</p>
          <p className="text-muted-foreground">
            {row.getValue('total_received_qty') || 0} / {row.getValue('total_expected_qty') || 0}
          </p>
        </div>
      ),
    },
    {
      accessorKey: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const delivery = row.original;
        return (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedDelivery({ delivery: row.original, items: [] })}
              title="View Details"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </Button>
            {['DRAFT', 'CONFIRMED', 'IN_TRANSIT', 'ARRIVING_TODAY', 'PARTIAL'].includes(delivery.status) && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setReceiveModalOpen(true);
                  // Fetch items
                  fetch(`${window.location.origin}/api/m3-inventory-scheduling/delivery-schedules/${delivery.id}`)
                    .then(r => r.json())
                    .then(data => setSelectedDelivery({ delivery: row.original, items: data.data.items || [] }));
                }}
                title="Receive Items"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </Button>
            )}
            {delivery.status !== 'CANCELLED' && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => updateStatus.mutate({ id: delivery.id, status: 'CANCELLED' })}
                title="Cancel"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  const handleReceiveSubmit = async () => {
    const items: ReceiveDeliveryItemInput[] = Object.entries(receivingItems)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, qty]) => ({
        item_id: parseInt(itemId),
        received_qty: qty,
      }));

    if (items.length === 0) return;

    try {
      const deliveryId = selectedDelivery?.delivery?.id;
      if (!deliveryId) return;

      await receiveDelivery.mutateAsync({ id: deliveryId, items });
      setReceiveModalOpen(false);
      setReceivingItems({});
      setSelectedDelivery(null);
    } catch (error) {
      console.error('Receive failed:', error);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-4 p-4 bg-card border rounded-lg">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium mb-1">Search</label>
          <Input
            placeholder="Search reference, merchant..."
            value={filters.search}
            onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })}
          />
        </div>
        <div className="min-w-[150px]">
          <label className="block text-sm font-medium mb-1">Status</label>
          <Select value={filters.status} onValueChange={v => setFilters({ ...filters, status: v, page: 1 })}>
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Statuses</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="CONFIRMED">Confirmed</SelectItem>
              <SelectItem value="IN_TRANSIT">In Transit</SelectItem>
              <SelectItem value="ARRIVING_TODAY">Arriving Today</SelectItem>
              <SelectItem value="RECEIVED">Received</SelectItem>
              <SelectItem value="PARTIAL">Partial</SelectItem>
              <SelectItem value="DELAYED">Delayed</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[150px]">
          <label className="block text-sm font-medium mb-1">From</label>
          <Input
            type="date"
            value={filters.startDate}
            onChange={e => setFilters({ ...filters, startDate: e.target.value, page: 1 })}
          />
        </div>
        <div className="min-w-[150px]">
          <label className="block text-sm font-medium mb-1">To</label>
          <Input
            type="date"
            value={filters.endDate}
            onChange={e => setFilters({ ...filters, endDate: e.target.value, page: 1 })}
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

      {/* Receive Modal */}
      {receiveModalOpen && selectedDelivery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card w-full max-w-3xl mx-4 max-h-[80vh] overflow-y-auto rounded-lg border p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Receive Delivery: {selectedDelivery.delivery.reference}</h2>
              <Button variant="ghost" size="icon" onClick={() => { setReceiveModalOpen(false); setReceivingItems({}); }}>
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
              </Button>
            </div>

            <div className="space-y-4">
              {selectedDelivery.delivery.items?.map(item => (
                <div key={item.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-medium">{item.product_name}</p>
                      <p className="text-sm text-muted-foreground">SKU: {item.product_sku} • Expected: {item.expected_qty} • Received: {item.received_qty}</p>
                    </div>
                    <Badge variant="secondary">{item.expected_qty - item.received_qty} remaining</Badge>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min="0"
                      max={item.expected_qty - item.received_qty}
                      placeholder="Qty to receive"
                      value={receivingItems[item.id] || 0}
                      onChange={e => setReceivingItems(r => ({ ...r, [item.id]: parseInt(e.target.value) || 0 }))}
                      className="w-32"
                    />
                  </div>
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => { setReceiveModalOpen(false); setReceivingItems({}); }}>Cancel</Button>
                <Button onClick={handleReceiveSubmit} disabled={Object.values(receivingItems).every(v => v === 0)}>
                  Receive Items
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedDelivery && !receiveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card w-full max-w-2xl mx-4 max-h-[80vh] overflow-y-auto rounded-lg border p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">{selectedDelivery.delivery.reference}</h2>
              <Button variant="ghost" size="icon" onClick={() => setSelectedDelivery(null)}>
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
              </Button>
            </div>

            <dl className="grid grid-cols-2 gap-4 mb-6">
              <div><dt className="text-sm text-muted-foreground">Merchant</dt><dd className="font-medium">{selectedDelivery.delivery.merchant_name || '—'}</dd></div>
              <div><dt className="text-sm text-muted-foreground">Warehouse</dt><dd className="font-medium">{selectedDelivery.delivery.warehouse_name}</dd></div>
              <div><dt className="text-sm text-muted-foreground">Expected</dt><dd>{new Date(selectedDelivery.delivery.expected_at).toLocaleString()}</dd></div>
              <div><dt className="text-sm text-muted-foreground">Status</dt><dd>{getDeliveryStatusBadge(selectedDelivery.delivery.display_status || selectedDelivery.delivery.status).label}</dd></div>
            </dl>

            <div className="border-t pt-4">
              <h3 className="font-medium mb-2">Items</h3>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {selectedDelivery.delivery.items?.map(item => (
                  <div key={item.id} className="flex justify-between items-center p-3 border rounded">
                    <div>
                      <p className="font-medium">{item.product_name}</p>
                      <p className="text-sm text-muted-foreground">Expected: {item.expected_qty} • Received: {item.received_qty}</p>
                    </div>
                    <Badge variant={(item.received_qty >= item.expected_qty) ? 'success' : 'warning'}>
                      {item.received_qty} / {item.expected_qty}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setSelectedDelivery(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}