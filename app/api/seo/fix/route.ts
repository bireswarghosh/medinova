import { NextResponse } from 'next/server'
import { readFileSync, writeFileSync, copyFileSync } from 'fs'
import { join } from 'path'

export const dynamic = 'force-dynamic'

const SITE_ROOT = process.env.SITE_ROOT || 'H:\\MEDINOVA PRODUCTS\\Website\\webfront'

interface FixRequest {
  url: string
  fixes: string[]
}

function resolveHtmlPath(finalUrl: string): string | null {
  try {
    const u = new URL(finalUrl)
    let pathname = u.pathname
    if (pathname.endsWith('/')) pathname += 'index.html'
    else if (!pathname.includes('.')) pathname += '/index.html'
    const fullPath = join(SITE_ROOT, pathname)
    try { readFileSync(fullPath); return fullPath } catch {}
    const fallback = join(SITE_ROOT, pathname.replace(/\/index\.html$/, '.html'))
    try { readFileSync(fallback); return fallback } catch {}
    return null
  } catch { return null }
}

function applyFix(html: string, fixId: string, url: string): { html: string; applied: string } {
  const headClose = '</head>'

  switch (fixId) {
    case 'add_favicon': {
      if (/rel=["'](icon|shortcut icon)["']/i.test(html)) return { html, applied: 'Favicon already exists' }
      const tag = '    <link rel="shortcut icon" href="/favicon.ico" type="image/x-icon">\n'
      return { html: html.replace(headClose, tag + headClose), applied: 'Added favicon link tag' }
    }
    case 'add_sitemap_ref': {
      if (/rel=["']sitemap["']/i.test(html)) return { html, applied: 'Sitemap ref already exists' }
      const tag = '    <link rel="sitemap" type="application/xml" href="/sitemap.xml">\n'
      return { html: html.replace(headClose, tag + headClose), applied: 'Added sitemap reference' }
    }
    case 'add_robots': {
      if (/name=["']robots["']/i.test(html)) return { html, applied: 'Robots meta already exists' }
      const tag = '    <meta name="robots" content="index, follow">\n'
      return { html: html.replace(headClose, tag + headClose), applied: 'Added robots meta tag' }
    }
    case 'fix_canonical': {
      const canonicalEmptyMatch = html.match(/<link\s+[^>]*rel=["']canonical["'][^>]*href=["']\s*["']/i)
      if (canonicalEmptyMatch) {
        return { html: html.replace(/(<link\s+[^>]*rel=["']canonical["'][^>]*href=["'])\s*(")/i, `$1${url}$2`), applied: `Set canonical href to ${url}` }
      }
      if (/rel=["']canonical["']/i.test(html)) return { html, applied: 'Canonical already set' }
      const tag = `    <link rel="canonical" href="${url}">\n`
      return { html: html.replace(headClose, tag + headClose), applied: 'Added canonical tag' }
    }
    case 'fix_title': {
      const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)
      if (!title) {
        const tag = '    <title>Ethics Medinova - PCD Pharma Franchise | Pharmaceutical Company</title>\n'
        return { html: html.replace(headClose, tag + headClose), applied: 'Added title tag' }
      }
      return { html, applied: 'Title exists — manual edit needed for content changes' }
    }
    case 'fix_description': {
      const desc = html.match(/<meta\s+[^>]*name=["']description["']/i)
      if (!desc) {
        const tag = '    <meta name="description" content="Ethics Medinova is a leading PCD Pharma Franchise company in India offering monopoly-based pharmaceutical products and business opportunities.">\n'
        return { html: html.replace(headClose, tag + headClose), applied: 'Added meta description' }
      }
      return { html, applied: 'Description exists — manual edit needed for content changes' }
    }
    case 'add_viewport': {
      if (/name=["']viewport["']/i.test(html)) return { html, applied: 'Viewport already exists' }
      const tag = '    <meta name="viewport" content="width=device-width, initial-scale=1">\n'
      return { html: html.replace(headClose, tag + headClose), applied: 'Added viewport meta tag' }
    }
    case 'add_og_tags': {
      const missing: string[] = []
      if (!/property=["']og:title["']/i.test(html)) missing.push('og:title')
      if (!/property=["']og:description["']/i.test(html)) missing.push('og:description')
      if (!/property=["']og:image["']/i.test(html)) missing.push('og:image')
      if (!/property=["']og:url["']/i.test(html)) missing.push('og:url')
      if (missing.length === 0) return { html, applied: 'All OG tags present' }

      let tags = ''
      if (missing.includes('og:title')) {
        const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)
        const titleContent = title ? title[1].trim() : 'Ethics Medinova - PCD Pharma Franchise'
        tags += `    <meta property="og:title" content="${titleContent}">\n`
      }
      if (missing.includes('og:description')) {
        const desc = html.match(/<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i)
        const descContent = desc ? desc[1].substring(0, 200) : 'Leading PCD Pharma Franchise company in India'
        tags += `    <meta property="og:description" content="${descContent}">\n`
      }
      if (missing.includes('og:image')) {
        tags += `    <meta property="og:image" content="${(process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com')}/storage/photos/hPpqm5NU2BG5zC3M1HgqLQzvyfOxP8ZTEhb09ubI.png">\n`
      }
      if (missing.includes('og:url')) {
        tags += `    <meta property="og:url" content="${url}">\n`
      }
      return { html: html.replace(headClose, tags + headClose), applied: `Added ${missing.join(', ')}` }
    }
    case 'add_twitter_tags': {
      const missing: string[] = []
      if (!/name=["']twitter:card["']/i.test(html)) missing.push('twitter:card')
      if (!/name=["']twitter:title["']/i.test(html)) missing.push('twitter:title')
      if (!/name=["']twitter:description["']/i.test(html)) missing.push('twitter:description')

      let tags = ''
      if (missing.includes('twitter:card')) tags += '    <meta name="twitter:card" content="summary_large_image">\n'
      if (missing.includes('twitter:title')) {
        const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)
        const t = title ? title[1].trim() : 'Ethics Medinova'
        tags += `    <meta name="twitter:title" content="${t}">\n`
      }
      if (missing.includes('twitter:description')) {
        const desc = html.match(/<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i)
        const d = desc ? desc[1].substring(0, 200) : 'Leading PCD Pharma Franchise company'
        tags += `    <meta name="twitter:description" content="${d}">\n`
      }
      if (missing.length === 0) return { html, applied: 'Twitter tags already present' }
      return { html: html.replace(headClose, tags + headClose), applied: `Added ${missing.join(', ')}` }
    }
    case 'add_lazy_loading': {
      const imgTags = html.match(/<img\s+[^>]*>/gi) || []
      const noLazy = imgTags.filter(t => !t.includes('loading='))
      if (noLazy.length === 0) return { html, applied: 'All images already have lazy loading' }
      let updated = html
      let count = 0
      for (const tag of noLazy) {
        const newTag = tag.replace(/>$/, ' loading="lazy">')
        updated = updated.replace(tag, newTag)
        count++
      }
      return { html: updated, applied: `Added loading="lazy" to ${count} images` }
    }
    case 'add_h1_tag': {
      if (/<h1[\s>]/i.test(html)) return { html, applied: 'H1 tag already exists' }
      const bodyOpen = '<body'
      const h1 = '\n    <h1>Ethics Medinova - PCD Pharma Franchise Company in India</h1>\n'
      return { html: html.replace(bodyOpen, bodyOpen + h1), applied: 'Added H1 tag after body opening' }
    }
    default:
      return { html, applied: 'Unknown fix ID' }
  }
}

export async function POST(request: Request) {
  try {
    const body: FixRequest = await request.json()
    const { url, fixes } = body

    if (!url || !fixes || !Array.isArray(fixes) || fixes.length === 0) {
      return NextResponse.json({ error: 'Missing url or fixes array' }, { status: 400 })
    }

    const htmlPath = resolveHtmlPath(url)
    if (!htmlPath) {
      return NextResponse.json({ error: 'Could not resolve HTML file path for this URL' }, { status: 404 })
    }

    let html = readFileSync(htmlPath, 'utf-8')
    const backupPath = htmlPath + '.bak.' + Date.now()
    writeFileSync(backupPath, html, 'utf-8')

    const results: { fixId: string; status: 'applied' | 'skipped' | 'error'; message: string }[] = []

    for (const fixId of fixes) {
      try {
        const { html: newHtml, applied } = applyFix(html, fixId, url)
        const changed = newHtml !== html
        html = newHtml
        results.push({ fixId, status: changed ? 'applied' : 'skipped', message: applied })
      } catch (err: any) {
        results.push({ fixId, status: 'error', message: err.message })
      }
    }

    writeFileSync(htmlPath, html, 'utf-8')

    const applied = results.filter(r => r.status === 'applied').length
    const skipped = results.filter(r => r.status === 'skipped').length
    const errors = results.filter(r => r.status === 'error').length

    return NextResponse.json({
      success: true,
      htmlPath,
      backupPath,
      summary: { applied, skipped, errors, total: fixes.length },
      results,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Fix failed' }, { status: 500 })
  }
}
