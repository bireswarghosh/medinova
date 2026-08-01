import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'settings:write')
    if (denied) return denied

    const { id } = await params
    const numericId = Number(id)

    const template = await prisma.productTemplate.findUnique({ where: { id: numericId } })
    if (!template) return NextResponse.json({ error: 'Template not found' }, { status: 404 })

    await prisma.productTemplate.updateMany({ where: { isActive: true }, data: { isActive: false } })
    await prisma.productTemplate.update({ where: { id: numericId }, data: { isActive: true } })

    await logAudit(session.userId, 'product_template.activate', 'product_template', id, `Activated template: ${template.name}`, getClientIp(request))
    return NextResponse.json({ success: true, template })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
