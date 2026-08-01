import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams

    const page = Math.max(1, parseInt(sp.get('page') || '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') || '20', 10)))
    const search = sp.get('search') || ''
    const intent = sp.get('intent') || ''
    const isBot = sp.get('isBot')
    const isReturning = sp.get('isReturning')
    const deviceType = sp.get('deviceType') || ''
    const leadScoreMin = sp.get('leadScoreMin')
    const leadScoreMax = sp.get('leadScoreMax')
    const sortBy = sp.get('sortBy') || 'createdAt'
    const sortOrder = sp.get('sortOrder') || 'desc'
    const days = parseInt(sp.get('days') || '30', 10)

    const allowedSort: Record<string, string> = {
      createdAt: 'createdAt',
      leadScore: 'leadScore',
      totalDuration: 'totalDuration',
      pagesViewed: 'pagesViewed',
    }
    const orderByField = allowedSort[sortBy] || 'createdAt'
    const orderByDir: 'asc' | 'desc' = sortOrder === 'asc' ? 'asc' : 'desc'

    const where: Record<string, unknown> = {}

    if (days > 0) {
      const since = new Date()
      since.setDate(since.getDate() - days)
      where.createdAt = { gte: since }
    }

    if (search) {
      where.OR = [
        { ip: { contains: search } },
        { city: { contains: search } },
        { country: { contains: search } },
        { loginEmail: { contains: search } },
        { companyName: { contains: search } },
        { browser: { contains: search } },
      ]
    }

    if (intent && ['high', 'medium', 'low', 'unknown'].includes(intent)) {
      where.intentLabel = intent
    }

    if (isBot === 'true') {
      where.isBot = true
    } else if (isBot === 'false') {
      where.isBot = false
    }

    if (isReturning === 'true') {
      where.isReturning = true
    } else if (isReturning === 'false') {
      where.isReturning = false
    }

    if (deviceType && ['desktop', 'mobile', 'tablet'].includes(deviceType)) {
      where.deviceType = deviceType
    }

    if (leadScoreMin || leadScoreMax) {
      where.leadScore = {}
      if (leadScoreMin) (where.leadScore as Record<string, number>).gte = parseInt(leadScoreMin, 10)
      if (leadScoreMax) (where.leadScore as Record<string, number>).lte = parseInt(leadScoreMax, 10)
    }

    const skip = (page - 1) * limit

    const [sessions, total, statsAgg] = await Promise.all([
      prisma.visitorSession.findMany({
        where,
        orderBy: { [orderByField]: orderByDir },
        skip,
        take: limit,
        include: {
          _count: {
            select: { pageViews: true, clickEvents: true },
          },
        },
      }),
      prisma.visitorSession.count({ where }),
      prisma.visitorSession.aggregate({
        where: { ...where, isBot: false },
        _count: { id: true },
        _avg: { leadScore: true },
      }),
    ])

    const highIntentCount = await prisma.visitorSession.count({
      where: { ...where, intentLabel: 'high' },
    })

    const returningCount = await prisma.visitorSession.count({
      where: { ...where, isReturning: true },
    })

    const mapped = sessions.map((s) => ({
      ...s,
      pageViewsCount: s._count.pageViews,
      clickEventsCount: s._count.clickEvents,
      _count: undefined,
    }))

    return NextResponse.json({
      sessions: mapped,
      total,
      page,
      pages: Math.ceil(total / limit),
      stats: {
        totalSessions: total,
        totalRealVisitors: (statsAgg._count as Record<string, number>).id,
        avgLeadScore: Math.round((statsAgg._avg.leadScore as number) || 0),
        highIntentCount,
        returningCount,
      },
    })
  } catch (error) {
    console.error('[VI Sessions]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
