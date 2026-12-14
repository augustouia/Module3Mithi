import { AlertsPreview, RecentMovements } from '@/components/features/dashboard/activity-panels'
import { FlowChart } from '@/components/features/dashboard/flow-chart'
import { HeroBanner } from '@/components/features/dashboard/hero-banner'
import { KpiGrid } from '@/components/features/dashboard/kpi-grid'
import { RolePermissions } from '@/components/features/dashboard/role-permissions'
import { SpaceUtilization } from '@/components/features/dashboard/space-utilization'
import { WorkspaceCards } from '@/components/features/dashboard/workspace-cards'
import { PageHeader } from '@/components/shared/shared'
import { getCurrentStaff } from '@/lib/auth/auth'

export default async function DashboardPage() {
  const staff = await getCurrentStaff()

  if (staff?.role === 'WAREHOUSE_PERSONNEL') {
    return (
      <>
        <PageHeader
          title="Floor Dashboard"
          description={`Receiving, picking and bin capacity for ${staff.assignedWarehouse}.`}
        />
        <HeroBanner />
        <KpiGrid />
        <div className="grid gap-4 lg:grid-cols-5">
          <RecentMovements />
          <AlertsPreview />
        </div>
        <SpaceUtilization />
        <RolePermissions />
      </>
    )
  }

  return (
    <>
      <PageHeader title="Inventory Control" description="Stock accuracy, valuation and holds across all Mithi warehouses." />
      <HeroBanner />
      <KpiGrid />
      <div className="grid gap-4 lg:grid-cols-5">
        <FlowChart />
        <SpaceUtilization />
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <RecentMovements />
        <AlertsPreview />
      </div>
      <WorkspaceCards />
      <RolePermissions />
    </>
  )
}
