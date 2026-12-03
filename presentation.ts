export const PRESENTATION_MAX_BYTES = 25 * 1024 * 1024

const ALLOWED_PRESENTATION_FORMATS = [
  {
    extension: 'pdf',
    contentType: 'application/pdf',
  },
  {
    extension: 'ppt',
    contentType: 'application/vnd.ms-powerpoint',
  },
  {
    extension: 'pptx',
    contentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  },
] as const

export const ALLOWED_PRESENTATION_CONTENT_TYPES = ALLOWED_PRESENTATION_FORMATS.map(
  (format) => format.contentType,
)

export const PRESENTATION_ACCEPT = ALLOWED_PRESENTATION_FORMATS.map(
  (format) => `.${format.extension}`,
).join(',')

export const PRESENTATION_PATHNAME_PREFIX = 'presentations/'

function extensionOf(fileName: string) {
  return fileName.split('.').pop()?.toLowerCase() ?? ''
}

export function presentationPathnameFor(fileName: string) {
  const safeName = fileName.replace(/[^A-Za-z0-9._-]/g, '-').slice(-120)
  return `${PRESENTATION_PATHNAME_PREFIX}${crypto.randomUUID()}-${safeName}`
}

export function isAllowedPresentationPathname(pathname: string) {
  if (!pathname.startsWith(PRESENTATION_PATHNAME_PREFIX)) return false
  const extension = extensionOf(pathname)
  return ALLOWED_PRESENTATION_FORMATS.some((format) => format.extension === extension)
}

export function isAllowedPresentation(pathname: string, contentType: string, sizeBytes: number) {
  if (!isAllowedPresentationPathname(pathname)) return false
  if (sizeBytes <= 0 || sizeBytes > PRESENTATION_MAX_BYTES) return false
  const format = ALLOWED_PRESENTATION_FORMATS.find(
    (candidate) => candidate.extension === extensionOf(pathname),
  )
  return format?.contentType === contentType
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
