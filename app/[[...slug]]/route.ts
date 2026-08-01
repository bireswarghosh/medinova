import { prisma } from '@/lib/prisma'
import { existsSync, readFileSync } from 'fs'
import { join } from 'path'
import { MENU_SYNC_SCRIPT } from '@/lib/menu-sync'
import { CHAT_WIDGET_SCRIPT } from '@/lib/chat-widget'
import { LETS_TALK_MOBILE_CSS } from '@/lib/lets-talk-css'
import { GLOBAL_HEADER_INNER } from '@/lib/global-header'
import { generateHeroHtml } from '@/lib/hero-slider'

const GRID_CSS = '<style>.container{width:100%;padding-right:15px;padding-left:15px;margin-right:auto;margin-left:auto}@media(min-width:576px){.container{max-width:540px}}@media(min-width:768px){.container{max-width:720px}}@media(min-width:992px){.container{max-width:960px}}@media(min-width:1200px){.container{max-width:1140px}}.row{display:flex;flex-wrap:wrap}.col-auto{flex:0 0 auto;width:auto;max-width:100%}.d-none{display:none!important}@media(min-width:992px){.d-lg-inline-block{display:inline-block!important}.d-lg-none{display:none!important}.d-lg-block{display:block!important}}.align-items-center{align-items:center!important}.justify-content-between{justify-content:space-between!important}.text-center{text-align:center!important}</style>'
const CARD_CSS = '<style>.service_box{background:#fff;border-radius:16px;box-shadow:0 4px 20px rgba(0,0,0,.08);border:1px solid rgba(0,0,0,.04);transition:all .35s ease}.service_box:hover{transform:translateY(-8px);box-shadow:0 12px 40px rgba(22,163,74,.15),0 0 30px rgba(22,163,74,.08)}.service_box .img_bx{position:relative;overflow:hidden;border-radius:12px}.service_box .img_bx img{transition:transform .4s ease}.service_box:hover .img_bx img{transform:scale(1.05)}</style>'
const POPUP_CSS = '<style>@media(max-width:767px){#productInfoPopup>div:last-child{width:94%!important}#productInfoPopup>div:last-child>div:last-child{flex-direction:column!important}#productInfoPopup>div:last-child>div:last-child>div{flex:none!important;width:100%!important;padding:28px 20px!important;border-radius:0!important}#productInfoPopup>div:last-child>div:last-child>div:first-child{border-radius:16px 16px 0 0!important}#productInfoPopup>div:last-child>div:last-child>div:last-child{border-radius:0 0 16px 16px!important}#productInfoPopup>div:last-child>div:last-child>div:last-child>form>div{flex-direction:column!important;gap:0!important}#productInfoPopup>div:last-child>div:last-child>div:last-child>form>div>div{flex:none!important;width:100%!important;margin-bottom:14px!important}#productInfoPopup input,#productInfoPopup textarea{font-size:16px!important}}</style>'

export const dynamic = 'force-dynamic'

function homeMenuSyncScript(): string {
  let s = MENU_SYNC_SCRIPT
  s = s.replace(
    /'<button class="floating-fab__option floating-fab__option--enquiry" onclick="openFabEnquiry\(\)">'\s*\+\s*'<i class="fas fa-envelope"><\/i> Enquiry'\s*\+\s*'<\/button>'\s*\+\s*/,
    ''
  )
  s = s.replace(
    /'<button type="submit" class="btn w-100 text-white fw-semibold" style="background:linear-gradient\(135deg,#7c3aed,#a78bfa\);padding:12px;border-radius:10px;border:none;font-size:15px;">Send Message<\/button>'\s*\+\s*/,
    ''
  )
  return s
}

const STATIC_EXTENSIONS = /\.(css|js|png|jpe?g|webp|gif|svg|woff2?|ttf|eot|ico|json|xml|txt|md|map|mp4|webm|pdf)$/i

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug?: string[] }> }
) {
  const { slug } = await params
  const slugStr = slug && slug.length > 0 ? slug.join('/') : 'index'

  if (STATIC_EXTENSIONS.test(slugStr)) {
    const publicPath = join(process.cwd(), 'public', slugStr)
    if (existsSync(publicPath)) {
      const content = readFileSync(publicPath)
      const ext = slugStr.split('.').pop()?.toLowerCase() || ''
      const mimeMap: Record<string, string> = {
        css: 'text/css', js: 'application/javascript', png: 'image/png',
        jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
        gif: 'image/gif', svg: 'image/svg+xml', woff2: 'font/woff2',
        woff: 'font/woff', ttf: 'font/ttf', eot: 'application/vnd.ms-fontobject',
        ico: 'image/x-icon', json: 'application/json', xml: 'application/xml',
        txt: 'text/plain', map: 'application/json', pdf: 'application/pdf',
      }
      return new Response(content, {
        headers: {
          'Content-Type': mimeMap[ext] || 'application/octet-stream',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      })
    }
  }

  const page = await prisma.page.findUnique({
    where: { slug: slugStr },
    select: { content: true, isActive: true },
  })

  if (!page || !page.isActive) {
    return new Response('Page not found', { status: 404 })
  }

  let html = page.content
  if (html.startsWith('{"content":')) {
    try {
      html = JSON.parse(html).content
    } catch {
      html = html.replace(/^\{"content":"/, '').replace(/"}$/, '')
      html = html.replace(/\\n/g, '\n').replace(/\\t/g, '\t')
      html = html.replace(/\\([\\"])/g, '$1')
    }
  }

  // Replace hero slider with managed section content (index page only)
  if (slugStr === 'index') {
    const heroSection = await prisma.homePageSection.findFirst({
      where: { slug: 'hero', isActive: true },
    })
    if (heroSection) {
      const heroRe = /<section\s+class="hero-slider-active-1"[\s\S]*?<\/section>/
      html = html.replace(heroRe, heroSection.content)
    }
  }

  const headerCSS = '<style>.th-header.header-layout1{position:fixed!important;top:0;left:0;width:100%;background:#fff!important;box-shadow:0 2px 10px rgba(0,0,0,.08);z-index:99999!important;isolation:isolate!important}body{padding-top:80px!important}.main-menu>ul>li>ul.sub-menu{z-index:999999!important}</style>'

  const syncScript = slugStr === 'index' ? homeMenuSyncScript() : MENU_SYNC_SCRIPT

  if (!html.includes('<body')) {
    // Bare content — wrap in full HTML document with header + footer
    html = '<!DOCTYPE html>\n<html lang="en">\n<head>\n' + GRID_CSS + '\n' + CARD_CSS + '\n' + POPUP_CSS + '\n' + headerCSS + '\n</head>\n<body>\n' + GLOBAL_HEADER_INNER + '\n' + html + '\n' + LETS_TALK_MOBILE_CSS + '\n' + syncScript + '\n' + CHAT_WIDGET_SCRIPT + '\n</body>\n</html>'
    return new Response(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    })
  }

  if (html.includes('</header>')) {
    html = html.replace(
      /(<body[^>]*>)\s*[\s\S]*?<\/header>/,
      (_, bodyTag) => bodyTag + GLOBAL_HEADER_INNER
    )
  } else {
    html = html.replace(
      /(<body[^>]*>)/,
      '$1' + GLOBAL_HEADER_INNER
    )
  }
  html = html.replace(/<\/header>\s*<main\s+class="main"\s+id="top">/, '</header>')
  html = html.replace(/<div\s+class="popup-search-box[^>]*>[\s\S]*?<\/div>\s*/i, '')
  html = html.replace(/<button[^>]*class="[^"]*simple-icon\s+searchBoxToggler[^>]*>[\s\S]*?<\/button>\s*/gi, '')
  html = html.replace('</head>', headerCSS + '\n</head>')
  if (html.includes('</head>')) {
    html = html.replace('</head>', GRID_CSS + '\n' + CARD_CSS + '\n' + POPUP_CSS + '\n</head>')
  }

  if (html.includes('</body>')) {
    html = html.replace(/<style>[\s\S]*?\.floating-fab[\s\S]*?<\/script>/, '')
      .replace('</body>', LETS_TALK_MOBILE_CSS + '\n' + syncScript + '\n' + CHAT_WIDGET_SCRIPT + '\n</body>')
  }

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  })
}
