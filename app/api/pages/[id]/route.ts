import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'pages:read')
  if (denied) return denied

  const { id } = await params
  const page = await prisma.page.findUnique({ where: { id: Number(id) } })
  if (!page) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(page)
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'pages:write')
    if (denied) return denied

    const { id } = await params
    const json = await request.json()
    const data: any = {}
    if (json.title !== undefined) data.title = json.title
    if (json.content !== undefined) data.content = json.content
    if (json.tags !== undefined) data.tags = json.tags
    if (json.metaTitle !== undefined) data.metaTitle = json.metaTitle
    if (json.metaDesc !== undefined) data.metaDesc = json.metaDesc
    if (json.isActive !== undefined) data.isActive = json.isActive
    if (json.slug) data.slug = json.slug
    const page = await prisma.page.update({ where: { id: Number(id) }, data })

    await logAudit(session.userId, 'page.update', 'page', String(id), 'Updated page', getClientIp(request))

    return NextResponse.json(page)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'pages:delete')
  if (denied) return denied

  const { id } = await params
  await prisma.page.delete({ where: { id: Number(id) } })

  await logAudit(session.userId, 'page.delete', 'page', String(id), 'Deleted page', getClientIp(request))

  return NextResponse.json({ success: true })
}
