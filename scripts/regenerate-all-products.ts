import { PrismaClient } from '@prisma/client'
import { generateProductHtml } from '../lib/generate-product-html'

const prisma = new PrismaClient()

async function main() {
  const products = await prisma.product.findMany({ select: { id: true, slug: true, name: true } })
  console.log(`Found ${products.length} products`)

  let ok = 0, fail = 0
  for (const p of products) {
    if (!p.slug) { console.log(`  SKIP ${p.name} (no slug)`); continue }
    try {
      await generateProductHtml(p.id)
      console.log(`  OK   ${p.slug}`)
      ok++
    } catch (e: any) {
      console.log(`  FAIL ${p.slug}: ${e.message}`)
      fail++
    }
  }

  console.log(`\nDone: ${ok} OK, ${fail} failed`)
  await prisma.$disconnect()
}

main()
