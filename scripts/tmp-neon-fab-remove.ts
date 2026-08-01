import { PrismaClient } from '@prisma/client'
import { writeFileSync, mkdirSync, readFileSync } from 'fs'

const prisma = new PrismaClient()

async function main() {
  const action = process.argv[2] || 'scan'
  const pages = await prisma.page.findMany({
    where: { content: { contains: 'neon-fabs-right' } },
    select: { id: true, slug: true, type: true, content: true },
  })
  console.log('DB pages containing neon-fabs-right:', pages.length)
  pages.forEach((p) => console.log('  -', p.slug, '(type:' + p.type + ', id:' + p.id + ')'))

  const standalone = await prisma.page.findMany({
    where: {
      content: { contains: 'neon-fab--whatsapp' },
      NOT: { content: { contains: 'neon-fabs-right' } },
    },
    select: { id: true, slug: true, content: true },
  })
  console.log('Standalone neon-fab--whatsapp pages (no wrapper):', standalone.length)
  standalone.forEach((p) => {
    const j = p.content.indexOf('neon-fab')
    console.log('  -', p.slug, JSON.stringify(p.content.slice(Math.max(0, j - 150), j + 300)))
  })

  if (action === 'scan') {
    pages.forEach((p) => {
      const i = p.content.indexOf('<div class="neon-fabs-right">')
      if (i >= 0) {
        console.log('\n=== snippet for', p.slug, '===')
        console.log(JSON.stringify(p.content.slice(i, i + 400)))
      } else {
        console.log('\n=== NO wrapper div in', p.slug, ', searching neon-fab ===')
        const j = p.content.indexOf('neon-fab')
        console.log(JSON.stringify(p.content.slice(Math.max(0, j - 100), j + 400)))
      }
    })
    return
  }

  if (action === 'backup') {
    mkdirSync('scripts/backups-neon-fab', { recursive: true })
    pages.forEach((p) => {
      writeFileSync('scripts/backups-neon-fab/' + p.slug + '.html', p.content)
    })
    console.log('Backed up', pages.length, 'page(s) to scripts/backups-neon-fab/')
    return
  }

  if (action === 'remove') {
    let removed = 0
    for (const p of pages) {
      const before = p.content
      const after = before.replace(/<div\s+class="neon-fabs-right"[^>]*>[\s\S]*?<\/div>\s*/g, '')
      if (after !== before) {
        await prisma.page.update({ where: { id: p.id }, data: { content: after } })
        removed++
        console.log('Removed from', p.slug)
      }
    }
    console.log('Done. Updated', removed, 'page(s)')
    return
  }

  console.log('Unknown action:', action)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
