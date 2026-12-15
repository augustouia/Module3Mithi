import type { Metadata } from 'next'
import { Suspense } from 'react'
import { InventoryBrowser } from '@/components/features/inventory/inventory-browser'

export const metadata: Metadata = { title: 'Inventory — Mithi WMS' }

export default function InventoryPage() {
  return (
    <Suspense>
      <InventoryBrowser />
    </Suspense>
  )
}
