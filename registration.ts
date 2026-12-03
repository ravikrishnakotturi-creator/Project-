'use server'

import { del, head } from '@vercel/blob'
import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { presentations, registrations, teamMembers } from '@/lib/db/schema'
import { getEventSettings } from '@/lib/event'
import { isAllowedPresentation } from '@/lib/presentation'
import { generateRegistrationCode } from '@/lib/registration-code'
import { buildRegistrationSchema, type RegistrationInput } from '@/lib/validation'

export type SubmitRegistrationResult =
  | { ok: true; registrationCode: string }
  | { ok: false; error: string }

const PRESENTATION_FILE_PATTERN = /^presentations\/[0-9a-f-]{36}-/

export async function submitRegistration(
  input: RegistrationInput,
): Promise<SubmitRegistrationResult> {
  const event = await getEventSettings()
  if (!event.registrationOpen) {
    return { ok: false, error: 'Registration is closed for this event.' }
  }

  const parsed = buildRegistrationSchema(event).safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Check the highlighted details.',
    }
  }
  const data = parsed.data

  const file = await head(data.presentationPathname).catch(() => null)
  if (
    !file ||
    !isAllowedPresentation(data.presentationPathname, file.contentType, file.size)
  ) {
    return {
      ok: false,
      error: 'The presentation must be a PPT, PPTX, or PDF file up to 25 MB.',
    }
  }

  const [duplicate] = await db
    .select({ id: registrations.id })
    .from(registrations)
    .where(
      and(
        sql`lower(${registrations.teamName}) = lower(${data.teamName})`,
        eq(registrations.leaderMobile, data.leader.mobile),
      ),
    )
    .limit(1)
  if (duplicate) {
    await del(data.presentationPathname).catch(() => undefined)
    return {
      ok: false,
      error: 'A team with this name and leader mobile number is already registered.',
    }
  }

  const registrationCode = generateRegistrationCode()
  const originalFilename = data.presentationPathname.replace(PRESENTATION_FILE_PATTERN, '')

  try {
    await db.transaction(async (tx) => {
      const [registration] = await tx
        .insert(registrations)
        .values({
          registrationCode,
          teamName: data.teamName,
          themeName: data.themeName,
          teamSize: data.teamSize,
          leaderName: data.leader.fullName,
          leaderSection: data.leader.section,
          leaderMobile: data.leader.mobile,
        })
        .returning({ id: registrations.id })

      await tx.insert(teamMembers).values(
        data.members.map((member, index) => ({
          registrationId: registration.id,
          position: index + 1,
          fullName: member.fullName,
          section: member.section,
          rollNumber: member.rollNumber,
        })),
      )

      await tx.insert(presentations).values({
        registrationId: registration.id,
        blobPathname: data.presentationPathname,
        originalFilename,
        contentType: file.contentType,
        sizeBytes: file.size,
      })
    })
  } catch {
    await del(data.presentationPathname).catch(() => undefined)
    return { ok: false, error: 'We could not save your registration. Please try again.' }
  }

  return { ok: true, registrationCode }
}
