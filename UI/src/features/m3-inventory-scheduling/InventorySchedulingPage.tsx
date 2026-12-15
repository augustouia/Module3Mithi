/**
 * M3 Inventory Scheduling Main Page
 * Tabbed interface for all inventory scheduling features
 */

'use client';

import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { InventoryDashboard } from './InventoryDashboard';
import { DeliveryScheduleTable } from './DeliveryScheduleTable';
import { StockScheduleTable } from './StockScheduleTable';
import { StockAvailabilityTable } from './StockAvailabilityTable';
import { AuditTrailTable } from './AuditTrailTable';
import { Truck, Package, Search, ClipboardList, FileText } from 'lucide-react';

export function InventorySchedulingPage({ warehouseId }: { warehouseId?: number }) {
  const [activeTab, setActiveTab] = useState('dashboard');

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: ClipboardList },
    { id: 'deliveries', label: 'Delivery Schedules', icon: Truck },
    { id: 'stock-schedules', label: 'Stock Schedules', icon: Package },
    { id: 'availability', label: 'Stock Availability', icon: Search },
    { id: 'audit', label: 'Audit Trail', icon: FileText },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Inventory Scheduling</h1>
          <p className="text-muted-foreground">
            Manage delivery schedules, stock movements, and real-time availability
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id} className="gap-2">
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="dashboard">
          <InventoryDashboard warehouseId={warehouseId} />
        </TabsContent>

        <TabsContent value="deliveries">
          <DeliveryScheduleTable warehouseId={warehouseId} />
        </TabsContent>

        <TabsContent value="stock-schedules">
          <StockScheduleTable warehouseId={warehouseId} />
        </TabsContent>

        <TabsContent value="availability">
          <StockAvailabilityTable warehouseId={warehouseId} />
        </TabsContent>

        <TabsContent value="audit">
          <AuditTrailTable warehouseId={warehouseId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}