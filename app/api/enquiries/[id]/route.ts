import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'enquiries:read')
  if (denied) return denied

  const { id } = await params
  const enquiry = await prisma.enquiry.findUnique({
    where: { id: Number(id) },
    include: { notes: { orderBy: { createdAt: 'desc' } } },
  })
  if (!enquiry) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(enquiry)
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'enquiries:write')
  if (denied) return denied

  const { id } = await params
  const body = await request.json().catch(() => ({}))
  const data: Record<string, any> = {}
  if (body.read === true) data.read = true
  if (body.status && ['new', 'contacted', 'processed', 'rejected'].includes(body.status)) data.status = body.status
  const enquiry = await prisma.enquiry.update({
    where: { id: Number(id) },
    data,
    include: { notes: { orderBy: { createdAt: 'desc' } } },
  })
  if (data.read) await logAudit(session.userId, 'enquiry.read', 'enquiry', id, 'Marked as read', getClientIp(request))
  return NextResponse.json(enquiry)
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'enquiries:delete')
  if (denied) return denied

  const { id } = await params
  await prisma.enquiry.delete({ where: { id: Number(id) } })
  await logAudit(session.userId, 'enquiry.delete', 'enquiry', id, 'Deleted enquiry', getClientIp(request))
  return NextResponse.json({ success: true })
}
