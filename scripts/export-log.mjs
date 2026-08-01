import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const prisma = new PrismaClient()
const IMAGES_DIR = path.resolve(process.cwd(), 'public', 'images', 'products')

// Get all products from DB
const products = await prisma.product.findMany({ orderBy: [{ name: 'asc' }, { id: 'asc' }] })

// Get all folder names
const folders = new Set(fs.readdirSync(IMAGES_DIR, { withFileTypes: true })
  .filter(d => d.isDirectory())
  .map(d => d.name))

const updated = []
const pending = []
const folderUsed = new Set()

for (const p of products) {
  if (p.image && p.image.startsWith('/images/products/')) {
    // Extract folder name from image path: /images/products/<folder>/<file>
    const parts = p.image.split('/')
    const folderName = parts[3] // index 3 because: '' + 'images' + 'products' + 'folder' + 'file'
    folderUsed.add(folderName)
    updated.push(p)
  } else {
    pending.push(p)
  }
}

const foldersUnused = [...folders].filter(f => !folderUsed.has(f))

let out = ''
out += '='.repeat(80) + '\n'
out += ' PRODUCT IMAGES — UPDATE REPORT\n'
out += '='.repeat(80) + '\n\n'

out += `Total products in DB: ${products.length}\n`
out += `Updated (have /images/products/ path): ${updated.length}\n`
out += `Pending (no folder match): ${pending.length}\n`
out += `Total image folders: ${folders.size}\n`
out += `Folders used: ${folderUsed.size}\n`
out += `Folders unused: ${foldersUnused.length}\n\n`

out += '-'.repeat(80) + '\n'
out += ' UPDATED PRODUCTS\n'
out += '-'.repeat(80) + '\n\n'

for (const p of updated) {
  out += `  [${p.id}] ${p.name}\n`
  out += `         Image: ${p.image}\n`
  out += `         Gallery: ${p.galleryImages}\n\n`
}

out += '-'.repeat(80) + '\n'
out += ' PENDING PRODUCTS (no matching folder)\n'
out += '-'.repeat(80) + '\n\n'

for (const p of pending) {
  out += `  [${p.id}] ${p.name} (slug: ${p.slug})\n`
  out += `         Current image: ${p.image || '(empty)'}\n\n`
}

if (foldersUnused.length > 0) {
  out += '-'.repeat(80) + '\n'
  out += ' UNUSED FOLDERS (no product matched)\n'
  out += '-'.repeat(80) + '\n\n'
  for (const f of foldersUnused) {
    out += `  ${f}\n`
  }
  out += '\n'
}

out += '='.repeat(80) + '\n'

// Write to file
const filePath = path.resolve(process.cwd(), 'product-images-report.txt')
fs.writeFileSync(filePath, out, 'utf-8')
console.log(`Report written to: ${filePath}`)
console.log(`\nQuick summary:\n  Updated: ${updated.length}\n  Pending: ${pending.length}\n  Unused folders: ${foldersUnused.length}`)

await prisma.$disconnect()
