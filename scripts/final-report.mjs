import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const p = new PrismaClient()
const IMAGES_DIR = path.resolve(process.cwd(), 'public', 'images', 'products')

const seoCount = await p.product.count({ where: { NOT: { metaTitle: '' } } })
const totalProducts = await p.product.count()
const withImages = await p.product.count({ where: { image: { startsWith: '/images/products/' } } })
const pendingProducts = await p.product.findMany({ where: { NOT: { image: { startsWith: '/images/products/' } } }, select: { id: true, name: true, image: true }, orderBy: { name: 'asc' } })
const folders = new Set(fs.readdirSync(IMAGES_DIR, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name))
const usedFolders = new Set()
const used = await p.product.findMany({ where: { image: { startsWith: '/images/products/' } }, select: { image: true } })
for (const u of used) {
  const parts = u.image.split('/')
  if (parts.length >= 5) usedFolders.add(parts[3])
}
const unusedFolders = [...folders].filter(f => !usedFolders.has(f))

let out = ''

out += '='.repeat(80) + '\n'
out += '  PRODUCT IMAGES & SEO — FINAL REPORT\n'
out += '  ' + new Date().toLocaleString() + '\n'
out += '='.repeat(80) + '\n\n'

out += `Total products:     ${totalProducts}\n`
out += `With images:        ${withImages}\n`
out += `With SEO metadata:  ${seoCount}\n`
out += `Pending (no image): ${pendingProducts.length}\n`
out += `Folders used:       ${usedFolders.size}/${folders.size}\n\n`

out += '-'.repeat(80) + '\n'
out += ' PENDING PRODUCTS (no matching folder)\n'
out += '-'.repeat(80) + '\n\n'
for (const p of pendingProducts) {
  out += `  [${p.id}] ${p.name}\n`
}

if (unusedFolders.length > 0) {
  out += '\n' + '-'.repeat(80) + '\n'
  out += ' UNUSED FOLDERS\n'
  out += '-'.repeat(80) + '\n\n'
  for (const f of unusedFolders) {
    out += `  ${f}\n`
  }
}

out += '\n' + '='.repeat(80) + '\n'

fs.writeFileSync(path.resolve(process.cwd(), 'final-report.txt'), out, 'utf-8')
console.log(out)
await p.$disconnect()
