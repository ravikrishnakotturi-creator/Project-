import { db } from '@/lib/db'
import { activityLogs } from '@/lib/db/schema'

export type ActivityEntry = {
  adminId: string
  adminEmail: string
  action: string
  entity: string
  entityId?: string
  details?: Record<string, unknown>
}

export async function logActivity(entry: ActivityEntry) {
  await db.insert(activityLogs).values({
    adminId: entry.adminId,
    adminEmail: entry.adminEmail,
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId ?? null,
    details: entry.details ?? {},
  })
}
