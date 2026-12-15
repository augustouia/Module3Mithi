/**
 * M3 Inventory Scheduling Dashboard
 * Overview stats and quick actions
 */

'use client';

import { useInventorySchedulingStats } from '@hooks/useInventoryScheduling';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from 'next/link';
import {
  Truck,
  Package,
  AlertTriangle,
  CheckCircle,
  Clock,
  ArrowRight
} from 'lucide-react';

interface InventoryDashboardProps {
  warehouseId?: number;
}

export function InventoryDashboard({ warehouseId }: InventoryDashboardProps) {
  const { data, isLoading } = useInventorySchedulingStats();

  const stats = [
    {
      title: 'Pending Deliveries',
      value: data?.pending_deliveries || 0,
      icon: Truck,
      color: 'text-blue-600 bg-blue-50',
      border: 'border-blue-200',
      description: 'Delivery schedules awaiting receipt',
      action: { label: 'View Deliveries', href: '/m3-inventory-scheduling/deliveries' },
    },
    {
      title: 'Pending Stock Schedules',
      value: data?.pending_stock_schedules || 0,
      icon: Package,
      color: 'text-purple-600 bg-purple-50',
      border: 'border-purple-200',
      description: 'Replenishment/transfer schedules pending execution',
      action: { label: 'View Schedules', href: '/m3-inventory-scheduling/stock-schedules' },
    },
    {
      title: 'Out of Stock (with Delivery)',
      value: data?.out_of_stock_with_delivery || 0,
      icon: AlertTriangle,
      color: 'text-yellow-600 bg-yellow-50',
      border: 'border-yellow-200',
      description: 'Products out of stock but delivery expected',
      action: { label: 'View Stock', href: '/m3-inventory-scheduling/stock-availability?listing_advice=LIST_SOON_DELIVERY_TOMORROW' },
    },
    {
      title: 'Products Ready to List',
      value: data?.products_ready_to_list || 0,
      icon: CheckCircle,
      color: 'text-green-600 bg-green-50',
      border: 'border-green-200',
      description: 'In stock and available for listing',
      action: { label: 'View Products', href: '/m3-inventory-scheduling/stock-availability?listing_advice=OK_TO_LIST' },
    },
    {
      title: 'Deliveries Due Today',
      value: data?.deliveries_due_today || 0,
      icon: Clock,
      color: 'text-red-600 bg-red-50',
      border: 'border-red-200',
      description: 'Deliveries expected today',
      action: { label: 'View Today', href: '/m3-inventory-scheduling/deliveries?date_from=today' },
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map(() => (
          <Card key={Math.random()} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-4 w-1/4 bg-muted rounded mb-4"></div>
              <div className="h-8 w-1/2 bg-muted rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Inventory Scheduling Dashboard</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map((stat, index) => (
          <Card key={index} className={`border-${stat.border}`}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold">{stat.value}</div>
                  <p className="text-sm text-muted-foreground mt-1">{stat.description}</p>
                </div>
                <div className={`p-3 rounded-full ${stat.color}`}>
                  <stat.icon className="w-6 h-6" />
                </div>
              </div>
              {stat.action && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4 w-full"
                  asChild
                >
                  <Link href={stat.action.href}>
                    {stat.action.label} <ArrowRight className="w-4 h-4 ml-1" />
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="primary">
              <Link href="/m3-inventory-scheduling/deliveries/new">+ Create Delivery Schedule</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/m3-inventory-scheduling/stock-schedules/new">+ Create Stock Schedule</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/m3-inventory-scheduling/stock-availability">View Stock Availability</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/m3-inventory-scheduling/audit">View Audit Trail</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}