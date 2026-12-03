import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { NextResponse } from 'next/server'
import {
  ALLOWED_PRESENTATION_CONTENT_TYPES,
  isAllowedPresentationPathname,
  PRESENTATION_MAX_BYTES,
} from '@/lib/presentation'

export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!isAllowedPresentationPathname(pathname)) {
          throw new Error('Only PPT, PPTX, and PDF presentations are accepted.')
        }
        return {
          allowedContentTypes: [...ALLOWED_PRESENTATION_CONTENT_TYPES],
          maximumSizeInBytes: PRESENTATION_MAX_BYTES,
          addRandomSuffix: false,
        }
      },
    })
    return NextResponse.json(jsonResponse)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upload was rejected.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
