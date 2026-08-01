import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

const action = process.argv[2] || 'inspect'
const slug = process.argv[3] || 'ptr-pts-calculator'

const OPEN_RE = /<button[^>]*class="th-menu-toggle d-block d-lg-none"[^>]*>[\s\S]*?<\/button>/

async function main() {
  if (action === 'scan') {
    const pages = await prisma.page.findMany({ select: { slug: true, content: true } })
    const hits: string[] = []
    for (const p of pages) {
      if (OPEN_RE.test(p.content)) hits.push(p.slug)
    }
    console.log('Pages with th-menu-toggle d-block d-lg-none:', hits.length)
    hits.forEach((h) => console.log('  - ' + h))
    return
  }

  const page = await prisma.page.findUnique({ where: { slug }, select: { content: true } })
  if (!page) { console.log('page not found'); return }

  const m = OPEN_RE.exec(page.content)
  if (!m) { console.log('button not found in content'); return }
  const idx = page.content.indexOf(m[0])

  if (action === 'inspect') {
    console.log('=== match length', m[0].length, '===')
    console.log(JSON.stringify(m[0]))
    console.log('=== context ===')
    console.log(page.content.slice(Math.max(0, idx - 600), idx + m[0].length + 200))
  }

  if (action === 'count') {
    console.log('occurrences:', (page.content.match(OPEN_RE) || []).length)
  }

  if (action === 'backup') {
    const fs = await import('fs')
    const path = await import('path')
    const dir = path.join(process.cwd(), 'backups', 'ptr-pts-hamburger-removal')
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'ptr-pts-calculator.html'), page.content)
    console.log('backup written to', path.join(dir, 'ptr-pts-calculator.html'))
  }

  if (action === 'remove') {
    const newContent = page.content.replace(OPEN_RE, '')
    if (newContent === page.content) { console.log('nothing changed'); return }
    await prisma.page.update({ where: { slug }, data: { content: newContent } })
    console.log('removed. new length', newContent.length, '(was', page.content.length + ')')
    const remains = OPEN_RE.test(newContent)
    console.log('button still present after edit:', remains)
  }
}

main().finally(() => prisma.$disconnect())
