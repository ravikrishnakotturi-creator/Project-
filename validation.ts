import { z } from 'zod'
import { PRESENTATION_PATHNAME_PREFIX } from '@/lib/presentation'

const collapseSpaces = (value: string) => value.replace(/\s+/g, ' ')

const personName = z
  .string()
  .trim()
  .min(2, 'Enter the full name')
  .max(80, 'Name is too long')
  .transform(collapseSpaces)

const sectionName = z
  .string()
  .trim()
  .min(1, 'Enter the section')
  .max(40, 'Section is too long')
  .transform(collapseSpaces)

const rollNumber = z
  .string()
  .trim()
  .min(1, 'Enter the roll number')
  .max(30, 'Roll number is too long')
  .regex(/^[A-Za-z0-9/-]+$/, 'Use letters, numbers, / or - only')
  .transform((value) => value.toUpperCase())

const mobileNumber = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s-]/g, ''))
  .pipe(z.string().regex(/^\+?\d{10,15}$/, 'Enter a valid mobile number'))

const memberSchema = z.object({
  fullName: personName,
  section: sectionName,
  rollNumber,
})

export function buildRegistrationSchema({
  teamSizeMin,
  teamSizeMax,
}: {
  teamSizeMin: number
  teamSizeMax: number
}) {
  return z
    .object({
      teamName: z
        .string()
        .trim()
        .min(2, 'Enter the team name')
        .max(80, 'Team name is too long')
        .transform(collapseSpaces),
      themeName: z
        .string()
        .trim()
        .min(2, 'Enter the theme or project name')
        .max(120, 'Theme name is too long')
        .transform(collapseSpaces),
      teamSize: z
        .number()
        .int()
        .min(teamSizeMin, `Team size must be at least ${teamSizeMin}`)
        .max(teamSizeMax, `Team size must be at most ${teamSizeMax}`),
      leader: z.object({
        fullName: personName,
        section: sectionName,
        mobile: mobileNumber,
      }),
      members: z.array(memberSchema),
      presentationPathname: z
        .string()
        .startsWith(PRESENTATION_PATHNAME_PREFIX, 'Upload the presentation file')
        .max(300),
      verified: z.literal(true, {
        message: 'Confirm that all details have been verified',
      }),
    })
    .superRefine((value, ctx) => {
      if (value.members.length !== value.teamSize - 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['members'],
          message: 'Member count must match the team size',
        })
      }
      const rollNumbers = [value.leader.section && null, ...value.members.map((m) => m.rollNumber)]
        .filter((roll): roll is string => typeof roll === 'string')
      if (new Set(rollNumbers).size !== rollNumbers.length) {
        ctx.addIssue({
          code: 'custom',
          path: ['members'],
          message: 'Each team member must have a unique roll number',
        })
      }
    })
}

export type RegistrationInput = z.input<ReturnType<typeof buildRegistrationSchema>>
export type RegistrationData = z.output<ReturnType<typeof buildRegistrationSchema>>

export const registrationEditSchema = z
  .object({
    teamName: z.string().trim().min(2).max(80).transform(collapseSpaces),
    themeName: z.string().trim().min(2).max(120).transform(collapseSpaces),
    leader: z.object({
      fullName: personName,
      section: sectionName,
      mobile: mobileNumber,
    }),
    members: z.array(memberSchema),
  })
  .superRefine((value, ctx) => {
    const rollNumbers = value.members.map((member) => member.rollNumber)
    if (new Set(rollNumbers).size !== rollNumbers.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['members'],
        message: 'Each team member must have a unique roll number',
      })
    }
  })

export type RegistrationEditData = z.output<typeof registrationEditSchema>

export const eventSettingsSchema = z
  .object({
    eventTitle: z.string().trim().min(3).max(120),
    organizingClub: z.string().trim().min(2).max(80),
    tagline: z.string().trim().min(3).max(200),
    eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the YYYY-MM-DD format'),
    registrationOpen: z.boolean(),
    teamSizeMin: z.number().int().min(1).max(20),
    teamSizeMax: z.number().int().min(1).max(20),
  })
  .refine((value) => value.teamSizeMin <= value.teamSizeMax, {
    message: 'Minimum team size cannot exceed the maximum',
    path: ['teamSizeMax'],
  })

export const announcementSchema = z.object({
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(3).max(600),
})

export const siteContentSchema = z.object({
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(3, 'Enter the question').max(200),
        answer: z.string().trim().min(3, 'Enter the answer').max(600),
      }),
    )
    .min(1, 'Add at least one question')
    .max(30, 'Use 30 questions or fewer'),
  contact: z.string().trim().min(3, 'Enter the contact text').max(2000),
})
