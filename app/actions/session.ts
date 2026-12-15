'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { authenticate, createSession } from '@/lib/auth/auth'
import { SESSION_COOKIE } from '@/lib/wms/permissions'

export async function signIn(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!email || !password) {
    return { error: 'Email and password are required' }
  }

  const staff = authenticate(email, password)
  if (!staff) {
    return { error: 'Incorrect email or password' }
  }

  const { token } = createSession(staff.id)
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 12,
    path: '/',
  })

  redirect('/')
}

export async function signOut() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (token) {
    const { deleteSession } = await import('@/lib/auth/auth')
    deleteSession(token)
  }
  cookieStore.delete(SESSION_COOKIE)
  redirect('/login')
}