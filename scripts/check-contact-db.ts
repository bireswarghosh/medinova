import { prisma } from '../lib/prisma'

async function main() {
  const page = await prisma.page.findUnique({ where: { slug: 'contact-us' }, select: { slug: true, isActive: true, content: true } })
  if (page) {
    console.log('Active:', page.isActive, 'Has popup:', page.content.includes('popup-search-box'), 'Has header:', page.content.includes('<header'), 'Length:', page.content.length)
    const regex = /(<body[^>]*>)\s*[\s\S]*?<\/header>/
    const match = page.content.match(regex)
    console.log('Regex match:', !!match, 'First 200 of body match:', match ? match[0].substring(0, 200) : 'N/A')
  } else {
    console.log('Not found')
  }
  await prisma.$disconnect()
}
main()
