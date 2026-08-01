import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams
    const days = parseInt(sp.get('days') || '30', 10)

    const where: Record<string, unknown> = {
      lat: { not: 0 },
      lng: { not: 0 },
    }

    if (days > 0) {
      const since = new Date()
      since.setDate(since.getDate() - days)
      where.createdAt = { gte: since }
    }

    const sessions = await prisma.visitorSession.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 500,
      select: {
        id: true,
        ip: true,
        city: true,
        country: true,
        region: true,
        lat: true,
        lng: true,
        browser: true,
        device: true,
        deviceType: true,
        pagesViewed: true,
        totalDuration: true,
        leadScore: true,
        isBot: true,
        isReturning: true,
        intentLabel: true,
        createdAt: true,
        interests: true,
      },
    })

    const markers = sessions.map(s => ({
      id: s.id,
      lat: s.lat,
      lng: s.lng,
      city: s.city || 'Unknown',
      country: s.country || 'Unknown',
      region: s.region || '',
      ip: s.ip,
      browser: s.browser,
      device: s.device || s.deviceType,
      pages: s.pagesViewed,
      duration: s.totalDuration,
      score: s.leadScore,
      intent: s.isBot ? 'bot' : s.intentLabel,
      returning: s.isReturning,
      interests: s.interests,
      time: s.createdAt,
    }))

    return NextResponse.json({ markers, total: markers.length })
  } catch (error) {
    console.error('[VI Map]', error)
    return NextResponse.json({ markers: [], total: 0 })
  }
}
