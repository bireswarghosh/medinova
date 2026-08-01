import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'settings:read')
  if (denied) return denied

  const { id } = await params
  const template = await prisma.productTemplate.findUnique({ where: { id: Number(id) } })
  if (!template) return NextResponse.json({ error: 'Not found' }, { status: 404 })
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
    const data: any = {}
    if (json.name !== undefined) data.name = json.name
    if (json.description !== undefined) data.description = json.description
    if (json.htmlContent !== undefined) data.htmlContent = json.htmlContent

    const template = await prisma.productTemplate.update({ where: { id: Number(id) }, data })
    await logAudit(session.userId, 'product_template.update', 'product_template', id, `Updated: ${template.name}`, getClientIp(request))
    return NextResponse.json(template)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'settings:write')
    if (denied) return denied

    const { id } = await params
    const template = await prisma.productTemplate.findUnique({ where: { id: Number(id) } })
    if (!template) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (template.isActive) return NextResponse.json({ error: 'Cannot delete active template. Set another template as active first.' }, { status: 400 })

    await prisma.productTemplate.delete({ where: { id: Number(id) } })
    await logAudit(session.userId, 'product_template.delete', 'product_template', id, `Deleted: ${template.name}`, getClientIp(request))
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
