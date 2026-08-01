import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, logAudit, getClientIp } from '@/lib/auth'

export async function GET(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')

  const where = category ? { category } : {}
  const docs = await prisma.aIRagDocument.findMany({ where, orderBy: { createdAt: 'desc' } })
  return NextResponse.json(docs)
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const json = await request.json()
  const doc = await prisma.aIRagDocument.create({
    data: {
      title: json.title,
      content: json.content,
      category: json.category || 'general',
      tags: JSON.stringify(json.tags || []),
    },
  })
  await logAudit(session.userId, 'ai_chat.rag.create', 'AIRagDocument', String(doc.id), `Added "${json.title}"`, getClientIp(request))
  return NextResponse.json(doc, { status: 201 })
}
