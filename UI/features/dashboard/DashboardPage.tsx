'use client'

import { HeroBanner } from '@/components/features/dashboard/hero-banner'
import { KpiGrid } from '@/components/features/dashboard/kpi-grid'
import { WorkspaceCards } from '@/components/features/dashboard/workspace-cards'
import { FlowChart } from '@/components/features/dashboard/flow-chart'
import { ActivityPanels } from '@/components/features/dashboard/activity-panels'
import { useMemo } from 'react'
import { SpaceUtilization } from '@/components/features/dashboard/space-utilization'
import { RolePermissions } from '@/components/features/dashboard/role-permissions'

interface DashboardPageProps {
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

export function DashboardPage({ user, initialData }: DashboardPageProps) {
  if (!user || !initialData) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Welcome to Mithi WMS</h1>
          <p className="mt-2 text-muted-foreground">Please sign in to access your dashboard</p>
        </div>
      </div>
    )
  }

  const isWarehouse = user.role === 'WAREHOUSE_PERSONNEL'

  const productById = useMemo(() => {
    const map = new Map<number, any>()
    initialData.products?.forEach((p) => map.set(p.id, p))
    return (id: number) => map.get(id)
  }, [initialData.products])

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col gap-6 p-4 md:p-6 lg:p-8">
      <HeroBanner />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <KpiGrid
          products={initialData.products}
          alerts={initialData.alerts}
          reservations={initialData.reservations}
          userRole={user.role}
        />
        <WorkspaceCards
          warehouses={initialData.warehouses}
          products={initialData.products}
          userRole={user.role}
          userWarehouseId={user.warehouseId}
        />
        <FlowChart weeklyFlow={[]} />
        <ActivityPanels
          movements={initialData.movements}
          alerts={initialData.alerts}
          reservations={initialData.reservations}
          productById={productById}
        />
        <SpaceUtilization
          warehouses={initialData.warehouses}
          bins={initialData.bins}
        />
        <RolePermissions userRole={user.role} />
      </div>
    </div>
  )
}