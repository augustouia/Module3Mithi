'use client'

import { InventoryBrowser } from '@/components/features/inventory/inventory-browser'
import { ProductSheet } from '@/components/features/inventory/product-sheet'

interface InventoryPageProps {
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

export function InventoryPage({ user, initialData }: InventoryPageProps) {
  if (!user || !initialData) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Inventory</h1>
          <p className="mt-2 text-muted-foreground">Please sign in to access this page</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col gap-4 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Inventory</h1>
          <p className="text-muted-foreground">Physical, reserved & available stock across all warehouses</p>
        </div>
      </div>
      <div className="flex-1 flex gap-4">
        <div className="flex-1 min-w-0">
          <InventoryBrowser
            products={initialData.products}
            warehouses={initialData.warehouses}
            userRole={user.role}
            userWarehouseId={user.warehouseId}
          />
        </div>
        <ProductSheet
          products={initialData.products}
          movements={initialData.movements}
          reservations={initialData.reservations}
          alerts={initialData.alerts}
        />
      </div>
    </div>
  )
}