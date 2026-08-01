import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'
import { writeFile, readFile, mkdir } from 'fs/promises'
import path from 'path'

export const dynamic = 'force-dynamic'

const SITE_DIR = path.resolve(process.cwd(), '..', 'webfront')
const ADMIN_DIR = path.resolve(process.cwd(), 'public')
const WRAPPER_PATH = path.resolve(process.cwd(), 'homepage-wrapper.html')

const START_MARKER = '<!-- HOMEPAGE_CONTENT_START -->'
const END_MARKER = '<!-- HOMEPAGE_CONTENT_END -->'

async function ensureDir(dir: string) {
  try { await mkdir(dir, { recursive: true }) } catch {}
}

function mergeWithWrapper(wrapper: string, content: string): string {
  const startIdx = wrapper.indexOf(START_MARKER)
  const endIdx = wrapper.indexOf(END_MARKER)
  if (startIdx === -1 || endIdx === -1) {
    throw new Error('Content markers not found in wrapper. The wrapper file may be corrupted.')
  }
  const before = wrapper.substring(0, startIdx + START_MARKER.length)
  const after = wrapper.substring(endIdx)
  return before + '\n' + content + '\n' + after
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'settings:write')
    if (denied) return denied

    const { id } = await params
    const template = await prisma.homePageTemplate.findUnique({ where: { id: Number(id) } })
    if (!template) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // Deactivate all, activate this one
    await prisma.homePageTemplate.updateMany({ data: { isActive: false } })
    await prisma.homePageTemplate.update({ where: { id: Number(id) }, data: { isActive: true } })

    // Check if template is full-page HTML or content-only
    const isFullPage = template.htmlContent.trimStart().toLowerCase().startsWith('<!doctype') ||
                       template.htmlContent.trimStart().toLowerCase().startsWith('<html')

    let html: string
    if (isFullPage) {
      // Full page template - use as-is, but ensure markers exist for future content-only templates
      html = template.htmlContent
      if (!html.includes(START_MARKER)) {
        // Inject markers around the <main> content if possible
        const mainStart = html.indexOf('<main')
        const mainEnd = html.indexOf('</main>')
        if (mainStart !== -1 && mainEnd !== -1) {
          const closeTagEnd = html.indexOf('>', mainStart) + 1
          html = html.substring(0, closeTagEnd) + '\n' + START_MARKER + '\n' +
                 html.substring(closeTagEnd, mainEnd) + '\n' + END_MARKER + '\n' +
                 html.substring(mainEnd)
        }
      }
      // Update wrapper with this full page so future content-only templates can merge
      await writeFile(WRAPPER_PATH, html, 'utf-8')
    } else {
      // Content-only template - merge with wrapper
      let wrapper: string
      try {
        wrapper = await readFile(WRAPPER_PATH, 'utf-8')
      } catch {
        const currentIndex = await readFile(path.join(SITE_DIR, 'index.html'), 'utf-8')
        const sIdx = currentIndex.indexOf(START_MARKER)
        const eIdx = currentIndex.indexOf(END_MARKER)
        if (sIdx !== -1 && eIdx !== -1) {
          wrapper = currentIndex.substring(0, sIdx + START_MARKER.length) + '\n' + END_MARKER + currentIndex.substring(eIdx)
        } else {
          throw new Error('No wrapper found and no markers in current homepage. Import the current homepage first.')
        }
      }
      html = mergeWithWrapper(wrapper, template.htmlContent)
      await writeFile(WRAPPER_PATH, html, 'utf-8')
    }

    // Write merged HTML to all locations
    const targets = [
      path.join(SITE_DIR, 'index.html'),
      path.join(ADMIN_DIR, 'index.html'),
    ]

    for (const target of targets) {
      await ensureDir(path.dirname(target))
      await writeFile(target, html, 'utf-8')
    }

    await logAudit(session.userId, 'homepage_template.activate', 'homepage_template', String(id), `Activated template: ${template.name}`, getClientIp(request))

    return NextResponse.json({ success: true, name: template.name })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
