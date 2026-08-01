import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const aid = await prisma.visualAid.findUnique({ where: { id: Number(id) } })
  if (!aid) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(aid)
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'visual_aids:write')
  if (denied) return denied

  try {
    const { id } = await params
    const json = await request.json()
    const data: any = {}
    if (json.title !== undefined) data.title = json.title
    if (json.slug !== undefined) data.slug = json.slug
    if (json.description !== undefined) data.description = json.description
    if (json.image !== undefined) data.image = json.image
    if (json.pdfUrl !== undefined) data.pdfUrl = json.pdfUrl
    if (json.flipbookUrl !== undefined) data.flipbookUrl = json.flipbookUrl
    if (json.sortOrder !== undefined) data.sortOrder = Number(json.sortOrder) || 0
    if (json.isActive !== undefined) data.isActive = json.isActive
    if (json.metaTitle !== undefined) data.metaTitle = json.metaTitle
    if (json.metaDesc !== undefined) data.metaDesc = json.metaDesc
    if (json.tags !== undefined) data.tags = json.tags
    const aid = await prisma.visualAid.update({ where: { id: Number(id) }, data })
    await logAudit(session.userId, 'visualaid.update', 'visualaid', id, `Updated: ${aid.title}`, getClientIp(request))
    return NextResponse.json(aid)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'visual_aids:delete')
  if (denied) return denied

  const { id } = await params
  const aid = await prisma.visualAid.findUnique({ where: { id: Number(id) } })
  if (!aid) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  await prisma.visualAid.delete({ where: { id: Number(id) } })
  await logAudit(session.userId, 'visualaid.delete', 'visualaid', id, `Deleted: ${aid.title}`, getClientIp(request))
  return NextResponse.json({ success: true })
}
