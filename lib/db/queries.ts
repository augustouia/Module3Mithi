import type { StaffUser } from '@/lib/wms/permissions'
import type { Product, Movement, Reservation, LowStockAlert, Warehouse, StorageBin } from '@/types/wms'
import { warehouses, bins, products, movements, reservations, alerts } from '@/lib/wms/data'

export type WmsSnapshot = {
  warehouses: Warehouse[]
  bins: StorageBin[]
  products: Product[]
  movements: Movement[]
  reservations: Reservation[]
  alerts: LowStockAlert[]
}

let snapshotCache: WmsSnapshot | null = null

function getSnapshot(): WmsSnapshot {
  if (snapshotCache) return snapshotCache
  snapshotCache = {
    warehouses,
    bins,
    products,
    movements,
    reservations,
    alerts,
  }
  return snapshotCache
}

function updateSnapshot(update: Partial<WmsSnapshot>) {
  if (!snapshotCache) getSnapshot()
  snapshotCache = { ...snapshotCache!, ...update }
}

function findProduct(id: number, user: StaffUser): Product | undefined {
  const p = products.find((p) => p.id === id)
  if (!p) return undefined
  if (user.warehouseId && p.warehouseId !== user.warehouseId) return undefined
  return p
}

function findWarehouse(id: number, user: StaffUser): Warehouse | undefined {
  const w = warehouses.find((w) => w.id === id)
  if (!w) return undefined
  if (user.warehouseId && w.id !== user.warehouseId) return undefined
  return w
}

export async function recordMovement(input: Record<string, any>, user: StaffUser): Promise<WmsSnapshot> {
  const snapshot = getSnapshot()

  const product = findProduct(input.productId, user)
  if (!product) throw new Error('Product not found or access denied')

  const warehouse = findWarehouse(product.warehouseId, user)
  if (!warehouse) throw new Error('Warehouse access denied')

  const newMovement: Movement = {
    id: Math.max(...snapshot.movements.map((m) => m.id), 0) + 1,
    reference: `MOV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(Math.max(...snapshot.movements.map((m) => m.id), 0) + 1).padStart(5, '0')}`,
    type: input.type,
    referenceType: input.referenceType || 'MANUAL',
    referenceNumber: input.referenceNumber,
    productId: input.productId,
    warehouseId: product.warehouseId,
    fromBin: input.fromBin,
    toBin: input.toBin,
    quantityBefore: product.physical + product.reserved + product.damaged,
    quantityDelta: input.quantityDelta || 0,
    quantityAfter: product.physical + product.reserved + product.damaged + (input.quantityDelta || 0),
    performedBy: user.name,
    role: user.role,
    createdAt: new Date().toISOString(),
    notes: input.notes,
  }

  const productIndex = snapshot.products.findIndex((p) => p.id === product.id)
  if (productIndex >= 0) {
    const updatedProduct = { ...snapshot.products[productIndex] }
    if (input.type.startsWith('STOCK_IN') || input.type === 'ADJUSTMENT_FOUND') {
      updatedProduct.physical += input.quantityDelta || 0
    } else if (input.type.startsWith('STOCK_OUT') || input.type.startsWith('ADJUSTMENT_')) {
      updatedProduct.physical = Math.max(0, updatedProduct.physical - Math.abs(input.quantityDelta || 0))
    } else if (input.type === 'BIN_TRANSFER' || input.type === 'QUARANTINE_MOVE') {
      // No physical change
    } else if (input.type === 'RESERVATION_CREATE') {
      updatedProduct.reserved += input.quantityDelta || 0
    } else if (input.type === 'RESERVATION_COMMIT') {
      updatedProduct.reserved = Math.max(0, updatedProduct.reserved - Math.abs(input.quantityDelta || 0))
      updatedProduct.physical = Math.max(0, updatedProduct.physical - Math.abs(input.quantityDelta || 0))
    } else if (input.type === 'RESERVATION_RELEASE' || input.type === 'RESERVATION_EXPIRE') {
      updatedProduct.reserved = Math.max(0, updatedProduct.reserved - Math.abs(input.quantityDelta || 0))
    }
    snapshot.products[productIndex] = updatedProduct
  }

  snapshot.movements.unshift(newMovement)
  updateSnapshot(snapshot)
  return snapshot
}

export async function settleReservation(id: number, outcome: 'COMMITTED' | 'RELEASED', user: StaffUser): Promise<WmsSnapshot> {
  const snapshot = getSnapshot()

  const reservationIndex = snapshot.reservations.findIndex((r) => r.id === id)
  if (reservationIndex === -1) throw new Error('Reservation not found')

  const reservation = snapshot.reservations[reservationIndex]
  const product = findProduct(reservation.productId, user)
  if (!product) throw new Error('Product not found or access denied')

  const updatedReservation = { ...reservation }
  if (outcome === 'COMMITTED') {
    updatedReservation.status = 'COMMITTED'
    updatedReservation.reserved = reservation.requested
  } else {
    updatedReservation.status = 'RELEASED'
    updatedReservation.reserved = 0
  }
  snapshot.reservations[reservationIndex] = updatedReservation

  const productIndex = snapshot.products.findIndex((p) => p.id === product.id)
  if (productIndex >= 0) {
    const updatedProduct = { ...snapshot.products[productIndex] }
    if (outcome === 'COMMITTED') {
      updatedProduct.reserved = Math.max(0, updatedProduct.reserved - reservation.requested)
      updatedProduct.physical = Math.max(0, updatedProduct.physical - reservation.requested)
    } else {
      updatedProduct.reserved = Math.max(0, updatedProduct.reserved - reservation.reserved)
    }
    snapshot.products[productIndex] = updatedProduct
  }

  updateSnapshot(snapshot)
  return snapshot
}

export async function setAlertStatus(id: number, status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED' | 'SUPPRESSED', user: StaffUser): Promise<WmsSnapshot> {
  const snapshot = getSnapshot()

  const alertIndex = snapshot.alerts.findIndex((a) => a.id === id)
  if (alertIndex === -1) throw new Error('Alert not found')

  const alert = snapshot.alerts[alertIndex]
  const product = findProduct(alert.productId, user)
  if (!product) throw new Error('Product not found or access denied')

  snapshot.alerts[alertIndex] = { ...alert, status }
  updateSnapshot(snapshot)
  return snapshot
}

export function getSnapshotForUser(user: StaffUser): WmsSnapshot {
  const snapshot = getSnapshot()

  if (user.warehouseId) {
    return {
      warehouses: snapshot.warehouses.filter((w) => w.id === user.warehouseId),
      bins: snapshot.bins.filter((b) => b.warehouseId === user.warehouseId),
      products: snapshot.products.filter((p) => p.warehouseId === user.warehouseId),
      movements: snapshot.movements.filter((m) => m.warehouseId === user.warehouseId),
      reservations: snapshot.reservations.filter((r) => r.warehouseId === user.warehouseId),
      alerts: snapshot.alerts.filter((a) => a.warehouseId === user.warehouseId),
    }
  }

  return snapshot
}