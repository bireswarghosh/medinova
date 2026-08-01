import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { readFile } from 'fs/promises'
import path from 'path'

export const dynamic = 'force-dynamic'

const WRAPPER_PATH = path.resolve(process.cwd(), 'homepage-wrapper.html')
const START_MARKER = '<!-- HOMEPAGE_CONTENT_START -->'
const END_MARKER = '<!-- HOMEPAGE_CONTENT_END -->'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const template = await prisma.homePageTemplate.findUnique({ where: { id: Number(id) } })
    if (!template) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const isFullPage = template.htmlContent.trimStart().toLowerCase().startsWith('<!doctype') ||
                       template.htmlContent.trimStart().toLowerCase().startsWith('<html')

    if (isFullPage) {
      return new NextResponse(template.htmlContent, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    }

    // Merge with wrapper
    let wrapper: string
    try {
      wrapper = await readFile(WRAPPER_PATH, 'utf-8')
    } catch {
      return new NextResponse(template.htmlContent, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    }

    const startIdx = wrapper.indexOf(START_MARKER)
    const endIdx = wrapper.indexOf(END_MARKER)
    if (startIdx === -1 || endIdx === -1) {
      return new NextResponse(template.htmlContent, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    }

    const before = wrapper.substring(0, startIdx + START_MARKER.length)
    const after = wrapper.substring(endIdx)
    const html = before + '\n' + template.htmlContent + '\n' + after

    return new NextResponse(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
