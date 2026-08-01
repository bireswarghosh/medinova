import { prisma } from '../lib/prisma'
import { GLOBAL_HEADER_INNER } from '../lib/global-header'

async function main() {
  const page = await prisma.page.findUnique({ where: { slug: 'contact-us' }, select: { content: true } })
  if (!page) { console.log('contact-us not found'); return }
  const bodyIdx = page.content.indexOf('<body')
  const headerIdx = page.content.indexOf('<header')
  const firstHeaderClose = page.content.indexOf('</header>')
  console.log(`body at: ${bodyIdx}, <header at: ${headerIdx}, first </header> at: ${firstHeaderClose}`)
  if (firstHeaderClose >= 0 && firstHeaderClose < headerIdx) {
    console.log('*** </header> appears BEFORE <header>!');
    console.log(`Context around </header>: ${page.content.substring(Math.max(0, firstHeaderClose-100), firstHeaderClose+100).replace(/\n/g, ' ')}`)
  }
  const regex = /(<body[^>]*>)\s*[\s\S]*?<\/header>/
  const match = page.content.match(regex)
  if (match) {
    console.log(`Regex matched length: ${match[0].length}`)
    const after = page.content.replace(regex, (_, bodyTag) => bodyTag + GLOBAL_HEADER_INNER)
    console.log(`Has th-menu-toggle-open: ${after.includes('th-menu-toggle-open')}`)
  }
  await prisma.$disconnect()
}
main()
