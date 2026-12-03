import { db } from '@/lib/db'
import { siteContent } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

export const SITE_CONTENT_KEYS = {
  faq: 'faq',
  contact: 'contact',
} as const

export type FaqItem = {
  question: string
  answer: string
}

export const DEFAULT_CONTACT_TEXT =
  'For help with registration or presentation uploads, contact TECHNOVERSE CLUB through the club’s official channels. Administrators update these details from the admin dashboard.'

export function buildDefaultFaqs(teamSizeMin: number, teamSizeMax: number): FaqItem[] {
  return [
    {
      question: 'How many members can a team have?',
      answer: `Teams have ${teamSizeMin} to ${teamSizeMax} members, including the team leader.`,
    },
    {
      question: 'How many presentations can a team submit?',
      answer: 'Each team submits one presentation during registration.',
    },
    {
      question: 'Which presentation formats are accepted?',
      answer: 'PPT, PPTX, and PDF files up to 25 MB.',
    },
    {
      question: 'Can I correct my registration after submitting?',
      answer: 'Contact TECHNOVERSE CLUB and an administrator can update your team details.',
    },
  ]
}

export async function getSiteContent(key: string): Promise<string | null> {
  const [row] = await db
    .select({ value: siteContent.value })
    .from(siteContent)
    .where(eq(siteContent.key, key))
    .limit(1)
  return row?.value ?? null
}

export async function getFaqs(defaults: FaqItem[]): Promise<FaqItem[]> {
  const raw = await getSiteContent(SITE_CONTENT_KEYS.faq)
  if (!raw) return defaults
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return defaults
    const items = parsed.filter(
      (item): item is FaqItem =>
        typeof item?.question === 'string' && typeof item?.answer === 'string',
    )
    return items.length > 0 ? items : defaults
  } catch {
    return defaults
  }
}

export async function getContactText(fallback: string): Promise<string> {
  return (await getSiteContent(SITE_CONTENT_KEYS.contact)) ?? fallback
}
