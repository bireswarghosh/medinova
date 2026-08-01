import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'categories:read')
  if (denied) return denied

  const { id } = await params
  const category = await prisma.category.findUnique({ where: { id: Number(id) } })
  if (!category) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(category)
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'categories:write')
    if (denied) return denied

    const { id } = await params
    const json = await request.json()
    const data: any = {}
    if (json.name !== undefined) data.name = json.name
    if (json.type !== undefined) data.type = json.type
    if (json.slug !== undefined) data.slug = json.slug
    if (json.pageSlug !== undefined) data.pageSlug = json.pageSlug
    if (json.parentId !== undefined) data.parentId = json.parentId || null
    const category = await prisma.category.update({ where: { id: Number(id) }, data })

    await logAudit(session.userId, 'category.update', 'categories', String(id), 'Updated category', getClientIp(request))

    return NextResponse.json(category)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'categories:delete')
  if (denied) return denied

  const { id } = await params
  await prisma.category.delete({ where: { id: Number(id) } })

  await logAudit(session.userId, 'category.delete', 'categories', String(id), 'Deleted category', getClientIp(request))

  return NextResponse.json({ success: true })
}
