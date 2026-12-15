'use client'

import { useEffect } from 'react'
import { RefreshCw, AlertTriangle, Home } from 'lucide-react'
import { Topbar } from '@/components/wms/topbar'
import { SidebarNav } from '@/components/wms/sidebar'

interface WmsErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function WmsError({ error, reset }: WmsErrorProps) {
  useEffect(() => {
    console.error('[WMS Error]', error.message, error.digest)
  }, [error])

  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="sticky top-0 hidden h-dvh w-68 shrink-0 lg:block">
        <SidebarNav />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-8 md:px-8">
          <div className="w-full max-w-md text-center space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
            <div>
              <h1 className="text-3xl font-display font-bold text-foreground">Something went wrong</h1>
              <p className="mt-2 text-muted-foreground">
                We encountered an error loading this page. Please try again.
              </p>
              {error.digest && (
                <p className="mt-2 text-xs font-mono text-muted-foreground">
                  Reference: {error.digest}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                onClick={reset}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 text-primary-foreground font-medium transition-colors hover:bg-brand-deep"
              >
                <RefreshCw className="h-4 w-4" />
                Try again
              </button>
              <a
                href="/login"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-6 py-3 text-foreground font-medium transition-colors hover:bg-muted"
              >
                <Home className="h-4 w-4" />
                Go to login
              </a>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}