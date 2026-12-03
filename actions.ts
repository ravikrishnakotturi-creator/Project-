'use server'

import { del } from '@vercel/blob'
import { count, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { logActivity } from '@/lib/activity'
import { db } from '@/lib/db'
import { announcements, registrations, siteContent, teamMembers } from '@/lib/db/schema'
import { getRegistrationDetail } from '@/lib/admin-queries'
import { getEventSettings, saveEventSettings } from '@/lib/event'
import { SITE_CONTENT_KEYS } from '@/lib/site-content'
import { SITE_COPY_KEYS, siteCopySchema } from '@/lib/site-copy-fields'
import { assertAdminAction, getAdminSession } from '@/lib/session'
import {
  announcementSchema,
  eventSettingsSchema,
  registrationEditSchema,
  siteContentSchema,
} from '@/lib/validation'

export type AdminActionResult = { ok: true } | { ok: false; error: string }

const UUID_PATTERN = /^[0-9a-f-]{36}$/i
const IST_OFFSET = '+05:30'

function fail(error: string): AdminActionResult {
  return { ok: false, error }
}

function firstIssue(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? 'Check the highlighted details.'
}

export async function completeAdminLoginAction(): Promise<AdminActionResult> {
  const session = await getAdminSession()
  if (!session) {
    await auth.api.signOut({ headers: await headers() }).catch(() => undefined)
    return fail('These credentials do not have admin access.')
  }
  await logActivity({
    adminId: session.user.id,
    adminEmail: session.user.email,
    action: 'admin.login',
    entity: 'session',
    entityId: session.session.id,
  })
  return { ok: true }
}

export async function signOutAdminAction() {
  await auth.api.signOut({ headers: await headers() }).catch(() => undefined)
  redirect('/admin/login')
}

export async function updateRegistrationAction(
  id: string,
  input: unknown,
): Promise<AdminActionResult> {
  const session = await assertAdminAction()
  if (!UUID_PATTERN.test(id)) return fail('Registration not found.')

  const parsed = registrationEditSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  const data = parsed.data

  const detail = await getRegistrationDetail(id)
  if (!detail) return fail('Registration not found.')
  if (data.members.length !== detail.members.length) {
    return fail('The number of team members cannot be changed here.')
  }

  const changed: string[] = []
  const { registration, members } = detail
  if (registration.teamName !== data.teamName) changed.push('teamName')
  if (registration.themeName !== data.themeName) changed.push('themeName')
  if (registration.leaderName !== data.leader.fullName) changed.push('leaderName')
  if (registration.leaderSection !== data.leader.section) changed.push('leaderSection')
  if (registration.leaderMobile !== data.leader.mobile) changed.push('leaderMobile')
  members.forEach((member, index) => {
    const next = data.members[index]
    if (
      member.fullName !== next.fullName ||
      member.section !== next.section ||
      member.rollNumber !== next.rollNumber
    ) {
      changed.push(`member${member.position}`)
    }
  })

  await db.transaction(async (tx) => {
    await tx
      .update(registrations)
      .set({
        teamName: data.teamName,
        themeName: data.themeName,
        leaderName: data.leader.fullName,
        leaderSection: data.leader.section,
        leaderMobile: data.leader.mobile,
        updatedAt: new Date(),
      })
      .where(eq(registrations.id, id))

    await tx.delete(teamMembers).where(eq(teamMembers.registrationId, id))
    await tx.insert(teamMembers).values(
      data.members.map((member, index) => ({
        registrationId: id,
        position: index + 1,
        fullName: member.fullName,
        section: member.section,
        rollNumber: member.rollNumber,
      })),
    )
  })

  await logActivity({
    adminId: session.user.id,
    adminEmail: session.user.email,
    action: 'registration.update',
    entity: 'registration',
    entityId: id,
    details: { registrationCode: registration.registrationCode, changed },
  })

  return { ok: true }
}

export async function deleteRegistrationAction(id: string): Promise<AdminActionResult> {
  const session = await assertAdminAction()
  if (!UUID_PATTERN.test(id)) return fail('Registration not found.')

  const detail = await getRegistrationDetail(id)
  if (!detail) return fail('Registration not found.')

  await db.delete(registrations).where(eq(registrations.id, id))

  if (detail.presentation) {
    await del(detail.presentation.blobPathname).catch(() => undefined)
  }

  await logActivity({
    adminId: session.user.id,
    adminEmail: session.user.email,
    action: 'registration.delete',
    entity: 'registration',
    entityId: id,
    details: {
      registrationCode: detail.registration.registrationCode,
      teamName: detail.registration.teamName,
      presentationRemoved: Boolean(detail.presentation),
    },
  })

  return { ok: true }
}

export async function saveEventSettingsAction(input: unknown): Promise<AdminActionResult> {
  const session = await assertAdminAction()
  const parsed = eventSettingsSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  const data = parsed.data

  const previous = await getEventSettings()
  const eventDate = new Date(`${data.eventDate}T00:00:00${IST_OFFSET}`)
  if (Number.isNaN(eventDate.getTime())) return fail('Enter a valid event date.')

  await saveEventSettings({
    eventTitle: data.eventTitle,
    organizingClub: data.organizingClub,
    tagline: data.tagline,
    eventDate,
    registrationOpen: data.registrationOpen,
    teamSizeMin: data.teamSizeMin,
    teamSizeMax: data.teamSizeMax,
  })

  const changed: string[] = (
    ['eventTitle', 'organizingClub', 'tagline', 'registrationOpen', 'teamSizeMin', 'teamSizeMax'] as const
  ).filter((key) => previous[key] !== data[key])
  if (previous.eventDate.getTime() !== eventDate.getTime()) changed.push('eventDate')

  await logActivity({
    adminId: session.user.id,
    adminEmail: session.user.email,
    action: 'settings.update',
    entity: 'event_settings',
    details: { changed },
  })

  return { ok: true }
}

export async function saveSiteContentAction(input: unknown): Promise<AdminActionResult> {
  const session = await assertAdminAction()
  const parsed = siteContentSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  const { faqs, contact } = parsed.data
  const updatedAt = new Date()
  const entries = [
    { key: SITE_CONTENT_KEYS.faq, value: JSON.stringify(faqs) },
    { key: SITE_CONTENT_KEYS.contact, value: contact },
  ]

  await db.transaction(async (tx) => {
    for (const entry of entries) {
      await tx
        .insert(siteContent)
        .values({ ...entry, updatedAt })
        .onConflictDoUpdate({
          target: siteContent.key,
          set: { value: entry.value, updatedAt },
        })
    }
  })

  await logActivity({
    adminId: session.user.id,
    adminEmail: session.user.email,
    action: 'content.update',
    entity: 'site_content',
    details: { sections: ['faq', 'contact'], faqCount: faqs.length },
  })

  return { ok: true }
}

export async function saveSiteCopyAction(input: unknown): Promise<AdminActionResult> {
  const session = await assertAdminAction()
  const parsed = siteCopySchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))

  const updatedAt = new Date()
  await db.transaction(async (tx) => {
    for (const key of SITE_COPY_KEYS) {
      const value = parsed.data[key]
      await tx
        .insert(siteContent)
        .values({ key, value, updatedAt })
        .onConflictDoUpdate({
          target: siteContent.key,
          set: { value, updatedAt },
        })
    }
  })

  await logActivity({
    adminId: session.user.id,
    adminEmail: session.user.email,
    action: 'content.update',
    entity: 'site_copy',
    details: { fieldCount: SITE_COPY_KEYS.length },
  })

  return { ok: true }
}

export async function addAnnouncementAction(input: unknown): Promise<AdminActionResult> {
  const session = await assertAdminAction()
  const parsed = announcementSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))

  const [{ value: existing }] = await db.select({ value: count() }).from(announcements)
  const [created] = await db
    .insert(announcements)
    .values({ ...parsed.data, isActive: true, position: existing + 1 })
    .returning({ id: announcements.id })

  await logActivity({
    adminId: session.user.id,
    adminEmail: session.user.email,
    action: 'announcement.create',
    entity: 'announcement',
    entityId: String(created.id),
    details: { title: parsed.data.title },
  })

  return { ok: true }
}

export async function setAnnouncementActiveAction(
  id: number,
  isActive: boolean,
): Promise<AdminActionResult> {
  const session = await assertAdminAction()
  if (!Number.isInteger(id)) return fail('Announcement not found.')

  await db.update(announcements).set({ isActive }).where(eq(announcements.id, id))

  await logActivity({
    adminId: session.user.id,
    adminEmail: session.user.email,
    action: isActive ? 'announcement.show' : 'announcement.hide',
    entity: 'announcement',
    entityId: String(id),
  })

  return { ok: true }
}

export async function deleteAnnouncementAction(id: number): Promise<AdminActionResult> {
  const session = await assertAdminAction()
  if (!Number.isInteger(id)) return fail('Announcement not found.')

  await db.delete(announcements).where(eq(announcements.id, id))

  await logActivity({
    adminId: session.user.id,
    adminEmail: session.user.email,
    action: 'announcement.delete',
    entity: 'announcement',
    entityId: String(id),
  })

  return { ok: true }
}
