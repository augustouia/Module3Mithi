'use client'

import { AlertBoard } from '@/components/features/alerts/alert-board'

interface AlertsPageProps {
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

export function AlertsPage({ user, initialData }: AlertsPageProps) {
  if (!user || !initialData) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Low Stock Alerts</h1>
          <p className="mt-2 text-muted-foreground">Please sign in to access this page</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col gap-4 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Low Stock Alerts</h1>
          <p className="text-muted-foreground">Reorder point breaches requiring attention</p>
        </div>
      </div>
      <div className="flex-1">
        <AlertBoard
          alerts={initialData.alerts}
          products={initialData.products}
          warehouses={initialData.warehouses}
          userRole={user.role}
          userWarehouseId={user.warehouseId}
        />
      </div>
    </div>
  )
}