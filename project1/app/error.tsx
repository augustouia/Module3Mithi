'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { RefreshCw, Home, AlertTriangle } from 'lucide-react'

interface ErrorPageProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error('[Global Error]', error.message, error.digest)
  }, [error])

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle className="h-8 w-8 text-destructive" />
          </div>
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Something went wrong</h1>
            <p className="mt-2 text-muted-foreground">
              We encountered an unexpected error. Our team has been notified.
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
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-6 py-3 text-foreground font-medium transition-colors hover:bg-muted"
            >
              <Home className="h-4 w-4" />
              Go to login
            </Link>
          </div>
        </div>
      </body>
    </html>
  )
}