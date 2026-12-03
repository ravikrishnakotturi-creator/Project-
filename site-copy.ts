import { inArray } from 'drizzle-orm'
import { cache } from 'react'
import { db } from '@/lib/db'
import { siteContent } from '@/lib/db/schema'
import {
  SITE_COPY_DEFAULTS,
  SITE_COPY_KEYS,
  type SiteCopy,
  type SiteCopyKey,
} from '@/lib/site-copy-fields'

export const getSiteCopy = cache(async (): Promise<SiteCopy> => {
  const rows = await db
    .select({ key: siteContent.key, value: siteContent.value })
    .from(siteContent)
    .where(inArray(siteContent.key, [...SITE_COPY_KEYS]))

  const stored = new Map(rows.map((row) => [row.key, row.value]))
  return Object.fromEntries(
    SITE_COPY_KEYS.map((key: SiteCopyKey) => [key, stored.get(key) ?? SITE_COPY_DEFAULTS[key]]),
  ) as SiteCopy
})
