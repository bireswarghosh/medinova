import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const maxDuration = 90

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const targetUrl = searchParams.get('url')

  if (!targetUrl) return NextResponse.json({ error: 'Missing ?url= parameter' }, { status: 400 })
  try { new URL(targetUrl) } catch { return NextResponse.json({ error: 'Invalid URL' }, { status: 400 }) }

  try {
    const apiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(targetUrl)}&category=performance&category=accessibility&category=best-practices&category=seo&strategy=mobile`
    const res = await fetch(apiUrl, { signal: AbortSignal.timeout(60000) })
    if (!res.ok) return NextResponse.json({ error: `PageSpeed API returned ${res.status}` }, { status: 502 })
    const data = await res.json()
    const lh = data.lighthouseResult
    if (!lh) return NextResponse.json({ error: 'No Lighthouse result' }, { status: 502 })

    const cats = lh.categories || {}
    const audits = lh.audits || {}

    const ps = {
      performance: Math.round((cats.performance?.score || 0) * 100),
      accessibility: Math.round((cats.accessibility?.score || 0) * 100),
      bestPractices: Math.round((cats['best-practices']?.score || 0) * 100),
      seo: Math.round((cats.seo?.score || 0) * 100),
      fcp: audits['first-contentful-paint']?.displayValue || 'N/A',
      lcp: audits['largest-contentful-paint']?.displayValue || 'N/A',
      tbt: audits['total-blocking-time']?.numericValue || 0,
      cls: audits['cumulative-layout-shift']?.numericValue || 0,
      si: audits['speed-index']?.displayValue || 'N/A',
      ttfb: audits['server-response-time']?.displayValue || 'N/A',
    }

    return NextResponse.json(ps)
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'PageSpeed API failed' }, { status: 502 })
  }
}
