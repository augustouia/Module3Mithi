import { NextResponse, type NextRequest } from 'next/server'
import { staffForToken } from '@/lib/auth/auth'
import { SESSION_COOKIE, canAccessRoute } from '@/lib/wms/permissions'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get(SESSION_COOKIE)?.value
  const staff = staffForToken(token)

  // Allow public access to login
  if (pathname === '/login') {
    return staff ? NextResponse.redirect(new URL('/', request.url)) : NextResponse.next()
  }

  // Allow access to m3-inventory-scheduling (has its own auth)
  if (pathname.startsWith('/m3-inventory-scheduling')) {
    return NextResponse.next()
  }

  // Allow access to API routes
  if (pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  // Protect all other routes
  if (!staff) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Check role-based route access
  if (!canAccessRoute(staff.role, pathname)) {
    return NextResponse.redirect(new URL('/?denied=1', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|images|products|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)',
  ],
}