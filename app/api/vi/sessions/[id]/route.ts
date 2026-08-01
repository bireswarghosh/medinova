import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await prisma.visitorSession.findUnique({
    where: { id },
    include: {
      pageViews: { orderBy: { createdAt: 'asc' } },
      clickEvents: { orderBy: { createdAt: 'asc' } },
    }
  })
  if (!session) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(session)
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await prisma.visitorSession.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
