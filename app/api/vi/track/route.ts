import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const BOT_PATTERNS = /bot|crawl|spider|headless|googlebot|bingbot|yandexbot|baiduspider|slurp|duckduckbot|facebot|facebookexternalhit|ia_archiver|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|gptbot|chatgpt-user|ccbot|ClaudeBot|Applebot|Sogou|Exabot/i

interface GeoData { lat: number; lng: number; city: string; region: string; country: string; timezone: string }

async function geolocateIP(ip: string): Promise<GeoData> {
  const fallback: GeoData = { lat: 0, lng: 0, city: '', region: '', country: '', timezone: '' }
  try {
    if (!ip || ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.')) return fallback
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,lat,lon,city,regionName,country,timezone`, { signal: AbortSignal.timeout(3000) })
    if (!res.ok) return fallback
    const d = await res.json()
    if (d.status !== 'success') return fallback
    return { lat: d.lat || 0, lng: d.lon || 0, city: d.city || '', region: d.regionName || '', country: d.country || '', timezone: d.timezone || '' }
  } catch { return fallback }
}

const INTEREST_MAP: Record<string, string> = {
  '/tablets': 'Tablets',
  '/capsules': 'Capsules',
  '/syrups': 'Syrups',
  '/injections': 'Injections',
  '/softgel': 'Softgel',
  '/dry-syrup': 'Dry Syrup',
  '/drops': 'Drops',
  '/ointments': 'Ointments',
  '/cosmetics': 'Cosmetics',
  '/ayurvedic': 'Ayurvedic',
  '/contact-us': 'Contact Intent',
  '/contact': 'Contact Intent',
  '/franchise': 'Franchise Interest',
  '/pcd-franchise-services': 'Franchise Interest',
  '/pcd-pharma': 'Franchise Interest',
  '/third-party': 'Third Party Manufacturing',
  '/third-party-manufacturing': 'Third Party Manufacturing',
  '/about': 'Brand Interest',
  '/blog': 'Content Engagement',
  '/products': 'Product Interest',
}

const HIGH_INTENT_PATHS = ['/contact-us', '/contact', '/franchise', '/pcd-franchise-services', '/pcd-pharma', '/third-party', '/third-party-manufacturing', '/enquiry']
const MEDIUM_INTENT_PATHS = ['/products', '/tablets', '/capsules', '/syrups', '/injections', '/softgel', '/dry-syrup', '/drops', '/ointments', '/cosmetics', '/ayurvedic']

function parseUserAgent(ua: string) {
  let browser = 'Unknown'
  let browserVersion = ''
  let os = 'Unknown'
  let osVersion = ''
  let device = 'Unknown'
  let deviceType = 'desktop'

  const browserPatterns: [RegExp, string][] = [
    [/Edg\/(\d+[\.\d]*)/, 'Edge'],
    [/OPR\/(\d+[\.\d]*)/, 'Opera'],
    [/Chrome\/(\d+[\.\d]*)/, 'Chrome'],
    [/Firefox\/(\d+[\.\d]*)/, 'Firefox'],
    [/Safari\/(\d+[\.\d]*)/, 'Safari'],
    [/MSIE (\d+[\.\d]*)/, 'IE'],
    [/Trident\/.*rv:(\d+[\.\d]*)/, 'IE'],
  ]

  for (const [pattern, name] of browserPatterns) {
    const match = ua.match(pattern)
    if (match) {
      browser = name
      browserVersion = match[1]
      break
    }
  }

  const osPatterns: [RegExp, string, string][] = [
    [/Windows NT 10\.0/, 'Windows', '10'],
    [/Windows NT 6\.3/, 'Windows', '8.1'],
    [/Windows NT 6\.2/, 'Windows', '8'],
    [/Windows NT 6\.1/, 'Windows', '7'],
    [/Windows/, 'Windows', ''],
    [/Mac OS X ([\d_]+)/, 'macOS', ''],
    [/iPhone OS ([\d_]+)/, 'iOS', ''],
    [/iPad.*OS ([\d_]+)/, 'iOS', ''],
    [/Android (\d+[\.\d]*)/, 'Android', ''],
    [/Linux/, 'Linux', ''],
    [/CrOS/, 'Chrome OS', ''],
  ]

  for (const [pattern, name, ver] of osPatterns) {
    const match = ua.match(pattern)
    if (match) {
      os = name
      osVersion = ver || (match[1] ? match[1].replace(/_/g, '.') : '')
      break
    }
  }

  if (/Mobi|Android.*Mobile|iPhone|iPod/i.test(ua)) {
    deviceType = 'mobile'
    device = 'Mobile'
  } else if (/iPad|Android(?!.*Mobile)|Tablet/i.test(ua)) {
    deviceType = 'tablet'
    device = 'Tablet'
  } else {
    device = 'Desktop'
  }

  return { browser, browserVersion, os, osVersion, device, deviceType }
}

function computeLeadScore(opts: {
  referrer: string
  deviceType: string
  pagesViewed: number
  maxScrollDepth: number
  isReturning: boolean
}): number {
  let score = 0

  if (opts.referrer && !opts.referrer.includes('medinova')) {
    score += 15
  }

  if (opts.deviceType === 'desktop') score += 10
  else if (opts.deviceType === 'tablet') score += 8
  else score += 5

  score += Math.min(opts.pagesViewed * 5, 30)
  score += Math.min(Math.floor(opts.maxScrollDepth / 10) * 3, 15)

  if (opts.isReturning) score += 10

  return Math.min(score, 100)
}

function computeIntentLabel(path: string): string {
  if (HIGH_INTENT_PATHS.some(p => path.startsWith(p))) return 'high'
  if (MEDIUM_INTENT_PATHS.some(p => path.startsWith(p))) return 'medium'
  return 'low'
}

function computeInterests(path: string): string[] {
  const interests: string[] = []
  for (const [pattern, label] of Object.entries(INTEREST_MAP)) {
    if (path.startsWith(pattern)) {
      interests.push(label)
    }
  }
  return interests
}

export async function GET() {
  return NextResponse.json({ ok: true, ts: Date.now() })
}

function convertViEvent(ev: Record<string, any>): { type: string; data: Record<string, any> } | null {
  const t = ev.event
  if (!t) return null
  switch (t) {
    case 'session_start': {
      return {
        type: 'session_start',
        data: {
          visitorId: ev.visitorId || ev.visitor_id || '',
          fingerprint: ev.fingerprintHash || ev.fingerprint || '',
          userAgent: ev.userAgent || '',
          referrer: ev.referrer || '',
          language: ev.language || '',
          timezone: ev.timezone || '',
          screen: { width: ev.screenWidth || 0, height: ev.screenHeight || 0 },
          utm: {
            source: ev.utmSource || ev.utm_source || '',
            medium: ev.utmMedium || ev.utm_medium || '',
            campaign: ev.utmCampaign || ev.utm_campaign || '',
            term: ev.utmTerm || ev.utm_term || '',
            content: ev.utmContent || ev.utm_content || '',
          },
          path: ev.path || ev.page || '',
          url: ev.url || ev.page || '',
          deviceType: ev.deviceType || ev.device_type || '',
          browser: ev.browser || '',
          os: ev.os || '',
        },
      }
    }
    case 'page_view': {
      return {
        type: 'page_view',
        data: {
          sessionId: ev.sessionId || ev.session_id || '',
          url: ev.url || ev.page || '',
          path: ev.path || '',
          title: ev.title || '',
          referrer: ev.referrer || '',
        },
      }
    }
    case 'scroll_depth': {
      return {
        type: 'scroll_depth',
        data: {
          sessionId: ev.sessionId || ev.session_id || '',
          maxDepth: ev.depth || ev.maxDepth || 0,
        },
      }
    }
    case 'click': {
      return {
        type: 'click',
        data: {
          sessionId: ev.sessionId || ev.session_id || '',
          x: ev.x || ev.clientX || 0,
          y: ev.y || ev.clientY || 0,
          viewportW: ev.viewportW || 0,
          viewportH: ev.viewportH || 0,
          element: ev.selector || ev.tagName || ev.element || '',
          text: ev.text || '',
          href: ev.href || '',
          url: ev.url || ev.page || '',
        },
      }
    }
    case 'session_end': {
      return {
        type: 'session_end',
        data: {
          sessionId: ev.sessionId || ev.session_id || '',
          duration: ev.duration || 0,
          pagesViewed: ev.pagesViewed || 0,
          maxScrollDepth: ev.maxScrollDepth || 0,
        },
      }
    }
    default:
      return null
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    if (body.events && Array.isArray(body.events) && body.events.length > 0) {
      for (const ev of body.events) {
        const converted = convertViEvent(ev)
        if (converted) {
          processEvent(converted.type, converted.data, req).catch(() => {})
        }
      }
      return NextResponse.json({ ok: true })
    }

    const { type, data } = body
    if (!type || !data) {
      return NextResponse.json({ error: 'Missing type or data' }, { status: 400 })
    }
    return processEvent(type, data, req)
  } catch (error) {
    console.error('[VI Track]', error)
    const msg = error instanceof Error ? error.message : String(error)
    console.error('[VI Track]', msg)
    return NextResponse.json({ error: 'Internal server error', detail: msg }, { status: 500 })
  }
}

async function processEvent(type: string, data: Record<string, any>, req?: NextRequest): Promise<NextResponse> {
  switch (type) {
      case 'session_start': {
        const ua = data.userAgent || ''
        const parsed = parseUserAgent(ua)
        const isBot = BOT_PATTERNS.test(ua)

        const existingVisitor = await prisma.visitorSession.findFirst({
          where: { visitorId: data.visitorId },
          select: { id: true },
        })

        const initialInterests = computeInterests(data.path || data.url || '/')
        const initialIntent = computeIntentLabel(data.path || data.url || '/')
        const initialScore = computeLeadScore({
          referrer: data.referrer || '',
          deviceType: parsed.deviceType,
          pagesViewed: 0,
          maxScrollDepth: 0,
          isReturning: !!existingVisitor,
        })

        const session = await prisma.visitorSession.create({
          data: {
            visitorId: data.visitorId,
            fingerprint: data.fingerprint || '',
            ip: data.ip || '',
            browser: parsed.browser,
            browserVersion: parsed.browserVersion,
            os: parsed.os,
            osVersion: parsed.osVersion,
            device: parsed.device,
            deviceType: parsed.deviceType,
            language: data.language || '',
            timezone: data.timezone || '',
            screenWidth: data.screen?.width || 0,
            screenHeight: data.screen?.height || 0,
            referrer: data.referrer || '',
            utmSource: data.utm?.source || '',
            utmMedium: data.utm?.medium || '',
            utmCampaign: data.utm?.campaign || '',
            utmTerm: data.utm?.term || '',
            utmContent: data.utm?.content || '',
            isBot,
            isReturning: !!existingVisitor,
            pagesViewed: 0,
            leadScore: initialScore,
            interests: JSON.stringify(initialInterests),
            intentLabel: initialIntent,
          },
        })

        // Geolocate by IP in background (non-blocking)
        const clientIP = data.ip || req?.headers?.get('x-forwarded-for')?.split(',')[0]?.trim() || req?.headers?.get('x-real-ip') || ''
        if (clientIP && !isBot) {
          geolocateIP(clientIP).then(geo => {
            if (geo.lat !== 0 || geo.lng !== 0) {
              prisma.visitorSession.update({
                where: { id: session.id },
                data: { lat: geo.lat, lng: geo.lng, city: geo.city, region: geo.region, country: geo.country },
              }).catch(() => {})
            }
          }).catch(() => {})
        }

        return NextResponse.json({ ok: true, sessionId: session.id })
      }

      case 'page_view': {
        if (!data.sessionId) {
          return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 })
        }

        const interests = computeInterests(data.path || data.url || '/')
        const intent = computeIntentLabel(data.path || data.url || '/')

        await prisma.pageView.create({
          data: {
            sessionId: data.sessionId,
            url: data.url || '',
            path: data.path || '',
            title: data.title || '',
            referrer: data.referrer || '',
          },
        })

        const session = await prisma.visitorSession.update({
          where: { id: data.sessionId },
          data: {
            pagesViewed: { increment: 1 },
          },
        })

        if (intent === 'high' && session.intentLabel !== 'high') {
          await prisma.visitorSession.update({
            where: { id: data.sessionId },
            data: { intentLabel: 'high' },
          })
        } else if (intent === 'medium' && session.intentLabel === 'low') {
          await prisma.visitorSession.update({
            where: { id: data.sessionId },
            data: { intentLabel: 'medium' },
          })
        }

        if (interests.length > 0) {
          const existing = JSON.parse(session.interests) as string[]
          const merged = [...new Set([...existing, ...interests])]
          await prisma.visitorSession.update({
            where: { id: data.sessionId },
            data: { interests: JSON.stringify(merged) },
          })
        }

        return NextResponse.json({ ok: true })
      }

      case 'scroll_depth': {
        if (!data.sessionId) {
          return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 })
        }

        const latestPageView = await prisma.pageView.findFirst({
          where: { sessionId: data.sessionId },
          orderBy: { createdAt: 'desc' },
          select: { id: true, scrollDepth: true },
        })

        if (latestPageView && data.maxDepth > latestPageView.scrollDepth) {
          await prisma.pageView.update({
            where: { id: latestPageView.id },
            data: { scrollDepth: data.maxDepth },
          })
        }

        const session = await prisma.visitorSession.findUnique({
          where: { id: data.sessionId },
          select: { maxScrollDepth: true },
        })

        if (session && data.maxDepth > session.maxScrollDepth) {
          await prisma.visitorSession.update({
            where: { id: data.sessionId },
            data: { maxScrollDepth: data.maxDepth },
          })
        }

        return NextResponse.json({ ok: true })
      }

      case 'click': {
        if (!data.sessionId) {
          return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 })
        }

        await prisma.clickEvent.create({
          data: {
            sessionId: data.sessionId,
            x: data.x || 0,
            y: data.y || 0,
            viewportW: data.viewportW || 0,
            viewportH: data.viewportH || 0,
            element: data.element || '',
            text: data.text || '',
            href: data.href || '',
            url: data.url || '',
          },
        })

        return NextResponse.json({ ok: true })
      }

      case 'session_end': {
        if (!data.sessionId) {
          return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 })
        }

        const currentSession = await prisma.visitorSession.findUnique({
          where: { id: data.sessionId },
          select: { pagesViewed: true, maxScrollDepth: true, isReturning: true, referrer: true, deviceType: true },
        })

        if (currentSession) {
          const finalPages = data.pagesViewed || currentSession.pagesViewed
          const finalScroll = data.maxScrollDepth || currentSession.maxScrollDepth
          const finalScore = computeLeadScore({
            referrer: currentSession.referrer,
            deviceType: currentSession.deviceType,
            pagesViewed: finalPages,
            maxScrollDepth: finalScroll,
            isReturning: currentSession.isReturning,
          })

          await prisma.visitorSession.update({
            where: { id: data.sessionId },
            data: {
              totalDuration: data.duration || 0,
              pagesViewed: finalPages,
              maxScrollDepth: finalScroll,
              leadScore: finalScore,
            },
          })
        }

        return NextResponse.json({ ok: true })
      }

      default:
        return NextResponse.json({ error: `Unknown event type: ${type}` }, { status: 400 })
    }
}

