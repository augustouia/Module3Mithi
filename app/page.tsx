import { WmsProvider } from '@/components/shared/wms-provider'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { getCurrentStaff } from '@/lib/auth/auth'
import { warehouses, products, movements, reservations, alerts } from '@/lib/wms/data'
import { headers } from 'next/headers'

export default async function HomePage() {
  const staff = await getCurrentStaff()

  if (!staff) {
    return <DashboardPage user={null} initialData={null} />
  }

  // Filter data based on role/warehouse
  const userWarehouses = staff.warehouseId
    ? warehouses.filter(w => w.id === staff.warehouseId)
    : warehouses

  const userProducts = staff.warehouseId
    ? products.filter(p => p.warehouseId === staff.warehouseId)
    : products

  const userMovements = staff.warehouseId
    ? movements.filter(m => m.warehouseId === staff.warehouseId)
    : movements

  const userReservations = staff.warehouseId
    ? reservations.filter(r => r.warehouseId === staff.warehouseId)
    : reservations

  const userAlerts = staff.warehouseId
    ? alerts.filter(a => a.warehouseId === staff.warehouseId)
    : alerts

  const initialData = {
    warehouses: userWarehouses,
    bins: [],
    products: userProducts,
    movements: userMovements,
    reservations: userReservations,
    alerts: userAlerts,
  }

  return (
    <WmsProvider user={staff} initialData={initialData}>
      <DashboardPage user={staff} initialData={initialData} />
    </WmsProvider>
  )
}