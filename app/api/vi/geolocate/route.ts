import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

interface GeoData { lat: number; lng: number; city: string; region: string; country: string; timezone: string }

async function geolocateIP(ip: string): Promise<GeoData> {
  const fallback: GeoData = { lat: 0, lng: 0, city: '', region: '', country: '', timezone: '' }
  try {
    if (!ip || ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.')) return fallback
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,lat,lon,city,regionName,country,timezone`, { signal: AbortSignal.timeout(5000) })
    if (!res.ok) return fallback
    const d = await res.json()
    if (d.status !== 'success') return fallback
    return { lat: d.lat || 0, lng: d.lon || 0, city: d.city || '', region: d.regionName || '', country: d.country || '', timezone: d.timezone || '' }
  } catch { return fallback }
}

export async function POST() {
  try {
    const sessions = await prisma.visitorSession.findMany({
      where: {
        lat: 0,
        lng: 0,
        isBot: false,
        ip: { not: '' },
      },
      select: { id: true, ip: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    })

    let updated = 0
    let failed = 0

    for (const session of sessions) {
      const geo = await geolocateIP(session.ip)
      if (geo.lat !== 0 || geo.lng !== 0) {
        await prisma.visitorSession.update({
          where: { id: session.id },
          data: { lat: geo.lat, lng: geo.lng, city: geo.city, region: geo.region, country: geo.country },
        })
        updated++
      } else {
        failed++
      }
      // Rate limit: ip-api.com allows 45 req/min
      await new Promise(r => setTimeout(r, 1400))
    }

    return NextResponse.json({ processed: sessions.length, updated, failed })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
