const { PrismaClient } = require('@prisma/client')
const fs = require('fs')
const path = require('path')

const prisma = new PrismaClient()
const FRONTEND_DIR = path.resolve(__dirname, '..', '..', 'webfront')

async function main() {
  console.log('=== Auto-Assign Categories from Frontend Pages ===\n')

  const categories = await prisma.category.findMany()
  const catBySlug = {}
  for (const c of categories) catBySlug[c.slug.toLowerCase()] = c

  console.log(`Found ${categories.length} categories in DB`)
  console.log(`  Dosage Form: ${categories.filter(c => c.type === 'dosage_form').length}`)
  console.log(`  Therapy Wise: ${categories.filter(c => c.type === 'therapy_wise').length}`)

  const allFiles = fs.readdirSync(FRONTEND_DIR)
  const categoryMapping = {}

  for (const file of allFiles) {
    const filePath = path.join(FRONTEND_DIR, file)
    if (!fs.statSync(filePath).isFile()) continue

    const slug = file.toLowerCase()
    const category = catBySlug[slug]
    if (!category) continue

    const content = fs.readFileSync(filePath, 'utf-8')
    const linkRegex = /<a\s+href="\/([^"]+)"/gi
    const productSlugs = new Set()
    let match
    while ((match = linkRegex.exec(content)) !== null) {
      const linkSlug = match[1].toLowerCase()
      if (!linkSlug || linkSlug.startsWith('#') || linkSlug.startsWith('http') ||
          linkSlug.startsWith('javascript') || linkSlug === slug) continue
      if (['about-us','services','our-products','our-division','visual-aid','blogs','career','contact-us','login','admin','api'].some(p => linkSlug.startsWith(p))) continue
      if (catBySlug[linkSlug]) continue
      if (linkSlug.includes('/')) continue
      productSlugs.add(linkSlug)
    }

    if (productSlugs.size > 0) {
      categoryMapping[slug] = { category, productSlugs }
      console.log(`  ${category.name} (${category.type}): ${productSlugs.size} products`)
    }
  }

  const totalMapped = Object.values(categoryMapping).reduce((sum, v) => sum + v.productSlugs.size, 0)
  console.log(`\nTotal category-product mappings: ${totalMapped}`)

  const products = await prisma.product.findMany({ select: { id: true, name: true, slug: true } })
  const productBySlug = {}
  for (const p of products) productBySlug[p.slug.toLowerCase()] = p

  const productAssignments = {}
  for (const [, { category, productSlugs }] of Object.entries(categoryMapping)) {
    for (const prodSlug of productSlugs) {
      const product = productBySlug[prodSlug]
      if (!product) continue
      if (!productAssignments[product.id]) productAssignments[product.id] = []
      productAssignments[product.id].push({ categoryId: category.id, categoryName: category.name, categoryType: category.type })
    }
  }

  const finalUpdates = []
  let conflictCount = 0
  for (const [prodId, assigns] of Object.entries(productAssignments)) {
    const unique = [...new Map(assigns.map(a => [a.categoryId, a])).values()]
    if (unique.length === 1) {
      finalUpdates.push({ productId: Number(prodId), categoryId: unique[0].categoryId, productName: unique[0].categoryName })
    } else {
      conflictCount++
      unique.sort((a, b) => (a.categoryType === 'dosage_form' ? -1 : 1))
      finalUpdates.push({ productId: Number(prodId), categoryId: unique[0].categoryId, productName: unique[0].categoryName })
    }
  }

  console.log(`\nConflicts resolved (dosage_form priority): ${conflictCount}`)
  console.log(`Applying ${finalUpdates.length} assignments...`)

  let updated = 0
  for (const { productId, categoryId } of finalUpdates) {
    await prisma.product.update({ where: { id: productId }, data: { categoryId } })
    updated++
  }

  console.log(`\n=== DONE ===`)
  console.log(`Updated: ${updated} products`)
  console.log(`Uncategorized: ${products.length - updated}`)

  const dist = await prisma.product.groupBy({
    by: ['categoryId'],
    _count: true,
    where: { categoryId: { not: null } },
  })
  console.log(`\nCategory distribution:`)
  for (const d of dist.sort((a, b) => b._count - a._count)) {
    const cat = categories.find(c => c.id === d.categoryId)
    console.log(`  ${cat?.name || 'Unknown'} (${cat?.type}): ${d._count}`)
  }

  await prisma.$disconnect()
}

main().catch(err => { console.error(err); process.exit(1) })
