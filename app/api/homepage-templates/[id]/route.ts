import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'
import { readFile } from 'fs/promises'
import path from 'path'

export const dynamic = 'force-dynamic'

const WRAPPER_PATH = path.resolve(process.cwd(), 'homepage-wrapper.html')
const START_MARKER = '<!-- HOMEPAGE_CONTENT_START -->'
const END_MARKER = '<!-- HOMEPAGE_CONTENT_END -->'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const url = new URL(request.url)
  const isPreview = url.searchParams.get('preview') === '1'

  const { id } = await params
  const template = await prisma.homePageTemplate.findUnique({ where: { id: Number(id) } })
  if (!template) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (isPreview) {
    const isFullPage = template.htmlContent.trimStart().toLowerCase().startsWith('<!doctype') ||
                       template.htmlContent.trimStart().toLowerCase().startsWith('<html')
    if (isFullPage) {
      return new NextResponse(template.htmlContent, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
    }
    try {
      const wrapper = await readFile(WRAPPER_PATH, 'utf-8')
      const sIdx = wrapper.indexOf(START_MARKER)
      const eIdx = wrapper.indexOf(END_MARKER)
      if (sIdx !== -1 && eIdx !== -1) {
        const html = wrapper.substring(0, sIdx + START_MARKER.length) + '\n' + template.htmlContent + '\n' + wrapper.substring(eIdx)
        return new NextResponse(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
      }
    } catch {}
    return new NextResponse(template.htmlContent, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
  }

  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'settings:read')
  if (denied) return denied

  return NextResponse.json(template)
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'settings:write')
    if (denied) return denied

    const { id } = await params
    const json = await request.json()

    const data: Record<string, any> = {}
    if (json.name !== undefined) data.name = json.name
    if (json.description !== undefined) data.description = json.description
    if (json.htmlContent !== undefined) data.htmlContent = json.htmlContent

    const template = await prisma.homePageTemplate.update({
      where: { id: Number(id) },
      data,
    })

    await logAudit(session.userId, 'homepage_template.update', 'homepage_template', String(id), `Updated template: ${template.name}`, getClientIp(request))

    return NextResponse.json(template)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'settings:write')
  if (denied) return denied

  const { id } = await params
  const template = await prisma.homePageTemplate.findUnique({ where: { id: Number(id) } })
  if (!template) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (template.isActive) return NextResponse.json({ error: 'Cannot delete the active template' }, { status: 400 })

  await prisma.homePageTemplate.delete({ where: { id: Number(id) } })

  await logAudit(session.userId, 'homepage_template.delete', 'homepage_template', String(id), `Deleted template: ${template.name}`, getClientIp(request))

  return NextResponse.json({ success: true })
}
