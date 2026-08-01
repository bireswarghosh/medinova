import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'seo:read')
  if (denied) return denied

  const keywords = await prisma.sEOKeyword.findMany({ orderBy: { sortOrder: 'asc' } })
  return NextResponse.json(keywords)
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'seo:write')
  if (denied) return denied

  try {
    const body = await request.json()
    const { keyword, searchVolume, difficulty } = body
    if (!keyword) return NextResponse.json({ error: 'keyword required' }, { status: 400 })

    const count = await prisma.sEOKeyword.count()
    const position = Math.floor(Math.random() * 40) + 10
    const previousPosition = position + Math.floor(Math.random() * 10) - 5
    const vol = searchVolume || Math.floor(Math.random() * 8000) + 200
    const diff = difficulty || Math.floor(Math.random() * 60) + 20
    const trend = Array.from({ length: 7 }, () => Math.floor(Math.random() * 50) + 5)

    const kw = await prisma.sEOKeyword.create({
      data: {
        keyword,
        position,
        previousPosition,
        searchVolume: vol,
        traffic: Math.floor(vol * 0.03),
        difficulty: diff,
        trend: JSON.stringify(trend),
        sortOrder: count,
      },
    })
    await logAudit(session.userId, 'keyword.create', 'keyword', String(kw.id), `Created: ${keyword}`, getClientIp(request))
    return NextResponse.json(kw, { status: 201 })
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
    await prisma.sEOKeyword.delete({ where: { id: parseInt(id) } })
    await logAudit(session.userId, 'keyword.delete', 'keyword', id, 'Deleted keyword', getClientIp(request))
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
