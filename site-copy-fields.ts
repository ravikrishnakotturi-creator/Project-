import { z } from 'zod'

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/

export const SITE_COPY_FIELDS = [
  { group: 'Header', key: 'header.brand', label: 'Club name in header', type: 'text', maxLength: 60, defaultValue: 'TECHNOVERSE CLUB' },
  { group: 'Header', key: 'header.navHome', label: 'Menu link: Home', type: 'text', maxLength: 30, defaultValue: 'Home' },
  { group: 'Header', key: 'header.navEvent', label: 'Menu link: Event', type: 'text', maxLength: 30, defaultValue: 'Event' },
  { group: 'Header', key: 'header.navAbout', label: 'Menu link: About', type: 'text', maxLength: 30, defaultValue: 'About' },
  { group: 'Header', key: 'header.navFaq', label: 'Menu link: FAQ', type: 'text', maxLength: 30, defaultValue: 'FAQ' },
  { group: 'Header', key: 'header.navSitemap', label: 'Menu link: Sitemap', type: 'text', maxLength: 30, defaultValue: 'Sitemap' },
  { group: 'Header', key: 'header.registerLabel', label: 'Register button', type: 'text', maxLength: 40, defaultValue: 'Register team' },
  { group: 'Countdown', key: 'countdown.days', label: 'Unit: Days', type: 'text', maxLength: 20, defaultValue: 'Days' },
  { group: 'Countdown', key: 'countdown.hours', label: 'Unit: Hours', type: 'text', maxLength: 20, defaultValue: 'Hours' },
  { group: 'Countdown', key: 'countdown.minutes', label: 'Unit: Minutes', type: 'text', maxLength: 20, defaultValue: 'Minutes' },
  { group: 'Countdown', key: 'countdown.seconds', label: 'Unit: Seconds', type: 'text', maxLength: 20, defaultValue: 'Seconds' },
  { group: 'Countdown', key: 'countdown.calibrating', label: 'Loading message', type: 'text', maxLength: 60, defaultValue: 'Calibrating clock' },
  { group: 'Countdown', key: 'countdown.eventDay', label: 'Message on event day', type: 'text', maxLength: 60, defaultValue: 'Event day is here' },
  { group: 'Home hero', key: 'hero.kicker', label: 'Text after the club name', type: 'text', maxLength: 80, defaultValue: 'presents // live' },
  { group: 'Home hero', key: 'hero.registerCta', label: 'Register button', type: 'text', maxLength: 60, defaultValue: 'Register your team' },
  { group: 'Home hero', key: 'hero.detailsCta', label: 'Details button', type: 'text', maxLength: 40, defaultValue: 'Event details' },
  { group: 'Home hero', key: 'hero.closedLabel', label: 'Message when registration is closed', type: 'text', maxLength: 80, defaultValue: 'Registration is closed' },
  { group: 'Home hero', key: 'hero.countdownTitle', label: 'Countdown heading', type: 'text', maxLength: 60, defaultValue: 'T-minus to chaos' },
  { group: 'Marquee', key: 'marquee.phrases', label: 'Marquee phrases (one per line)', type: 'textarea', maxLength: 1000, defaultValue: 'Build the impossible\nIdeas that bite\nNo boring decks\nShip it loud\nProve it or pitch it\nThe future does not wait' },
  { group: 'Event details', key: 'details.heading', label: 'Section heading', type: 'text', maxLength: 60, defaultValue: 'Event details' },
  { group: 'Announcements', key: 'announcements.heading', label: 'Section heading', type: 'text', maxLength: 60, defaultValue: 'Announcements' },
  { group: 'About page', key: 'about.heading', label: 'Heading before the event title', type: 'text', maxLength: 60, defaultValue: 'About' },
  { group: 'About page', key: 'about.registerCta', label: 'Register button', type: 'text', maxLength: 60, defaultValue: 'Register your team' },
  { group: 'Event page', key: 'eventPage.presentationRule', label: 'Presentation rule', type: 'text', maxLength: 200, defaultValue: 'One PPT, PPTX, or PDF file up to 25 MB per team' },
  { group: 'Event page', key: 'eventPage.closedLabel', label: 'Message when registration is closed', type: 'text', maxLength: 120, defaultValue: 'Registration is currently closed.' },
  { group: 'FAQ page', key: 'faq.heading', label: 'Page heading', type: 'text', maxLength: 60, defaultValue: 'FAQs' },
  { group: 'FAQ page', key: 'faq.helpLabel', label: 'Small label above heading', type: 'text', maxLength: 40, defaultValue: 'Help' },
  { group: 'FAQ page', key: 'faq.stillNeedHelp', label: 'Help line text', type: 'text', maxLength: 80, defaultValue: 'Still need help?' },
  { group: 'FAQ page', key: 'faq.contactLinkLabel', label: 'Contact link text', type: 'text', maxLength: 60, defaultValue: 'Contact the club' },
  { group: 'Contact page', key: 'contact.heading', label: 'Page heading', type: 'text', maxLength: 60, defaultValue: 'Contact' },
  { group: 'Footer', key: 'footer.tagline', label: 'Footer heading', type: 'text', maxLength: 80, defaultValue: 'Technoverse Club // Anveshan 2026' },
  { group: 'Footer', key: 'footer.copyright', label: 'Copyright text after the year', type: 'text', maxLength: 160, defaultValue: 'TECHNOVERSE CLUB. ANVESHAN IDEA SPARK.' },
  { group: 'Footer', key: 'footer.adminLabel', label: 'Admin access link (bottom right)', type: 'text', maxLength: 40, defaultValue: 'Admin access' },
  { group: 'Loader', key: 'loader.label', label: 'Loading screen text', type: 'text', maxLength: 40, defaultValue: 'Loading' },
  { group: 'Admin header', key: 'admin.brand', label: 'Admin header name', type: 'text', maxLength: 80, defaultValue: 'TECHNOVERSE CLUB ADMIN' },
  { group: 'Admin header', key: 'admin.signOut', label: 'Sign out button', type: 'text', maxLength: 40, defaultValue: 'Sign out' },
  { group: 'Admin navigation', key: 'admin.navOverview', label: 'Menu link: Overview', type: 'text', maxLength: 40, defaultValue: 'Overview' },
  { group: 'Admin navigation', key: 'admin.navRegistrations', label: 'Menu link: Registrations', type: 'text', maxLength: 40, defaultValue: 'Registrations' },
  { group: 'Admin navigation', key: 'admin.navPresentations', label: 'Menu link: Presentations', type: 'text', maxLength: 40, defaultValue: 'Presentations' },
  { group: 'Admin navigation', key: 'admin.navContent', label: 'Menu link: Content', type: 'text', maxLength: 40, defaultValue: 'Content' },
  { group: 'Admin navigation', key: 'admin.navActivity', label: 'Menu link: Activity', type: 'text', maxLength: 40, defaultValue: 'Activity' },
  { group: 'Admin overview', key: 'admin.overviewTitle', label: 'Page heading', type: 'text', maxLength: 60, defaultValue: 'Overview' },
  { group: 'Admin overview', key: 'admin.overviewDescription', label: 'Page description', type: 'text', maxLength: 200, defaultValue: 'Registration and presentation status for ANVESHAN IDEA SPARK 2026.' },
  { group: 'Admin overview', key: 'admin.statTeams', label: 'Stat: Teams registered', type: 'text', maxLength: 60, defaultValue: 'Teams registered' },
  { group: 'Admin overview', key: 'admin.statParticipants', label: 'Stat: Participants', type: 'text', maxLength: 60, defaultValue: 'Participants' },
  { group: 'Admin overview', key: 'admin.statPresentationsReceived', label: 'Stat: Presentations received', type: 'text', maxLength: 60, defaultValue: 'Presentations received' },
  { group: 'Admin overview', key: 'admin.statPresentationsPending', label: 'Stat: Teams missing a presentation', type: 'text', maxLength: 60, defaultValue: 'Teams missing a presentation' },
  { group: 'Admin overview', key: 'admin.dailyHeading', label: 'Daily chart heading', type: 'text', maxLength: 80, defaultValue: 'Registrations, last 14 days' },
  { group: 'Admin overview', key: 'admin.dailyEmpty', label: 'Daily chart empty message', type: 'text', maxLength: 120, defaultValue: 'No registrations in the last 14 days.' },
  { group: 'Admin overview', key: 'admin.recentHeading', label: 'Recent registrations heading', type: 'text', maxLength: 60, defaultValue: 'Recent registrations' },
  { group: 'Admin overview', key: 'admin.viewAllRegistrations', label: 'View all registrations link', type: 'text', maxLength: 60, defaultValue: 'View all registrations' },
  { group: 'Theme colors', key: 'theme.background', label: 'Page background', type: 'color', maxLength: 7, defaultValue: '#050505' },
  { group: 'Theme colors', key: 'theme.card', label: 'Card background', type: 'color', maxLength: 7, defaultValue: '#111113' },
  { group: 'Theme colors', key: 'theme.foreground', label: 'Text and rules', type: 'color', maxLength: 7, defaultValue: '#f4f4f0' },
  { group: 'Theme colors', key: 'theme.primary', label: 'Highlight color', type: 'color', maxLength: 7, defaultValue: '#ff3b3b' },
  { group: 'Theme colors', key: 'theme.accent', label: 'Accent color', type: 'color', maxLength: 7, defaultValue: '#ffc23d' },
] as const

export type SiteCopyField = (typeof SITE_COPY_FIELDS)[number]
export type SiteCopyKey = SiteCopyField['key']
export type SiteCopy = Record<SiteCopyKey, string>

export const SITE_COPY_KEYS: readonly SiteCopyKey[] = SITE_COPY_FIELDS.map((field) => field.key)

export const SITE_COPY_DEFAULTS = Object.fromEntries(
  SITE_COPY_FIELDS.map((field) => [field.key, field.defaultValue]),
) as SiteCopy

export const siteCopySchema = z.object(
  Object.fromEntries(
    SITE_COPY_FIELDS.map((field) => [
      field.key,
      field.type === 'color'
        ? z.string().regex(HEX_COLOR_PATTERN, `${field.label} must be a hex color such as #6b82ff.`)
        : z
            .string()
            .trim()
            .min(1, `${field.label} is required.`)
            .max(field.maxLength, `${field.label} must be ${field.maxLength} characters or fewer.`),
    ]),
  ) as Record<SiteCopyKey, z.ZodString>,
)

export function splitLines(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}
