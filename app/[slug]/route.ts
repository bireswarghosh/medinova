import { prisma } from '@/lib/prisma'
import { MENU_SYNC_SCRIPT } from '@/lib/menu-sync'
import { CHAT_WIDGET_SCRIPT } from '@/lib/chat-widget'
import { LETS_TALK_MOBILE_CSS } from '@/lib/lets-talk-css'

export const dynamic = 'force-dynamic'

function noFallbackHamburgerScript(): string {
  let s = MENU_SYNC_SCRIPT
  s = s.replace(
    /\/\* ===== INJECT HAMBURGER BUTTON IF MISSING ===== \*\/[\s\S]*?headerBtn\.insertBefore\(ham, headerBtn\.firstChild\);\s*\}\s*\}\s*/,
    ''
  )
  s = s.replace(/fas fa-phone-alt/g, 'fas fa-phone')
  return s
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params

  const page = await prisma.page.findUnique({
    where: { slug },
    select: { content: true, isActive: true },
  })

  if (!page || !page.isActive) {
    return new Response('Page not found', { status: 404 })
  }

  let html = page.content
  if (html.includes('</body>') && !html.includes('renderBdThemesMenu')) {
    const syncScript = slug === 'ptr-pts-calculator' ? noFallbackHamburgerScript() : MENU_SYNC_SCRIPT
    html = html.replace('</body>', LETS_TALK_MOBILE_CSS + '\n' + syncScript + '\n' + CHAT_WIDGET_SCRIPT + '\n</body>')
  }

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  })
}
