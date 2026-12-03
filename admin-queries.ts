import { and, count, desc, eq, ilike, isNull, or, sql, sum } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  activityLogs,
  announcements,
  presentations,
  registrations,
  teamMembers,
} from '@/lib/db/schema'

export type RegistrationFilters = {
  q?: string
  section?: string
  teamSize?: number
}

export async function listRegistrations(filters: RegistrationFilters, limit = 500) {
  const conditions = []

  const term = filters.q?.trim().replace(/[%_\\]/g, '')
  if (term) {
    const pattern = `%${term}%`
    conditions.push(
      or(
        ilike(registrations.teamName, pattern),
        ilike(registrations.leaderName, pattern),
        ilike(registrations.registrationCode, pattern),
        sql`exists (select 1 from team_members tm where tm.registration_id = ${registrations.id} and tm.roll_number ilike ${pattern})`,
        sql`exists (select 1 from team_members tm where tm.registration_id = ${registrations.id} and tm.full_name ilike ${pattern})`,
      ),
    )
  }

  if (filters.section) {
    conditions.push(
      or(
        eq(registrations.leaderSection, filters.section),
        sql`exists (select 1 from team_members tm where tm.registration_id = ${registrations.id} and tm.section = ${filters.section})`,
      ),
    )
  }

  if (filters.teamSize) {
    conditions.push(eq(registrations.teamSize, filters.teamSize))
  }

  return db
    .select({
      id: registrations.id,
      registrationCode: registrations.registrationCode,
      teamName: registrations.teamName,
      themeName: registrations.themeName,
      teamSize: registrations.teamSize,
      leaderName: registrations.leaderName,
      leaderSection: registrations.leaderSection,
      createdAt: registrations.createdAt,
      presentationId: presentations.id,
    })
    .from(registrations)
    .leftJoin(presentations, eq(presentations.registrationId, registrations.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(registrations.createdAt))
    .limit(limit)
}

export async function listSections() {
  const result = await db.execute<{ section: string }>(sql`
    select distinct section from (
      select leader_section as section from registrations
      union
      select section from team_members
    ) sections
    order by section
  `)
  return result.rows.map((row) => row.section)
}

export async function getRegistrationDetail(id: string) {
  const [registration] = await db
    .select()
    .from(registrations)
    .where(eq(registrations.id, id))
    .limit(1)
  if (!registration) return null

  const [members, [presentation]] = await Promise.all([
    db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.registrationId, id))
      .orderBy(teamMembers.position),
    db.select().from(presentations).where(eq(presentations.registrationId, id)).limit(1),
  ])

  return { registration, members, presentation: presentation ?? null }
}

export async function listPresentationRows() {
  return db
    .select({
      registrationId: registrations.id,
      registrationCode: registrations.registrationCode,
      teamName: registrations.teamName,
      leaderName: registrations.leaderName,
      presentationId: presentations.id,
      originalFilename: presentations.originalFilename,
      sizeBytes: presentations.sizeBytes,
      uploadedAt: presentations.uploadedAt,
    })
    .from(registrations)
    .leftJoin(presentations, eq(presentations.registrationId, registrations.id))
    .orderBy(desc(registrations.createdAt))
}

export async function getDashboardStats() {
  const [totals] = await db
    .select({
      teams: count(),
      participants: sum(registrations.teamSize),
    })
    .from(registrations)

  const [submitted] = await db.select({ value: count() }).from(presentations)

  const [pending] = await db
    .select({ value: count() })
    .from(registrations)
    .leftJoin(presentations, eq(presentations.registrationId, registrations.id))
    .where(isNull(presentations.id))

  const dailyRegistrations = await db.execute<{ day: string; total: number }>(sql`
    select to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as day,
           count(*)::int as total
    from registrations
    where created_at > now() - interval '14 days'
    group by 1
    order by 1
  `)

  return {
    teams: Number(totals?.teams ?? 0),
    participants: Number(totals?.participants ?? 0),
    presentationsSubmitted: Number(submitted?.value ?? 0),
    presentationsPending: Number(pending?.value ?? 0),
    dailyRegistrations: dailyRegistrations.rows,
  }
}

export async function listActivityLogs(limit = 200) {
  return db
    .select()
    .from(activityLogs)
    .orderBy(desc(activityLogs.createdAt))
    .limit(limit)
}

export async function listAnnouncements() {
  return db
    .select()
    .from(announcements)
    .orderBy(announcements.position, announcements.createdAt)
}

export async function listActiveAnnouncements() {
  return db
    .select({ id: announcements.id, title: announcements.title, body: announcements.body })
    .from(announcements)
    .where(eq(announcements.isActive, true))
    .orderBy(announcements.position, announcements.createdAt)
}
