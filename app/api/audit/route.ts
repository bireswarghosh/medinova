import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission } from '@/lib/auth'

export async function GET(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'audit:read')
  if (denied) return denied

  const url = new URL(request.url)
  const page = Math.max(1, Number(url.searchParams.get('page') || '1'))
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || '50')))
  const userId = url.searchParams.get('userId')
  const action = url.searchParams.get('action')
  const entity = url.searchParams.get('entity')
  const from = url.searchParams.get('from')
  const to = url.searchParams.get('to')
  const skip = (page - 1) * limit

  const where: Record<string, unknown> = {}
  if (userId) where.userId = Number(userId)
  if (action) where.action = { contains: action }
  if (entity) where.entity = { contains: entity }
  if (from || to) {
    where.createdAt = {}
    if (from) (where.createdAt as Record<string, Date>).gte = new Date(from)
    if (to) (where.createdAt as Record<string, Date>).lte = new Date(to + 'T23:59:59')
  }

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ])

  return NextResponse.json({
    logs,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  })
}
