import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, logAudit, getClientIp } from '@/lib/auth'

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const json = await request.json()
  const doc = await prisma.aIRagDocument.update({
    where: { id: Number(id) },
    data: {
      title: json.title ?? undefined,
      content: json.content ?? undefined,
      category: json.category ?? undefined,
      tags: json.tags ? JSON.stringify(json.tags) : undefined,
      isActive: json.isActive ?? undefined,
    },
  })
  await logAudit(session.userId, 'ai_chat.rag.update', 'AIRagDocument', id, `Updated "${doc.title}"`, getClientIp(request))
  return NextResponse.json(doc)
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const doc = await prisma.aIRagDocument.delete({ where: { id: Number(id) } })
  await logAudit(session.userId, 'ai_chat.rag.delete', 'AIRagDocument', id, `Deleted "${doc.title}"`, getClientIp(request))
  return NextResponse.json({ ok: true })
}
