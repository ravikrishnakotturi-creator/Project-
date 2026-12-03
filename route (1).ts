import { asc } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { registrations, teamMembers } from '@/lib/db/schema'
import { getAdminSession } from '@/lib/session'

const CSV_HEADERS = [
  'Registration Code',
  'Team Name',
  'Theme Name',
  'Team Size',
  'Participant Role',
  'Participant Name',
  'Section',
  'Roll Number',
  'Mobile Number',
  'Registered At',
]

function csvCell(value: string | number) {
  const text = String(value)
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}

export async function GET() {
  const session = await getAdminSession()
  if (!session) return new NextResponse('Unauthorized', { status: 401 })

  const [teams, members] = await Promise.all([
    db.select().from(registrations).orderBy(asc(registrations.createdAt)),
    db.select().from(teamMembers).orderBy(asc(teamMembers.position)),
  ])

  const rows: (string | number)[][] = []
  for (const team of teams) {
    const base = [team.registrationCode, team.teamName, team.themeName, team.teamSize]
    const registeredAt = team.createdAt.toISOString()
    rows.push([
      ...base,
      'Team Leader',
      team.leaderName,
      team.leaderSection,
      '',
      team.leaderMobile,
      registeredAt,
    ])
    for (const member of members.filter((m) => m.registrationId === team.id)) {
      rows.push([
        ...base,
        `Member ${member.position}`,
        member.fullName,
        member.section,
        member.rollNumber,
        '',
        registeredAt,
      ])
    }
  }

  const csv = [CSV_HEADERS, ...rows]
    .map((row) => row.map(csvCell).join(','))
    .join('\r\n')

  const date = new Date().toISOString().slice(0, 10)
  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="anveshan-registrations-${date}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
