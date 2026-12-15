import { WmsProvider } from '@/components/shared/wms-provider'
import { ReservationsPage } from '@/features/reservations/ReservationsPage'
import { getCurrentStaff } from '@/lib/auth/auth'
import { warehouses, products, movements, reservations, alerts } from '@/lib/wms/data'

export default async function ReservationsPageRoute() {
  const staff = await getCurrentStaff()

  if (!staff) {
    return <ReservationsPage user={null} initialData={null} />
  }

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
      <ReservationsPage user={staff} initialData={initialData} />
    </WmsProvider>
  )
}