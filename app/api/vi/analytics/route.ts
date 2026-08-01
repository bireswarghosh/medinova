import { type NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const days = Math.max(1, parseInt(searchParams.get('days') || '30', 10))

    const since = new Date()
    since.setDate(since.getDate() - days)

    const sinceISO = since.toISOString()

    const [overview, byDay, byDevice, byBrowser, byCountry, byIntent, topPages, topReferrers, leadScoreDistribution, utmCampaigns] = await Promise.all([
      prisma.visitorSession.aggregate({
        where: { createdAt: { gte: since }, isBot: false },
        _count: true,
        _sum: { pagesViewed: true, totalDuration: true },
        _avg: { totalDuration: true, maxScrollDepth: true, leadScore: true },
      }),
      prisma.$queryRaw<{ date: string; sessions: bigint; pageViews: bigint }[]>`
        SELECT
          strftime('%Y-%m-%d', createdAt) as date,
          COUNT(*) as sessions,
          SUM(pagesViewed) as pageViews
        FROM VisitorSession
        WHERE createdAt >= ${sinceISO} AND isBot = 0
        GROUP BY strftime('%Y-%m-%d', createdAt)
        ORDER BY date ASC
      `,
      prisma.visitorSession.groupBy({
        by: ['deviceType'],
        where: { createdAt: { gte: since }, isBot: false },
        _count: true,
        orderBy: { _count: { deviceType: 'desc' } },
      }),
      prisma.visitorSession.groupBy({
        by: ['browser'],
        where: { createdAt: { gte: since }, isBot: false },
        _count: true,
        orderBy: { _count: { browser: 'desc' } },
      }),
      prisma.visitorSession.groupBy({
        by: ['country'],
        where: { createdAt: { gte: since }, isBot: false, country: { not: '' } },
        _count: true,
        orderBy: { _count: { country: 'desc' } },
      }),
      prisma.visitorSession.groupBy({
        by: ['intentLabel'],
        where: { createdAt: { gte: since }, isBot: false },
        _count: true,
        orderBy: { _count: { intentLabel: 'desc' } },
      }),
      prisma.$queryRaw<{ path: string; views: bigint }[]>`
        SELECT path, COUNT(*) as views
        FROM PageView
        WHERE createdAt >= ${sinceISO}
          AND path != ''
        GROUP BY path
        ORDER BY views DESC
        LIMIT 20
      `,
      prisma.visitorSession.groupBy({
        by: ['referrer'],
        where: { createdAt: { gte: since }, isBot: false, referrer: { not: '' } },
        _count: true,
        orderBy: { _count: { referrer: 'desc' } },
        take: 20,
      }),
      prisma.$queryRaw<{ range: string; count: bigint }[]>`
        SELECT
          CASE
            WHEN leadScore >= 60 THEN 'high'
            WHEN leadScore >= 30 THEN 'medium'
            WHEN leadScore > 0 THEN 'low'
            ELSE 'none'
          END as range,
          COUNT(*) as count
        FROM VisitorSession
        WHERE createdAt >= ${sinceISO} AND isBot = 0
        GROUP BY range
      `,
      prisma.visitorSession.groupBy({
        by: ['utmCampaign'],
        where: { createdAt: { gte: since }, isBot: false, utmCampaign: { not: '' } },
        _count: true,
        orderBy: { _count: { utmCampaign: 'desc' } },
        take: 20,
      }),
    ])

    const totalSessions = overview._count
    const uniqueVisitorsResult = await prisma.$queryRaw<{ cnt: bigint }[]>`
      SELECT COUNT(DISTINCT visitorId) as cnt
      FROM VisitorSession
      WHERE createdAt >= ${sinceISO} AND isBot = 0
    `
    const uniqueVisitors = Number(uniqueVisitorsResult[0]?.cnt ?? 0)

    const totalPageViews = Number(overview._sum.pagesViewed ?? 0)
    const bounceSessionsResult = await prisma.$queryRaw<{ cnt: bigint }[]>`
      SELECT COUNT(*) as cnt
      FROM VisitorSession
      WHERE createdAt >= ${sinceISO} AND isBot = 0 AND pagesViewed <= 1
    `
    const bounceSessions = Number(bounceSessionsResult[0]?.cnt ?? 0)

    return Response.json({
      overview: {
        totalSessions,
        uniqueVisitors,
        totalPageViews,
        avgDuration: Math.round(Number(overview._avg.totalDuration ?? 0)),
        avgScrollDepth: Math.round(Number(overview._avg.maxScrollDepth ?? 0)),
        bounceRate: totalSessions > 0 ? Math.round((bounceSessions / totalSessions) * 10000) / 100 : 0,
        avgLeadScore: Math.round(Number(overview._avg.leadScore ?? 0) * 10) / 10,
      },
      byDay: byDay.map((r) => ({
        date: r.date,
        sessions: Number(r.sessions),
        pageViews: Number(r.pageViews),
      })),
      byDevice: byDevice.map((r) => ({
        deviceType: r.deviceType,
        count: r._count,
      })),
      byBrowser: byBrowser.map((r) => ({
        browser: r.browser,
        count: r._count,
      })),
      byCountry: byCountry.map((r) => ({
        country: r.country,
        count: r._count,
      })),
      byIntent: byIntent.map((r) => ({
        intentLabel: r.intentLabel,
        count: r._count,
      })),
      topPages: topPages.map((r) => ({
        path: r.path,
        views: Number(r.views),
      })),
      topReferrers: topReferrers.map((r) => ({
        referrer: r.referrer,
        count: r._count,
      })),
      leadScoreDistribution: {
        high: Number(leadScoreDistribution.find((r) => r.range === 'high')?.count ?? 0),
        medium: Number(leadScoreDistribution.find((r) => r.range === 'medium')?.count ?? 0),
        low: Number(leadScoreDistribution.find((r) => r.range === 'low')?.count ?? 0),
        none: Number(leadScoreDistribution.find((r) => r.range === 'none')?.count ?? 0),
      },
      utmCampaigns: utmCampaigns.map((r) => ({
        campaign: r.utmCampaign,
        count: r._count,
      })),
    })
  } catch (error) {
    console.error('[VI Analytics]', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}
