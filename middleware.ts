import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE } from '@/lib/wms/permissions'

export const runtime = 'nodejs'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get(SESSION_COOKIE)?.value

  // Allow public access to login
  if (pathname === '/login') {
    return token ? NextResponse.redirect(new URL('/', request.url)) : NextResponse.next()
  }

  // Allow access to m3-inventory-scheduling (has its own auth)
  if (pathname.startsWith('/m3-inventory-scheduling')) {
    return NextResponse.next()
  }

  // Allow access to API routes
  if (pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  // Protect all other routes - just check cookie exists, actual validation in page
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|images|products|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)',
  ],
}