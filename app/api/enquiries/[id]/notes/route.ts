import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'enquiries:read')
  if (denied) return denied

  const { id } = await params
  const notes = await prisma.note.findMany({
    where: { enquiryId: Number(id) },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(notes)
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'enquiries:write')
  if (denied) return denied

  const { id } = await params
  const body = await request.json()
  if (!body.content?.trim()) return NextResponse.json({ error: 'Content is required' }, { status: 400 })

  const note = await prisma.note.create({
    data: { enquiryId: Number(id), content: body.content.trim() },
  })
  await logAudit(session.userId, 'enquiry.note', 'note', String(note.id), 'Added note to enquiry', getClientIp(request))
  return NextResponse.json(note)
}


