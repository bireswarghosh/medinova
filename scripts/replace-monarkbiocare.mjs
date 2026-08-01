import { PrismaClient } from '@prisma/client'
import { generateProductHtml } from '../lib/generate-product-html.ts'

const prisma = new PrismaClient()
const search = /monarkbiocare/gi
const replace = 'ethicsmedinova'

let totalReplaced = 0
const log = []

function doReplace(val) {
  if (typeof val !== 'string') return val
  const count = (val.match(search) || []).length
  if (count === 0) return null
  totalReplaced += count
  return val.replace(search, replace)
}

// ── 1. ProductTemplate ──
const templates = await prisma.productTemplate.findMany()
for (const t of templates) {
  const updates = {}
  for (const field of ['name', 'description', 'htmlContent']) {
    const v = doReplace(t[field])
    if (v !== null) updates[field] = v
  }
  if (Object.keys(updates).length > 0) {
    await prisma.productTemplate.update({ where: { id: t.id }, data: updates })
    log.push(`ProductTemplate #${t.id} "${t.name}": ${Object.keys(updates).join(', ')}`)
  }
}

// ── 2. Products ──
const products = await prisma.product.findMany()
for (const prod of products) {
  const updates = {}
  for (const field of ['name', 'composition', 'packing', 'description', 'htmlContent', 'metaTitle', 'metaDesc', 'tags']) {
    const v = doReplace(prod[field])
    if (v !== null) updates[field] = v
  }
  if (Object.keys(updates).length > 0) {
    await prisma.product.update({ where: { id: prod.id }, data: updates })
    log.push(`Product #${prod.id} "${prod.name}": ${Object.keys(updates).join(', ')}`)
  }
}

// ── 3. Pages (skip slug) ──
const pages = await prisma.page.findMany()
for (const page of pages) {
  const updates = {}
  for (const field of ['title', 'metaTitle', 'metaDesc', 'content']) {
    const v = doReplace(page[field])
    if (v !== null) updates[field] = v
  }
  // Skip slug intentionally — would break URLs
  if (doReplace(page.slug) !== null) {
    log.push(`  ⚠ Page #${page.id} "${page.slug}": slug contains "monarkbiocare" — SKIPPED (would break URL)`)
  }
  if (Object.keys(updates).length > 0) {
    await prisma.page.update({ where: { id: page.id }, data: updates })
    log.push(`Page #${page.id} "${page.slug}": ${Object.keys(updates).join(', ')}`)
  }
}

// ── 4. Categories ──
const categories = await prisma.category.findMany()
for (const cat of categories) {
  const updates = {}
  for (const field of ['name', 'description', 'metaTitle', 'metaDesc', 'pageSlug']) {
    const v = doReplace(cat[field])
    if (v !== null) updates[field] = v
  }
  if (Object.keys(updates).length > 0) {
    await prisma.category.update({ where: { id: cat.id }, data: updates })
    log.push(`Category #${cat.id} "${cat.name}": ${Object.keys(updates).join(', ')}`)
  }
}

// ── 5. Settings ──
const settings = await prisma.setting.findMany()
for (const s of settings) {
  const updates = {}
  for (const field of ['key', 'value']) {
    const v = doReplace(s[field])
    if (v !== null) updates[field] = v
  }
  if (Object.keys(updates).length > 0) {
    await prisma.setting.update({ where: { id: s.id }, data: updates })
    log.push(`Setting #${s.id} "${s.key}": ${Object.keys(updates).join(', ')}`)
  }
}

// ── 6. Regenerate all product HTML with updated template ──
console.log('Regenerating all product HTML pages...')
let regenOk = 0, regenFail = 0
for (const prod of products) {
  try {
    await generateProductHtml(prod.id)
    regenOk++
  } catch (e) {
    regenFail++
  }
}

// ── Print summary ──
console.log('\n' + '='.repeat(60))
console.log(`Total replacements: ${totalReplaced}`)
console.log(`Product HTML regenerated: ${regenOk} OK, ${regenFail} failed`)
console.log('='.repeat(60))
console.log('\nChanges made:')
for (const l of log) {
  console.log(`  ${l}`)
}
console.log(`\n⚠ Slugs containing "monarkbiocare" were NOT changed to avoid breaking URLs.`)
console.log(`  If you want to rename those pages, update slugs manually in the admin panel.`)

await prisma.$disconnect()
