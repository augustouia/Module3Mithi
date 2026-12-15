'use client'

import { WarehouseMap } from '@/components/features/warehouses/warehouse-map'

interface WarehouseMapPageProps {
  user: {
    id: string
    email: string
    name: string
    role: string
    shift: string
    warehouseId: number | null
    assignedWarehouse: string
  } | null
  initialData: {
    warehouses: any[]
    bins: any[]
    products: any[]
    movements: any[]
    reservations: any[]
    alerts: any[]
  } | null
}

export function WarehouseMapPage({ user, initialData }: WarehouseMapPageProps) {
  if (!user || !initialData) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Warehouse Map</h1>
          <p className="mt-2 text-muted-foreground">Please sign in to access this page</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col gap-4 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Warehouse Map</h1>
          <p className="text-muted-foreground">Zones, racks & bin occupancy across all warehouses</p>
        </div>
      </div>
      <div className="flex-1">
        <WarehouseMap
          warehouses={initialData.warehouses}
          bins={initialData.bins}
          userRole={user.role}
          userWarehouseId={user.warehouseId}
        />
      </div>
    </div>
  )
}