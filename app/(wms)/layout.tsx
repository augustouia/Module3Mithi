import { redirect } from 'next/navigation'
import { RecordMovementDialog } from '@/components/features/movements/record-movement-dialog'
import { SidebarNav } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'
import { WmsProvider } from '@/components/shared/wms-provider'
import { getCurrentStaff } from '@/lib/auth/auth'
import { loadSnapshot } from '@/lib/db/queries'

export default async function WmsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentStaff()
  if (!user) redirect('/login')

  return (
    <WmsProvider user={user} initialData={loadSnapshot(user)}>
      <div className="flex min-h-dvh">
        <aside className="sticky top-0 hidden h-dvh w-68 shrink-0 lg:block">
          <SidebarNav />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main className="flex flex-1 flex-col gap-8 px-4 py-8 md:px-8">{children}</main>
        </div>
      </div>
      <RecordMovementDialog />
    </WmsProvider>
  )
}
