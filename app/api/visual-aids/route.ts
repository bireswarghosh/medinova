import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const isActive = searchParams.get('isActive')
  const where: any = {}
  if (isActive !== null) where.isActive = isActive === 'true'
  const aids = await prisma.visualAid.findMany({
    where,
    orderBy: { sortOrder: 'asc' },
  })
  return NextResponse.json(aids)
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'visual_aids:write')
  if (denied) return denied

  try {
    const json = await request.json()
    const slug = json.slug || json.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const aid = await prisma.visualAid.create({
      data: {
        title: json.title, slug, description: json.description || '',
        image: json.image || '', pdfUrl: json.pdfUrl || '',
        flipbookUrl: json.flipbookUrl || '',
        sortOrder: json.sortOrder || 0,
        isActive: json.isActive ?? true,
        metaTitle: json.metaTitle || '', metaDesc: json.metaDesc || '',
        tags: json.tags || '[]',
      },
    })
    await logAudit(session.userId, 'visualaid.create', 'visualaid', String(aid.id), `Created: ${aid.title}`, getClientIp(request))
    return NextResponse.json(aid, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
