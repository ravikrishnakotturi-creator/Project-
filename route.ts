import { get } from '@vercel/blob'
import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { logActivity } from '@/lib/activity'
import { getAdminSession } from '@/lib/session'
import { db } from '@/lib/db'
import { presentations, registrations } from '@/lib/db/schema'

const UUID_PATTERN = /^[0-9a-f-]{36}$/i

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession()
  if (!session) return new NextResponse('Unauthorized', { status: 401 })

  const { id } = await params
  if (!UUID_PATTERN.test(id)) return new NextResponse('Not found', { status: 404 })

  const [presentation] = await db
    .select({
      blobPathname: presentations.blobPathname,
      contentType: presentations.contentType,
      originalFilename: presentations.originalFilename,
      registrationCode: registrations.registrationCode,
    })
    .from(presentations)
    .innerJoin(registrations, eq(registrations.id, presentations.registrationId))
    .where(eq(presentations.id, id))
    .limit(1)
  if (!presentation) return new NextResponse('Not found', { status: 404 })

  const file = await get(presentation.blobPathname, { access: 'private' })
  if (!file || file.statusCode !== 200) return new NextResponse('Not found', { status: 404 })

  await logActivity({
    adminId: session.user.id,
    adminEmail: session.user.email,
    action: 'presentation.download',
    entity: 'presentation',
    entityId: id,
    details: { registrationCode: presentation.registrationCode },
  })

  return new NextResponse(file.stream, {
    headers: {
      'Content-Type': presentation.contentType,
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(presentation.originalFilename)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
