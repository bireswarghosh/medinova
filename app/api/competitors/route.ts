import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { scrapeCompetitor } from '@/lib/scraper'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'seo:read')
  if (denied) return denied

  const competitors = await prisma.competitor.findMany({ orderBy: { sortOrder: 'asc' } })
  return NextResponse.json(competitors)
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'seo:write')
  if (denied) return denied

  try {
    const body = await request.json()
    const { name, url } = body
    if (!name || !url) return NextResponse.json({ error: 'name and url required' }, { status: 400 })
    new URL(url.includes('://') ? url : `https://${url}`)

    const scraped = await scrapeCompetitor(url, name)
    const count = await prisma.competitor.count()

    const competitor = await prisma.competitor.create({
      data: {
        name: scraped.name || name,
        url,
        domain: scraped.domain,
        da: scraped.da,
        traffic: scraped.traffic,
        keywordCount: scraped.keywordCount,
        backlinks: scraped.backlinks,
        sortOrder: count,
      },
    })
    await logAudit(session.userId, 'competitor.create', 'competitor', String(competitor.id), `Created: ${competitor.name}`, getClientIp(request))
    return NextResponse.json(competitor, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'seo:write')
  if (denied) return denied

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    await prisma.competitor.delete({ where: { id: parseInt(id) } })
    await logAudit(session.userId, 'competitor.delete', 'competitor', id, 'Deleted competitor', getClientIp(request))
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
