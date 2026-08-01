import { prisma } from '../lib/prisma'

async function main() {
  const pages = await prisma.page.findMany({
    where: { slug: { in: ['index', 'contact-us', 'about-us', 'blog'] } },
    select: { slug: true, content: true }
  })
  for (const page of pages) {
    const hasHeader = page.content.includes('<header')
    const hasBody = page.content.includes('<body')
    const bodyPos = page.content.indexOf('<body')
    const headerPos = page.content.indexOf('<header')
    console.log(`${page.slug}: body=${hasBody}(pos=${bodyPos}) header=<${hasHeader}>(pos=${headerPos}) len=${page.content.length}`)
  }
  await prisma.$disconnect()
}

main()
