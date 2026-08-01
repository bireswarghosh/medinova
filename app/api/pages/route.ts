import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'pages:read')
  if (denied) return denied

  const pages = await prisma.page.findMany({ where: { type: 'page' }, orderBy: { title: 'asc' } })
  return NextResponse.json(pages)
}

export async function POST(request: Request) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'pages:write')
    if (denied) return denied

    const json = await request.json()
    const slug = json.slug || json.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const page = await prisma.page.create({
      data: {
        title: json.title, slug, content: json.content || '',
        tags: json.tags || '[]', metaTitle: json.metaTitle || '',
        metaDesc: json.metaDesc || '',
      },
    })

    await logAudit(session.userId, 'page.create', 'page', String(page.id), 'Created page', getClientIp(request))

    return NextResponse.json(page, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
