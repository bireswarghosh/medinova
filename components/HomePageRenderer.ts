import { prisma } from '@/lib/prisma'

export async function buildHomePageHtml(page: { content: string }): Promise<string> {
  const sections = await prisma.homePageSection.findMany({
    where: { isActive: true },
    orderBy: { boxOrder: 'asc' },
  })
  const sectionHtml = sections.map(s => s.content).join('\n')

  let raw = page.content
  try { const j = JSON.parse(raw); raw = j.content || raw } catch {}

  // Find page-content wrapper and replace its inner content with section HTML
  const marker = '<div class="page-content">'
  const start = raw.indexOf(marker)
  if (start === -1) {
    // Fallback: return raw HTML with GLOBAL_HEADER_INNER injected
    const { GLOBAL_HEADER_INNER } = await import('@/lib/global-header')
    const { MENU_SYNC_SCRIPT } = await import('@/lib/menu-sync')
    return raw.replace(
      /(<body[^>]*>)\s*[\s\S]*?<\/header>/,
      (_, bodyTag) => bodyTag + GLOBAL_HEADER_INNER
    ).replace('</body>', MENU_SYNC_SCRIPT + '\n</body>')
  }

  // Find the matching closing </div> for page-content
  let depth = 0
  let pos = start
  const tagRe = /<(\/?div)(?:\s[^>]*)?>/gi
  let match
  while ((match = tagRe.exec(raw.substring(pos))) !== null) {
    if (match[1].startsWith('/')) {
      depth--
      if (depth === 0) {
        const contentStart = start + marker.length
        const contentEnd = pos + match.index
        return raw.substring(0, contentStart) + '\n' + sectionHtml + '\n' + raw.substring(contentEnd)
      }
    } else {
      depth++
    }
  }

  // Fallback: append sections before </body>
  return raw.replace('</body>', sectionHtml + '\n</body>')
}
