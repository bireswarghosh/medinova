import { PrismaClient } from '@prisma/client'
import { generateProductHtml } from '../lib/generate-product-html.ts'

const prisma = new PrismaClient()

// Get all categories for SEO generation
const categories = await prisma.category.findMany({
  where: { type: { in: ['dosage_form', 'therapy_wise'] } }
})
const dosageForms = Object.fromEntries(categories.filter(c => c.type === 'dosage_form').map(c => [c.id, c.name]))
const therapyWise = Object.fromEntries(categories.filter(c => c.type === 'therapy_wise').map(c => [c.id, c.name]))

const companyName = 'Ethics Medinova'

function generateSeoTags(name, dosageForm, therapyWiseName) {
  const words = name.replace(/[^a-zA-Z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)
  const base = words.join(' ')
  const nameNoNum = words.filter(w => !/^\d+$/.test(w)).join(' ')
  const tags = []
  const add = (t) => { const v = t.trim(); if (v && !tags.includes(v)) tags.push(v) }
  add(base)
  if (nameNoNum !== base) add(nameNoNum)
  add(`${base} PCD Pharma`)
  add(`${base} Franchise`)
  add(`${base} Manufacturer`)
  add(`${base} Supplier`)
  add(`${base} Price`)
  if (dosageForm) add(dosageForm)
  if (therapyWiseName) add(therapyWiseName)
  if (words.length >= 2) add(`${words[0]} ${words[1]}`)
  return tags.slice(0, 10)
}

function generateMetaTitle(name, dosageForm) {
  const parts = [name]
  if (dosageForm) parts.push(dosageForm)
  parts.push('PCD Pharma Franchise')
  return parts.join(' | ')
}

function generateMetaDesc(name, dosageForm, therapyWiseName) {
  let desc = `${name} is a pharmaceutical product`
  if (dosageForm) desc += ` available in ${dosageForm} form`
  if (therapyWiseName) desc += ` for ${therapyWiseName} treatments`
  desc += `. Get the best PCD Pharma Franchise and Third Party Manufacturing services from ${companyName}.`
  return desc
}

// Get all products that have /images/products/ image path (updated ones)
const products = await prisma.product.findMany({
  where: { image: { startsWith: '/images/products/' } },
  orderBy: { id: 'asc' }
})

console.log(`Found ${products.length} products with updated images\n`)

let seoUpdated = 0
let htmlOk = 0
let htmlFail = 0
const failures = []

for (const product of products) {
  const dosageFormName = dosageForms[product.dosageFormId] || ''
  const therapyWiseName = therapyWise[product.therapyWiseId] || ''

  // Auto-generate SEO if missing
  const needsSeo = !product.metaTitle || !product.metaDesc || !product.tags || product.tags === '[]'
  if (needsSeo) {
    const tags = generateSeoTags(product.name, dosageFormName, therapyWiseName)
    const metaTitle = generateMetaTitle(product.name, dosageFormName)
    const metaDesc = generateMetaDesc(product.name, dosageFormName, therapyWiseName)

    await prisma.product.update({
      where: { id: product.id },
      data: {
        tags: JSON.stringify(tags),
        metaTitle,
        metaDesc
      }
    })
    product.tags = JSON.stringify(tags)
    product.metaTitle = metaTitle
    product.metaDesc = metaDesc
    seoUpdated++
    console.log(`  SEO [${product.id}] ${product.name}`)
  }

  // Regenerate HTML page
  try {
    await generateProductHtml(product.id)
    htmlOk++
  } catch (e) {
    htmlFail++
    failures.push({ id: product.id, name: product.name, error: e.message })
    console.log(`  HTML FAIL [${product.id}] ${product.name}: ${e.message}`)
  }
}

console.log(`\n=== RESULTS ===`)
console.log(`Products processed: ${products.length}`)
console.log(`SEO auto-generated: ${seoUpdated}`)
console.log(`HTML regenerated: ${htmlOk}`)
console.log(`HTML failures: ${htmlFail}`)

if (failures.length > 0) {
  console.log(`\nFailures:`)
  for (const f of failures) {
    console.log(`  [${f.id}] ${f.name}: ${f.error}`)
  }
}

await prisma.$disconnect()
