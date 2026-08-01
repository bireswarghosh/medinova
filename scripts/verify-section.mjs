import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
const sections = await prisma.homePageSection.findMany({ orderBy: { boxOrder: 'asc' } })

for (const s of sections) {
  console.log(`${s.boxOrder}. ${s.name} (${s.slug}): ${s.content.length} chars`)
  // Check if it contains other sections' content
  for (const s2 of sections) {
    if (s2.id !== s.id && s.content.includes(s2.slug)) {
      console.log(`  CONTAINS: ${s2.slug}`)
    }
  }
}

// Check total - do all sections cover the full content?
const page = await prisma.page.findUnique({ where: { slug: 'index' }, select: { content: true } })
let fullHtml = page.content
try { const j = JSON.parse(fullHtml); fullHtml = j.content || fullHtml } catch {}

let totalSectionChars = sections.reduce((sum, s) => sum + s.content.length, 0)
console.log(`\nTotal section chars: ${totalSectionChars}`)
console.log(`Total HTML chars: ${fullHtml.length}`)

await prisma.$disconnect()
