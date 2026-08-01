import { prisma } from '../lib/prisma'
import { GLOBAL_HEADER_INNER } from '../lib/global-header'

async function main() {
  const pages = await prisma.page.findMany({
    where: { slug: { in: ['index', 'contact-us', 'about-us'] } },
    select: { slug: true, content: true }
  })
  for (const page of pages) {
    let html = page.content
    const regex = /(<body[^>]*>)\s*[\s\S]*?<\/header>/
    const match = html.match(regex)
    if (match) {
      console.log(`${page.slug}: MATCH - header block length: ${match[0].length}, bodyTag: ${match[1].substring(0,50)}`)
      const after = html.replace(regex, (_, bodyTag) => bodyTag + GLOBAL_HEADER_INNER)
      console.log(`  Has th-menu-toggle-open: ${after.includes('th-menu-toggle-open')}`)
      console.log(`  Has th-header: ${after.includes('th-header')}`)
    } else {
      console.log(`${page.slug}: NO MATCH - first 500 chars: ${page.content.substring(0, 500).replace(/\n/g, ' ')}`)
    }
  }
  await prisma.$disconnect()
}

main()
