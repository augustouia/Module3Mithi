import Link from 'next/link'
import { Home, Search, ArrowLeft } from 'lucide-react'
import { Topbar } from '@/components/wms/topbar'
import { SidebarNav } from '@/components/wms/sidebar'

export default function WmsNotFound() {
  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="sticky top-0 hidden h-dvh w-68 shrink-0 lg:block">
        <SidebarNav />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-8 md:px-8">
          <div className="w-full max-w-md text-center space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <Search className="h-8 w-8 text-muted-foreground" />
            </div>
            <div>
              <h1 className="text-5xl font-display font-bold text-foreground">404</h1>
              <h2 className="mt-2 text-xl font-heading font-semibold text-foreground">Page not found</h2>
              <p className="mt-2 text-muted-foreground">
                The page you're looking for doesn't exist or has been moved.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 text-primary-foreground font-medium transition-colors hover:bg-brand-deep"
              >
                <Home className="h-4 w-4" />
                Go to dashboard
              </Link>
              <button
                onClick={() => window.history.back()}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-6 py-3 text-foreground font-medium transition-colors hover:bg-muted"
              >
                <ArrowLeft className="h-4 w-4" />
                Go back
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}