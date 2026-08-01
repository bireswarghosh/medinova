import { PrismaClient } from '@prisma/client'
const p = new PrismaClient()

// Check SEO was saved
const r = await p.product.findMany({
  where: { image: { startsWith: '/images/products/' } },
  take: 3,
  select: { id: true, name: true, tags: true, metaTitle: true, metaDesc: true, image: true },
  orderBy: { id: 'asc' }
})
console.log('SEO samples:')
for (const x of r) {
  console.log(`  [${x.id}] ${x.name}`)
  console.log(`    metaTitle: ${x.metaTitle}`)
  console.log(`    tags: ${x.tags}`)
  console.log(`    image: ${x.image}`)
}

// Check Page table was updated
const page = await p.page.findUnique({ where: { slug: 'acethics-forte' }, select: { slug: true, title: true, type: true } })
console.log(`\nPage 'acethics-forte': ${page ? 'EXISTS' : 'MISSING'} | title: ${page?.title}`)

// Check image is referenced in the page content
const pageContent = await p.page.findUnique({ where: { slug: 'acethics-forte' }, select: { content: true } })
if (pageContent) {
  const hasImage = pageContent.content.includes('ACETHICS FORTE01.jpg')
  console.log(`Image reference in page: ${hasImage ? 'YES' : 'NO'}`)
  const hasGallery = pageContent.content.includes('ACETHICS FORTE02.jpg')
  console.log(`Gallery in page: ${hasGallery ? 'YES' : 'NO'}`)
} else {
  // Try creating it
  console.log('Page not found — it should be created on next save')
}

await p.$disconnect()
