import { PrismaClient } from '@prisma/client'
const p = new PrismaClient()

const term = 'monarkbiocare'
const lower = term.toLowerCase()

let totalFound = 0
const results = []

// 1. Products
const products = await p.product.findMany()
for (const prod of products) {
  const fields = {}
  for (const [key, val] of Object.entries(prod)) {
    if (typeof val === 'string' && val.toLowerCase().includes(lower)) {
      fields[key] = val
    }
  }
  if (Object.keys(fields).length > 0) {
    const count = Object.values(fields).reduce((sum, v) => sum + (v.toLowerCase().split(lower).length - 1), 0)
    totalFound += count
    results.push({ table: 'Product', id: prod.id, name: prod.name, fields: Object.keys(fields), count })
    for (const [k, v] of Object.entries(fields)) {
      console.log(`  Product[${prod.id}] "${prod.name}" — ${k}: ${v}`)
    }
  }
}

// 2. Pages
const pages = await p.page.findMany()
for (const page of pages) {
  const fields = {}
  for (const [key, val] of Object.entries(page)) {
    if (typeof val === 'string' && val.toLowerCase().includes(lower)) {
      fields[key] = val
    }
  }
  if (Object.keys(fields).length > 0) {
    const count = Object.values(fields).reduce((sum, v) => sum + (v.toLowerCase().split(lower).length - 1), 0)
    totalFound += count
    results.push({ table: 'Page', id: page.id, slug: page.slug, type: page.type, fields: Object.keys(fields), count })
    for (const [k, v] of Object.entries(fields)) {
      const snippet = v.length > 120 ? v.substring(0, 120) + '...' : v
      console.log(`  Page[${page.id}] "${page.slug}" (${page.type}) — ${k}: ${snippet}`)
    }
  }
}

// 3. Categories
const categories = await p.category.findMany()
for (const cat of categories) {
  const fields = {}
  for (const [key, val] of Object.entries(cat)) {
    if (typeof val === 'string' && val.toLowerCase().includes(lower)) {
      fields[key] = val
    }
  }
  if (Object.keys(fields).length > 0) {
    const count = Object.values(fields).reduce((sum, v) => sum + (v.toLowerCase().split(lower).length - 1), 0)
    totalFound += count
    results.push({ table: 'Category', id: cat.id, name: cat.name, fields: Object.keys(fields), count })
  }
}

// 4. Settings
const settings = await p.setting.findMany()
for (const s of settings) {
  const fields = {}
  for (const [key, val] of Object.entries(s)) {
    if (typeof val === 'string' && val.toLowerCase().includes(lower)) {
      fields[key] = val
    }
  }
  if (Object.keys(fields).length > 0) {
    const count = Object.values(fields).reduce((sum, v) => sum + (v.toLowerCase().split(lower).length - 1), 0)
    totalFound += count
    results.push({ table: 'Setting', id: s.id, key: s.key, fields: Object.keys(fields), count })
  }
}

// 5. productTemplate
const templates = await p.productTemplate.findMany()
for (const t of templates) {
  const fields = {}
  for (const [key, val] of Object.entries(t)) {
    if (typeof val === 'string' && val.toLowerCase().includes(lower)) {
      fields[key] = val
    }
  }
  if (Object.keys(fields).length > 0) {
    const count = Object.values(fields).reduce((sum, v) => sum + (v.toLowerCase().split(lower).length - 1), 0)
    totalFound += count
    results.push({ table: 'ProductTemplate', id: t.id, name: t.name, fields: Object.keys(fields), count })
  }
}

// Print summary
console.log('\n' + '='.repeat(60))
console.log(`Total occurrences of "${term}" found: ${totalFound}`)
console.log('='.repeat(60))
for (const r of results) {
  console.log(`  ${r.table} #${r.id} (${r.name || r.slug || r.key || ''}) — ${r.count}x in [${r.fields.join(', ')}]`)
}

await p.$disconnect()
