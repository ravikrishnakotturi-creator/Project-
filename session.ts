import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

export async function getAdminSession() {
  const session = await auth.api.getSession({ headers: await headers() })
  return session?.user.role === 'admin' ? session : null
}

export async function requireAdminSession() {
  const session = await getAdminSession()
  if (!session) redirect('/admin/login')
  return session
}

export async function assertAdminAction() {
  const session = await getAdminSession()
  if (!session) throw new Error('Unauthorized')
  return session
}
