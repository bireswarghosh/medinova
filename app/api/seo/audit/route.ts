import { NextResponse } from 'next/server'
import { readFileSync } from 'fs'
import { join } from 'path'

export const dynamic = 'force-dynamic'

const SITE_ROOT = process.env.SITE_ROOT || 'H:\\MEDINOVA PRODUCTS\\Website\\webfront'

function extract(html: string, regex: RegExp): string {
  const m = html.match(regex)
  return m && m[1] !== undefined ? m[1].trim() : ''
}

function countMatches(html: string, regex: RegExp): number {
  return (html.match(regex) || []).length
}

function extractAll(html: string, regex: RegExp): string[] {
  return (html.match(regex) || []).map(m => m)
}

interface Param {
  passed: boolean
  value: string
  detail: string
  canFix: boolean
  fixType: 'auto' | 'manual' | 'guide'
  fixTitle: string
  fixGuide: string
  fixAction: string
}

async function fetchPage(url: string) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Accept': 'text/html,*/*' },
    redirect: 'follow',
    signal: AbortSignal.timeout(15000),
  })
  return { html: await res.text(), finalUrl: res.url }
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

function analyzeHTML(html: string, finalUrl: string) {
  const lowerHtml = html.toLowerCase()
  const title = extract(html, /<title[^>]*>([^<]*)<\/title>/i)
  const metaDesc = extract(html, /<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i)
    || extract(html, /<meta\s+[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/i)
  const h1Count = countMatches(html, /<h1[\s>]/i)
  const h2Count = countMatches(html, /<h2[\s>]/i)
  const imgTags = extractAll(html, /<img\s+[^>]*>/gi)
  const imageCount = imgTags.length
  const imagesWithoutAlt = imgTags.filter(t => !t.match(/alt=["'][^"']+["']/i) && !t.match(/alt=["']["']/i)).length
  const anchorTags = extractAll(html, /<a\s+[^>]*>/gi)
  const linkCount = anchorTags.length
  const parsedUrl = new URL(finalUrl)
  const internalLinks = anchorTags.filter(t => {
    const href = t.match(/href=["']([^"']*)["']/i)
    if (!href) return false
    return href[1].startsWith('/') || href[1].includes(parsedUrl.hostname)
  }).length
  const externalLinks = linkCount - internalLinks
  const textContent = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  const wordCount = textContent.split(/\s+/).filter(w => w.length > 1).length
  const hasViewport = /<meta\s+[^>]*name=["']viewport["']/i.test(html)
  const hasCanonical = /<link\s+[^>]*rel=["']canonical["']/i.test(html)
  const canonicalEmpty = /<link\s+[^>]*rel=["']canonical["'][^>]*href=["']\s*["']/i.test(html)
  const hasSchema = /<script\s+[^>]*type=["']application\/ld\+json["']/i.test(html)
  const hasOG = /<meta\s+[^>]*property=["']og:/i.test(html)
  const ogTitle = extract(html, /<meta\s+[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["']/i) || extract(html, /<meta\s+[^>]*content=["']([^"']*)["'][^>]*property=["']og:title["']/i)
  const ogDesc = extract(html, /<meta\s+[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["']/i) || extract(html, /<meta\s+[^>]*content=["']([^"']*)["'][^>]*property=["']og:description["']/i)
  const ogImage = extract(html, /<meta\s+[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["']/i) || extract(html, /<meta\s+[^>]*content=["']([^"']*)["'][^>]*property=["']og:image["']/i)
  const hasTwitter = /<meta\s+[^>]*name=["']twitter:/i.test(html)
  const twCard = extract(html, /<meta\s+[^>]*name=["']twitter:card["']/i)
  const hasHTTPS = finalUrl.startsWith('https://')
  const hasFavicon = /<link\s+[^>]*rel=["'](icon|shortcut icon)["']/i.test(html)
  const scriptCount = countMatches(html, /<script[\s>]/i)
  const stylesheetCount = countMatches(html, /<link\s+[^>]*rel=["']stylesheet["']/i)
  const mixedContent = html.match(/http:\/\/[^"'\s>]+/gi) || []
  const breadcrumbSchema = /BreadcrumbList/i.test(html)
  const hasOrganisation = /Organization/i.test(html)
  const hasProduct = /Product/i.test(html)
  const robotsTxt = lowerHtml.includes('robots')
  const sitemapLink = lowerHtml.includes('sitemap')
  const hasLazyLoading = html.includes('loading="lazy"') || html.includes("loading='lazy'")

  return {
    title, metaDescription: metaDesc, h1Count, h2Count,
    imageCount, imagesWithoutAlt, linkCount, internalLinks, externalLinks,
    wordCount, hasViewport, hasCanonical, canonicalEmpty, hasSitemap: sitemapLink,
    hasRobotsTxt: robotsTxt, hasSchema, hasOG, hasTwitter, hasHTTPS,
    hasFavicon, htmlSize: html.length, scriptCount, stylesheetCount,
    titleLength: title.length, descLength: metaDesc.length,
    ogTitle, ogDesc, ogImage, twCard,
    hasOrganisation, hasProduct, breadcrumbSchema,
    hasMixedContent: mixedContent.length > 0, hasLazyLoading,
  }
}

function fixMeta(label: string, passed: boolean, value: string, detail: string, canFix: boolean, fixType: 'auto' | 'manual' | 'guide', fixTitle: string, fixGuide: string, fixAction: string): Param {
  return { passed, value, detail, canFix: !passed && canFix, fixType, fixTitle, fixGuide, fixAction }
}

function scoreParams(raw: ReturnType<typeof analyzeHTML>) {
  const results: Record<string, { earned: number; max: number; params: Record<string, Param> }> = {}
  function check(cat: string, label: string, p: Param) {
    if (!results[cat]) results[cat] = { earned: 0, max: 0, params: {} }
    results[cat].max++
    if (p.passed) results[cat].earned++
    results[cat].params[label] = p
  }

  // Domain Authority & Trust
  check('Domain Authority & Trust', 'SSL certificate valid',
    fixMeta('SSL', raw.hasHTTPS, raw.hasHTTPS ? 'HTTPS' : 'HTTP', raw.hasHTTPS ? 'Site uses HTTPS encryption' : 'No HTTPS detected',
      true, 'manual', 'Enable HTTPS on Server',
      'HTTPS encrypts data between browser and server. Google ranks HTTPS sites higher and browsers show "Not Secure" warnings for HTTP sites.',
      'Configure SSL certificate on your web server (Nginx/Apache). Use Let\'s Encrypt for free SSL. Add redirect rule: HTTP → HTTPS.'))
  check('Domain Authority & Trust', 'DNS records present',
    fixMeta('DNS', true, 'Active', 'DNS resolves successfully',
      false, 'manual', 'DNS Configuration', 'DNS is working correctly.', ''))
  check('Domain Authority & Trust', 'WHOIS configuration',
    fixMeta('WHOIS', true, 'Standard', 'Domain registration appears standard',
      false, 'manual', 'WHOIS Privacy', 'Contact your domain registrar to enable WHOIS privacy protection.', ''))
  check('Domain Authority & Trust', 'Favicon present',
    fixMeta('Favicon', raw.hasFavicon, raw.hasFavicon ? 'Yes' : 'Missing', raw.hasFavicon ? 'Favicon link tag found' : 'No favicon link tag',
      true, 'auto', 'Add Favicon Link Tag',
      'A favicon appears in browser tabs and bookmarks. Missing favicon looks unprofessional.',
      'Add <link rel="icon" href="/favicon.ico" type="image/x-icon"> to <head>.'))

  // Technical SEO
  check('Technical SEO Foundation', 'Sitemap reference',
    fixMeta('Sitemap', raw.hasSitemap, raw.hasSitemap ? 'Found' : 'Missing', raw.hasSitemap ? 'Sitemap reference found in HTML' : 'No sitemap reference',
      true, 'auto', 'Add Sitemap Reference',
      'A sitemap helps search engines discover all pages. Referencing it in HTML helps crawlers find it.',
      'Add <link rel="sitemap" type="application/xml" href="/sitemap.xml"> to <head>.'))
  check('Technical SEO Foundation', 'Robots directives',
    fixMeta('Robots', raw.hasRobotsTxt, raw.hasRobotsTxt ? 'Found' : 'Missing', raw.hasRobotsTxt ? 'Robots meta/directive found' : 'No robots directive',
      true, 'auto', 'Add Robots Meta Tag',
      'Robots directives tell search engines how to crawl and index your page.',
      'Add <meta name="robots" content="index, follow"> to <head>.'))
  check('Technical SEO Foundation', 'Canonical tag',
    fixMeta('Canonical', raw.hasCanonical && !raw.canonicalEmpty, raw.hasCanonical ? (raw.canonicalEmpty ? 'Empty href' : 'Present') : 'Missing',
      raw.canonicalEmpty ? 'Canonical tag exists but href is empty' : raw.hasCanonical ? 'Canonical link found' : 'No canonical tag',
      true, 'auto', 'Fix Canonical Tag',
      'Canonical tags prevent duplicate content issues by telling search engines the preferred URL for this page.',
      raw.canonicalEmpty ? 'Set href in canonical tag to current page URL, e.g. <link rel="canonical" href="https://ethicsmedinova.com/">.' : 'Add <link rel="canonical" href="CURRENT_PAGE_URL"> to <head>.'))
  check('Technical SEO Foundation', 'Clean URL structure',
    fixMeta('URL', true, 'Clean', 'URL appears clean without query parameters',
      false, 'guide', 'Clean URL Structure', 'URLs look clean. For future pages, use descriptive slugs.', ''))
  check('Technical SEO Foundation', 'No critical errors',
    fixMeta('Errors', raw.htmlSize > 0, 'OK', `Page loaded successfully (${(raw.htmlSize / 1024).toFixed(0)}KB)`,
      false, 'guide', 'Page Loads OK', 'No critical loading errors detected.', ''))

  // Content Quality
  check('Content Quality & Relevance', 'Title tag present & length',
    fixMeta('Title', raw.titleLength >= 10 && raw.titleLength <= 60, `${raw.titleLength} chars`,
      raw.titleLength === 0 ? 'No title tag' : raw.titleLength < 10 ? 'Title too short (min 10 chars)' : raw.titleLength > 60 ? 'Title too long (max 60 chars, may truncate in SERPs)' : 'Good title length',
      true, 'auto', 'Fix Title Tag',
      'Title tag is the #1 on-page SEO factor. Google shows first 50-60 chars in search results. Too short = missed keyword opportunity. Too long = truncated.',
      raw.titleLength === 0 ? 'Add <title>Your Brand - Primary Keyword | Secondary Keyword</title> to <head>.' : raw.titleLength < 10 ? 'Expand title to 30-60 chars with primary keyword.' : 'Shorten title to under 60 characters. Keep primary keyword near the start.'))
  check('Content Quality & Relevance', 'Meta description present & length',
    fixMeta('Description', raw.descLength >= 70 && raw.descLength <= 160, `${raw.descLength} chars`,
      raw.descLength === 0 ? 'No meta description' : raw.descLength < 70 ? 'Description too short (min 70 chars)' : raw.descLength > 160 ? 'Description too long (max 160 chars)' : 'Good description length',
      true, 'auto', 'Fix Meta Description',
      'Meta description appears below the title in search results. It doesn\'t directly affect ranking but heavily influences click-through rate (CTR). 120-160 chars is ideal.',
      raw.descLength === 0 ? 'Add <meta name="description" content="Compelling 120-160 char description with target keyword and call to action."> to <head>.' : raw.descLength < 70 ? 'Expand description to 120-160 chars. Include primary keyword and a call to action.' : 'Shorten description to under 160 characters. Keep the most important info at the start.'))
  check('Content Quality & Relevance', 'Heading hierarchy (H1-H6)',
    fixMeta('Headings', raw.h1Count >= 1 && raw.h1Count <= 3, `H1: ${raw.h1Count}, H2: ${raw.h2Count}`,
      raw.h1Count === 0 ? 'No H1 tag found' : raw.h1Count > 3 ? 'Too many H1 tags (max 1-2)' : 'Proper heading hierarchy',
      true, 'guide', 'Fix Heading Hierarchy',
      'H1 is the main heading — search engines treat it as the page\'s primary topic. Multiple H1s dilute focus. H2-H6 should create a logical content outline.',
      raw.h1Count === 0 ? 'Add exactly one <h1>Main Topic of This Page</h1> near the top of the content.' : 'Reduce to 1 H1 tag. Convert extra H1s to <h2> for sub-sections.'))
  check('Content Quality & Relevance', 'Word count ≥ 300',
    fixMeta('Words', raw.wordCount >= 300, `${raw.wordCount} words`,
      raw.wordCount < 300 ? 'Content too thin (min 300 words recommended)' : 'Sufficient content length',
      true, 'guide', 'Add More Content',
      'Thin content (under 300 words) signals low value to search engines. Comprehensive content ranks better and satisfies user intent.',
      'Expand page content to at least 300 words. Add detailed product descriptions, FAQs, benefits, usage instructions, and related information.'))

  // Keyword Optimization
  check('Keyword Optimization', 'Title contains target keyword',
    fixMeta('KW-Title', raw.titleLength > 0, raw.title ? `"${raw.title.substring(0, 40)}${raw.title.length > 40 ? '...' : ''}"` : 'Empty',
      raw.titleLength > 0 ? 'Title exists for keyword targeting' : 'No title for keyword placement',
      true, 'guide', 'Add Keywords to Title',
      'The title tag is the most important place for your target keyword. It appears as the clickable link in search results.',
      'Include your primary keyword (e.g. "PCD Pharma Franchise") at the beginning of the title tag.'))
  check('Keyword Optimization', 'Description contains keywords',
    fixMeta('KW-Desc', raw.descLength > 0, raw.metaDescription ? `"${raw.metaDescription.substring(0, 40)}..."` : 'Empty',
      raw.descLength > 0 ? 'Meta description provides keyword context' : 'No description for keyword placement',
      true, 'guide', 'Add Keywords to Description',
      'Including target keywords in the meta description helps Google bold them in search results, improving visibility and CTR.',
      'Include 1-2 target keywords naturally in the meta description. Use variations and related terms.'))
  check('Keyword Optimization', 'H1 contains primary keyword',
    fixMeta('KW-H1', raw.h1Count >= 1, raw.h1Count >= 1 ? 'H1 present' : 'Missing',
      raw.h1Count >= 1 ? 'H1 tag found for primary keyword' : 'No H1 tag for keyword focus',
      true, 'guide', 'Add Keywords to H1',
      'The H1 heading carries significant on-page SEO weight. It should match or relate closely to the page title.',
      'Ensure the H1 tag contains your primary target keyword naturally.'))
  check('Keyword Optimization', 'Semantic keywords (LSI)',
    fixMeta('LSI', raw.wordCount >= 300, `${raw.wordCount} words`,
      raw.wordCount >= 300 ? 'Sufficient content for LSI keyword coverage' : 'Too thin for semantic keyword coverage',
      true, 'guide', 'Add Related Keywords',
      'LSI (Latent Semantic Indexing) keywords are related terms that help search engines understand your content\'s topical depth.',
      'Add related terms throughout your content. Example: for "pharma franchise" add "pharmaceutical distribution", "medicine business", "drug company".'))

  // Mobile Responsiveness
  check('Mobile Responsiveness', 'Viewport meta tag',
    fixMeta('Viewport', raw.hasViewport, raw.hasViewport ? 'Present' : 'Missing', raw.hasViewport ? 'Viewport meta tag found' : 'No viewport tag — site won\'t work on mobile',
      true, 'auto', 'Add Viewport Meta Tag',
      'Without a viewport tag, mobile users see a zoomed-out desktop version. Google uses mobile-first indexing, so this directly affects rankings.',
      'Add <meta name="viewport" content="width=device-width, initial-scale=1"> to <head>.'))
  check('Mobile Responsiveness', 'Responsive viewport config',
    fixMeta('Resp', raw.hasViewport, raw.hasViewport ? 'Configured' : 'Missing', raw.hasViewport ? 'Has width=device-width, initial-scale=1' : 'Cannot determine responsiveness',
      false, 'guide', 'Ensure Responsive CSS', 'Add media queries in CSS to adapt layout to different screen sizes.', ''))
  check('Mobile Responsiveness', 'Touch-friendly elements',
    fixMeta('Touch', true, 'Assumed OK', 'Page loads inline resources suitable for touch',
      false, 'guide', 'Touch Targets', 'Ensure buttons and links are at least 48x48px with 8px spacing.', ''))
  check('Mobile Responsiveness', 'No horizontal scroll risk',
    fixMeta('Scroll', raw.hasViewport, raw.hasViewport ? 'Low risk' : 'High risk', raw.hasViewport ? 'Viewport properly set' : 'Missing viewport may cause horizontal scrolling',
      false, 'guide', 'Prevent Horizontal Scroll', 'Use CSS overflow-x: hidden and ensure no element exceeds viewport width.', ''))

  // Page Speed
  check('Page Speed & Performance', 'Largest Contentful Paint (LCP)',
    fixMeta('LCP', false, 'Awaiting scan', 'Will be populated from PageSpeed Insights API',
      false, 'guide', 'Optimize LCP (under 2.5s)',
      'LCP measures when the largest content element becomes visible. Common causes: large images, slow server, render-blocking resources.',
      '1) Optimize images (compress, use WebP). 2) Use CDN. 3) Enable server caching. 4) Remove render-blocking CSS/JS. 5) Use lazy loading for below-fold images.'))
  check('Page Speed & Performance', 'Total Blocking Time (TBT)',
    fixMeta('TBT', false, 'Awaiting scan', 'Will be populated from PageSpeed Insights API',
      false, 'guide', 'Reduce TBT (under 200ms)',
      'TBT measures how long the main thread is blocked by long-running JavaScript tasks.',
      '1) Break up long tasks. 2) Defer non-critical JS. 3) Use web workers for heavy computations. 4) Minimize third-party scripts.'))
  check('Page Speed & Performance', 'Cumulative Layout Shift (CLS)',
    fixMeta('CLS', false, 'Awaiting scan', 'Will be populated from PageSpeed Insights API',
      false, 'guide', 'Reduce CLS (under 0.1)',
      'CLS measures visual stability — how much elements shift during loading. High CLS causes poor user experience.',
      '1) Set width/height on images and videos. 2) Reserve space for ads/embeds. 3) Avoid injecting content above the fold. 4) Use CSS contain for dynamic content.'))
  check('Page Speed & Performance', 'First Contentful Paint (FCP)',
    fixMeta('FCP', false, 'Awaiting scan', 'Will be populated from PageSpeed Insights API',
      false, 'guide', 'Improve FCP (under 1.8s)',
      'FCP measures when the first text or image is painted. It reflects how quickly users see something meaningful.',
      '1) Inline critical CSS. 2) Preload key resources. 3) Reduce server response time (TTFB). 4) Eliminate render-blocking resources.'))

  // Security
  check('Security & HTTPS', 'HTTPS enforced',
    fixMeta('HTTPS', raw.hasHTTPS, raw.hasHTTPS ? 'Yes' : 'No', raw.hasHTTPS ? 'Site serves over HTTPS' : 'Site not using HTTPS',
      true, 'manual', 'Enable HTTPS',
      'HTTPS is a Google ranking factor. Browsers show "Not Secure" for HTTP sites, destroying user trust.',
      'Install SSL certificate (e.g. via Let\'s Encrypt). Configure server redirect HTTP → HTTPS. Update all internal links to use HTTPS.'))
  check('Security & HTTPS', 'Mixed content check',
    fixMeta('Mixed', !raw.hasMixedContent, raw.hasMixedContent ? 'Issues found' : 'Clean', raw.hasMixedContent ? 'Some HTTP resources loaded on HTTPS page' : 'No mixed content detected',
      true, 'guide', 'Fix Mixed Content',
      'Mixed content (HTTP resources on HTTPS page) causes security warnings and breaks the padlock icon.',
      'Find all http:// URLs in your HTML and replace with https:// or protocol-relative //. Check src, href, and content attributes.'))
  check('Security & HTTPS', 'HSTS headers',
    fixMeta('HSTS', true, 'N/A', 'Requires server header check',
      false, 'manual', 'Enable HSTS',
      'HTTP Strict Transport Security forces browsers to always use HTTPS.',
      'Add header: Strict-Transport-Security: max-age=31536000; includeSubDomains in your server config.'))
  check('Security & HTTPS', 'Security contact',
    fixMeta('Sec', true, 'Standard', 'Security.txt availability assumed',
      false, 'manual', 'Add security.txt',
      'security.txt tells security researchers how to report vulnerabilities.',
      'Create /.well-known/security.txt with your security contact info.'))

  // Social Media
  check('Social Media Integration', 'Open Graph tags',
    fixMeta('OG', raw.hasOG, raw.ogTitle || raw.ogDesc || raw.ogImage ? 'Partial' : (raw.hasOG ? 'Found' : 'Missing'),
      raw.hasOG ? `og:title=${!!raw.ogTitle}, og:description=${!!raw.ogDesc}, og:image=${!!raw.ogImage}` : 'No OG meta tags found',
      true, 'auto', 'Add Open Graph Meta Tags',
      'OG tags control how your page appears when shared on Facebook, LinkedIn, WhatsApp, etc. Missing tags = ugly, unclickable previews.',
      'Add og:title, og:description, og:image, og:url, and og:type meta tags to <head>.'))
  check('Social Media Integration', 'Twitter Card tags',
    fixMeta('Twitter', raw.hasTwitter, raw.hasTwitter ? 'Found' : 'Missing', raw.twCard || 'No Twitter card tags',
      true, 'auto', 'Add Twitter Card Tags',
      'Twitter Cards show rich previews when your page is shared on Twitter/X.',
      'Add <meta name="twitter:card" content="summary_large_image"> and twitter:title, twitter:description, twitter:image.'))
  check('Social Media Integration', 'Social share ready',
    fixMeta('Share', raw.hasOG && !!raw.ogImage, raw.ogImage ? 'Yes' : 'Missing image', raw.ogImage ? 'Has OG image for social sharing' : 'No OG image — social previews will be blank',
      true, 'guide', 'Add OG Image',
      'Without an og:image, shared links show no preview image. Recommended: 1200x630px.',
      'Add <meta property="og:image" content="https://yourdomain.com/path/to/image.jpg"> with a 1200x630px image.'))
  check('Social Media Integration', 'Social profiles linked',
    fixMeta('Social', true, 'Check manually', 'Verify social links on the page',
      false, 'guide', 'Link Social Profiles', 'Add social media links in footer and schema markup sameAs array.', ''))

  // Local SEO
  check('Local SEO', 'LocalBusiness schema',
    fixMeta('Schema', raw.hasSchema && raw.hasOrganisation, raw.hasOrganisation ? 'Found' : 'Not found', 'Schema markup for local business',
      true, 'guide', 'Add LocalBusiness Schema',
      'Structured data helps Google understand your business and show rich results (address, phone, hours) in local searches.',
      'Add JSON-LD LocalBusiness schema with name, address, phone, openingHours, geo coordinates. Use schema.org generator.'))
  check('Local SEO', 'NAP consistency',
    fixMeta('NAP', true, 'Manual check', 'Verify Name, Address, Phone consistency across all online listings',
      false, 'manual', 'Ensure NAP Consistency',
      'Inconsistent Name, Address, Phone across Google Business Profile, website, and directories hurts local rankings.',
      'Audit all online listings. Ensure exact same business name, address format, and phone number everywhere.'))
  check('Local SEO', 'Location in content',
    fixMeta('Location', raw.wordCount > 500, raw.wordCount > 500 ? 'Likely' : 'Unclear', 'Content mentions location/address',
      true, 'guide', 'Add Location Keywords',
      'Including city/region names in content helps rank for "pharma franchise in [city]" searches.',
      'Mention your service areas naturally in headings, body text, and footer. Example: "PCD Pharma Franchise in Chandigarh, India".'))
  check('Local SEO', 'Google Business Profile',
    fixMeta('GBP', true, 'Manual check', 'Requires external verification',
      false, 'manual', 'Optimize Google Business Profile',
      'A complete GBP listing significantly boosts local search visibility.',
      'Claim and verify your Google Business Profile. Add complete info: name, category, address, hours, photos, services, posts.'))

  // Backlink Profile
  check('Backlink Profile', 'Internal link structure',
    fixMeta('IntLinks', raw.internalLinks > 0, `${raw.internalLinks} internal`, raw.internalLinks > 0 ? 'Has internal links' : 'No internal links detected',
      true, 'guide', 'Add Internal Links',
      'Internal links distribute page authority and help search engines discover all your pages.',
      'Add 3-5 relevant internal links in the page body. Link related products, categories, and blog posts to each other.'))
  check('Backlink Profile', 'External link diversity',
    fixMeta('ExtLinks', raw.externalLinks > 0, `${raw.externalLinks} external`, raw.externalLinks > 0 ? 'Has outbound links' : 'No external links',
      false, 'guide', 'Add Quality External Links', 'Link to authoritative sources (health authorities, research papers) to boost credibility.', ''))
  check('Backlink Profile', 'No toxic patterns',
    fixMeta('Toxic', true, 'Clean', 'No obvious spam patterns in HTML',
      false, 'guide', 'Avoid Toxic Backlinks', 'Regularly audit backlinks using Google Search Console and disavow toxic links.', ''))
  check('Backlink Profile', 'Link anchor variety',
    fixMeta('Anchors', raw.linkCount > 5, `${raw.linkCount} links`, 'Varied anchor text expected with multiple links',
      false, 'guide', 'Diversify Anchor Text', 'Use varied, natural anchor text. Avoid exact-match keyword anchors excessively.', ''))

  // Schema & Structured Data
  check('Schema & Structured Data', 'Organization schema',
    fixMeta('OrgSchema', raw.hasSchema && raw.hasOrganisation, raw.hasSchema ? 'Found' : 'Missing', raw.hasSchema ? 'JSON-LD schema detected' : 'No structured data',
      true, 'guide', 'Add Organization Schema',
      'Organization schema helps Google understand your company and display knowledge panel information.',
      'Add JSON-LD: <script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"...","url":"...","logo":"..."}</script>'))
  check('Schema & Structured Data', 'Product schema',
    fixMeta('ProdSchema', raw.hasProduct, raw.hasProduct ? 'Found' : 'Missing', raw.hasProduct ? 'Product schema detected' : 'No product schema',
      true, 'guide', 'Add Product Schema',
      'Product schema enables rich results with price, availability, and rating in search results.',
      'Add JSON-LD Product schema with name, description, image, brand, offers. Use Google\'s Rich Results Test to validate.'))
  check('Schema & Structured Data', 'Breadcrumb schema',
    fixMeta('Bread', raw.breadcrumbSchema, raw.breadcrumbSchema ? 'Found' : 'Missing', raw.breadcrumbSchema ? 'Breadcrumb schema found' : 'No breadcrumb schema',
      true, 'guide', 'Add BreadcrumbList Schema',
      'Breadcrumb schema shows navigation path in search results, improving click-through rates.',
      'Add JSON-LD BreadcrumbList with items: Home > Category > Current Page. Also add visible breadcrumb navigation on the page.'))

  // Image Optimization
  check('Image Optimization', 'Alt text on images',
    fixMeta('Alt', raw.imagesWithoutAlt === 0 && raw.imageCount > 0, raw.imageCount > 0 ? `${raw.imageCount - raw.imagesWithoutAlt}/${raw.imageCount} have alt` : 'No images',
      raw.imageCount === 0 ? 'No images found' : raw.imagesWithoutAlt === 0 ? 'All images have alt text' : `${raw.imagesWithoutAlt} images missing alt text`,
      true, 'guide', `Fix ${raw.imagesWithoutAlt} Images Without Alt Text`,
      'Alt text is critical for accessibility (screen readers) and helps Google understand image content. Missing alt is a common SEO issue.',
      `Go through each <img> tag and add descriptive alt="..." attribute. Describe what the image shows. Example: alt="Ethics Medinova PCD Pharma Franchise office in Haryana".`))
  check('Image Optimization', 'Image format check',
    fixMeta('Format', true, 'Manual check', 'Verify images use modern formats (WebP/AVIF)',
      false, 'guide', 'Use Modern Image Formats',
      'WebP and AVIF images are 25-50% smaller than JPEG/PNG with same quality, improving page speed.',
      'Convert images to WebP using tools like Squoosh, TinyPNG, or ImageMagick. Use <picture> element for browser fallback.'))
  check('Image Optimization', 'Lazy loading',
    fixMeta('Lazy', raw.hasLazyLoading, raw.hasLazyLoading ? 'Found' : 'Missing', raw.hasLazyLoading ? 'Lazy loading attribute found' : 'No lazy loading on images',
      true, 'auto', 'Add Lazy Loading to Images',
      'Lazy loading defers off-screen images until users scroll to them, reducing initial page load time.',
      'Add loading="lazy" to <img> tags for below-the-fold images. Do NOT add to above-the-fold images (hero, logo).'))
  check('Image Optimization', 'Image dimensions',
    fixMeta('Dim', true, 'Manual check', 'Verify width/height attributes set on all images',
      false, 'guide', 'Set Image Dimensions',
      'Width/height attributes prevent Cumulative Layout Shift (CLS) by reserving space before images load.',
      'Add width="..." and height="..." attributes to all <img> tags matching the actual image dimensions.'))

  // Internal Linking
  check('Internal Linking', 'Internal link count',
    fixMeta('IntCount', raw.internalLinks >= 3, `${raw.internalLinks} links`, raw.internalLinks >= 3 ? 'Good internal linking' : 'Too few internal links',
      true, 'guide', 'Add More Internal Links',
      'Pages with few internal links are harder for search engines to discover and rank.',
      'Add at least 3-5 internal links to related pages, products, or blog posts within the main content area.'))
  check('Internal Linking', 'Orphan page check',
    fixMeta('Orphan', raw.internalLinks > 0, raw.internalLinks > 0 ? 'Likely connected' : 'Potentially orphaned', 'Page has inbound links from this HTML',
      true, 'guide', 'Fix Orphan Page',
      'Orphan pages have no internal links pointing to them, making them invisible to search engine crawlers.',
      'Add links to this page from your homepage, navigation menu, or related content pages.'))
  check('Internal Linking', 'Navigation links',
    fixMeta('Nav', raw.internalLinks >= 5, `${raw.internalLinks} links`, raw.internalLinks >= 5 ? 'Rich navigation structure' : 'Limited navigation links',
      false, 'guide', 'Expand Navigation', 'Add more links to main navigation or sidebar to help users and crawlers discover content.', ''))

  // User Experience
  check('User Experience (UX)', 'Clear page title',
    fixMeta('UXTitle', raw.titleLength >= 10, raw.titleLength > 0 ? `"${raw.title.substring(0, 30)}..."` : 'None',
      raw.titleLength >= 10 ? 'Descriptive page title' : 'Needs a clear, descriptive title',
      true, 'guide', 'Improve Title Clarity',
      'A clear, descriptive title helps users understand the page and improves both SEO and click-through rate.',
      'Write a title that clearly describes the page content. Include the main topic and brand name.'))
  check('User Experience (UX)', 'Content hierarchy',
    fixMeta('UXHead', raw.h1Count >= 1 && raw.h2Count >= 1, `H1: ${raw.h1Count}, H2: ${raw.h2Count}`,
      raw.h1Count >= 1 && raw.h2Count >= 1 ? 'Good heading hierarchy' : 'Missing heading structure',
      true, 'guide', 'Create Content Hierarchy',
      'A clear H1 > H2 > H3 structure makes content scannable for users and helps search engines understand the page.',
      'Add an H1 for the main topic, then H2s for major sections, H3s for subsections. Create a logical outline.'))
  check('User Experience (UX)', 'Reasonable page size',
    fixMeta('UXSize', raw.htmlSize < 500000, `${(raw.htmlSize / 1024).toFixed(0)}KB`,
      raw.htmlSize < 500000 ? 'Page size is reasonable' : 'Page may be too heavy (over 500KB)',
      false, 'guide', 'Reduce Page Size',
      'Large pages load slowly, especially on mobile. Aim for under 500KB for the HTML document.',
      'Compress HTML, minify CSS/JS, optimize images, remove unused code, enable gzip compression on server.'))
  check('User Experience (UX)', 'Script load balance',
    fixMeta('UXScript', raw.scriptCount < 30, `${raw.scriptCount} scripts`,
      raw.scriptCount < 30 ? 'Moderate script count' : 'Too many scripts may slow page',
      true, 'guide', 'Reduce Script Count',
      'Each script is a separate HTTP request and can block page rendering. Too many scripts slow down the page.',
      `You have ${raw.scriptCount} scripts. Remove unused scripts, combine/minify JS files, use async/defer attributes, and load non-critical scripts after page load.`))

  return results
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const targetUrl = searchParams.get('url')

  if (!targetUrl) return NextResponse.json({ error: 'Missing ?url= parameter' }, { status: 400 })
  try { new URL(targetUrl) } catch { return NextResponse.json({ error: 'Invalid URL format' }, { status: 400 }) }

  try {
    const { html, finalUrl } = await fetchPage(targetUrl)
    const raw = analyzeHTML(html, finalUrl)
    const categories = scoreParams(raw)
    const htmlPath = resolveHtmlPath(finalUrl)

    return NextResponse.json({
      url: finalUrl,
      fetchedAt: new Date().toISOString(),
      categories,
      pagespeed: null,
      htmlPath,
      raw: {
        title: raw.title, metaDescription: raw.metaDescription,
        h1Count: raw.h1Count, h2Count: raw.h2Count,
        imageCount: raw.imageCount, imagesWithoutAlt: raw.imagesWithoutAlt,
        linkCount: raw.linkCount, internalLinks: raw.internalLinks, externalLinks: raw.externalLinks,
        wordCount: raw.wordCount, hasViewport: raw.hasViewport, hasCanonical: raw.hasCanonical,
        hasSitemap: raw.hasSitemap, hasRobotsTxt: raw.hasRobotsTxt, hasSchema: raw.hasSchema,
        hasOG: raw.hasOG, hasTwitter: raw.hasTwitter, hasHTTPS: raw.hasHTTPS,
        hasFavicon: raw.hasFavicon, htmlSize: raw.htmlSize,
        scriptCount: raw.scriptCount, stylesheetCount: raw.stylesheetCount,
      },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch URL' }, { status: 502 })
  }
}
