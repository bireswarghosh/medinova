import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

const prisma = new PrismaClient()

const SITE_DIR = 'H:\\MEDINOVA PRODUCTS\\Website\\webfront'

const SKIP_NAMES = new Set(['serve_site.py', 'clone_site.py', 'favicon.ico', '.htaccess', 'index.html'])

function extractText(html: string, pattern: RegExp): string {
  const m = html.match(pattern)
  return m ? m[1].trim() : ''
}

function parseProductFile(filePath: string, fileName: string) {
  const html = fs.readFileSync(filePath, 'utf-8')
  const title = extractText(html, /<title>(.*?)<\/title>/)
  const name = extractText(html, /<h3[^>]*class="product-title[^"]*"[^>]*>(.*?)<\/h3>/)
  const composition = extractText(html, /<b>Product Composition:\s*<\/b>(.*?)<\/p>/)
  const packing = extractText(html, /<b>Product Packing:\s*<\/b>(.*?)<\/p>/)
  const image = extractText(html, /<img[^>]*src="([^"]*images[^"]*)"[^>]*>/)

  if (!name && !title) return null

  return {
    name: name || title.split('|')[0].trim() || fileName,
    slug: fileName,
    composition: composition.replace(/\s+/g, ' '),
    packing: packing.replace(/\s+/g, ' '),
    image: image || '',
    description: title || '',
  }
}

async function main() {
  console.log('Reading site files...')
  const files = fs.readdirSync(SITE_DIR)
    .filter(f => !fs.statSync(path.join(SITE_DIR, f)).isDirectory() && !SKIP_NAMES.has(f) && !f.startsWith('.'))
    .sort()

  console.log(`Found ${files.length} files`)

  // Phase 1: Parse all products
  const products: any[] = []

  for (const file of files) {
    const filePath = path.join(SITE_DIR, file)
    const html = fs.readFileSync(filePath, 'utf-8')
    if (html.includes('product-title mb-3')) {
      const product = parseProductFile(filePath, file)
      if (product) products.push(product)
    }
  }

  console.log(`Parsed ${products.length} products`)

  // Phase 2: Map category -> product slugs from category listing pages
  // A category page has the table with product links in the <tbody>
  const catProductMap = new Map<string, string[]>()

  for (const file of files) {
    const filePath = path.join(SITE_DIR, file)
    const html = fs.readFileSync(filePath, 'utf-8')

    // Check if this page has the product listing table
    if (!html.includes('Sr No.') || !html.includes('<tbody>')) continue

    // Extract all product links from the table body
    // The links look like: <a href="/product-slug"><img ...></a>
    const linkRegex = /<a href="\/([^"']+)"[^>]*>/g
    const productSlugs: string[] = []
    let match

    // Find the tbody section
    const tbodyStart = html.indexOf('<tbody>')
    const tbodyEnd = html.indexOf('</tbody>', tbodyStart)
    const tbody = html.substring(tbodyStart, tbodyEnd)

    while ((match = linkRegex.exec(tbody)) !== null) {
      const slug = match[1]
      // Only include if it's a simple slug (no path separators)
      if (!slug.includes('/') && slug !== file) {
        productSlugs.push(slug)
      }
    }

    if (productSlugs.length > 0) {
      catProductMap.set(file, productSlugs)
      console.log(`  ${file}: ${productSlugs.length} products`)
    }
  }

  console.log(`Mapped ${catProductMap.size} categories`)

  // Phase 3: Import products with category assignments
  console.log('Importing products...')
  let imported = 0
  let skipped = 0

  // Build reverse map: product slug -> category slug
  const productCategory = new Map<string, string>()
  for (const [catSlug, productSlugs] of catProductMap.entries()) {
    for (const slug of productSlugs) {
      if (!productCategory.has(slug)) {
        productCategory.set(slug, catSlug)
      }
    }
  }

  for (const product of products) {
    const catSlug = productCategory.get(product.slug)
    let categoryId: number | null = null

    if (catSlug) {
      const cat = await prisma.category.findUnique({ where: { slug: catSlug } })
      if (cat) categoryId = cat.id
    }

    try {
      await prisma.product.upsert({
        where: { slug: product.slug },
        update: { name: product.name, composition: product.composition, packing: product.packing, image: product.image, description: product.description, categoryId },
        create: { name: product.name, slug: product.slug, composition: product.composition, packing: product.packing, image: product.image, description: product.description, categoryId },
      })
      imported++
    } catch (e: any) {
      console.error(`  Error: ${product.slug}: ${e.message}`)
      skipped++
    }
  }

  // Phase 4: Import static pages
  const staticSlugs = new Set(['about-us', 'contact-us', 'company-overview', 'privacy-policy',
    'terms-and-conditions', 'disclaimer', 'return-policy', 'partner-with-us', 'career', 'ethical-promotion'])

  for (const file of files) {
    if (!staticSlugs.has(file)) continue
    const filePath = path.join(SITE_DIR, file)
    const html = fs.readFileSync(filePath, 'utf-8')
    const title = extractText(html, /<title>(.*?)<\/title>/) || file

    await prisma.page.upsert({
      where: { slug: file },
      update: { title, content: html },
      create: { title, slug: file, content: html },
    })
  }

  // Phase 5: Report
  const catCount = await prisma.category.count()
  const prodCount = await prisma.product.count()
  const pageCount = await prisma.page.count()
  const withCat = await prisma.product.count({ where: { NOT: { categoryId: null } } })

  console.log(`Done! Categories: ${catCount}, Products: ${prodCount} (${withCat} categorized), Pages: ${pageCount}`)

  await prisma.$disconnect()
}

main().catch(e => { console.error(e); process.exit(1) })
