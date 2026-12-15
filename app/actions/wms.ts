'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { staffForToken } from '@/lib/auth/auth'
import { SESSION_COOKIE } from '@/lib/wms/permissions'
import { recordMovement, settleReservation, setAlertStatus } from '@/lib/db/queries'
import type { RecordMovementInput } from '@/components/shared/wms-provider'

async function getStaff() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  return staffForToken(token)
}

export async function recordMovementAction(input: RecordMovementInput) {
  const staff = await getStaff()
  if (!staff) return { error: 'Unauthorized' }
  if (!staff.can('movement:record')) return { error: 'Forbidden' }

  try {
    const result = await recordMovement(input, staff)
    revalidatePath('/')
    revalidatePath('/movements')
    revalidatePath('/inventory')
    return { snapshot: result }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Failed to record movement' }
  }
}

export async function settleReservationAction(id: number, outcome: 'COMMITTED' | 'RELEASED') {
  const staff = await getStaff()
  if (!staff) return { error: 'Unauthorized' }
  if (!staff.can('reservation:manage')) return { error: 'Forbidden' }

  try {
    const result = await settleReservation(id, outcome, staff)
    revalidatePath('/')
    revalidatePath('/reservations')
    revalidatePath('/inventory')
    return { snapshot: result }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Failed to settle reservation' }
  }
}

export async function setAlertStatusAction(id: number, status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED' | 'SUPPRESSED') {
  const staff = await getStaff()
  if (!staff) return { error: 'Unauthorized' }
  if (!staff.can('alert:acknowledge')) return { error: 'Forbidden' }

  try {
    const result = await setAlertStatus(id, status, staff)
    revalidatePath('/')
    revalidatePath('/alerts')
    return { snapshot: result }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Failed to update alert status' }
  }
}