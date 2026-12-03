import { db } from '@/lib/db'
import { eventSettings } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

const EVENT_SETTINGS_ROW_ID = 1

export type EventSettings = {
  eventTitle: string
  organizingClub: string
  tagline: string
  eventDate: Date
  registrationOpen: boolean
  teamSizeMin: number
  teamSizeMax: number
}

const FALLBACK_EVENT_SETTINGS: EventSettings = {
  eventTitle: 'ANVESHAN IDEA SPARK 2026',
  organizingClub: 'TECHNOVERSE CLUB',
  tagline: 'Think Beyond. Innovate Fearlessly. Turn Ideas Into Impact.',
  eventDate: new Date('2026-12-12T00:00:00+05:30'),
  registrationOpen: true,
  teamSizeMin: 3,
  teamSizeMax: 4,
}

export async function getEventSettings(): Promise<EventSettings> {
  const [row] = await db
    .select()
    .from(eventSettings)
    .where(eq(eventSettings.id, EVENT_SETTINGS_ROW_ID))
    .limit(1)
  if (!row) return FALLBACK_EVENT_SETTINGS
  return {
    eventTitle: row.eventTitle,
    organizingClub: row.organizingClub,
    tagline: row.tagline,
    eventDate: row.eventDate,
    registrationOpen: row.registrationOpen,
    teamSizeMin: row.teamSizeMin,
    teamSizeMax: row.teamSizeMax,
  }
}

export async function saveEventSettings(settings: EventSettings) {
  await db
    .insert(eventSettings)
    .values({ id: EVENT_SETTINGS_ROW_ID, ...settings, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: eventSettings.id,
      set: { ...settings, updatedAt: new Date() },
    })
}
