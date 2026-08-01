import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const prisma = new PrismaClient()
const IMAGES_DIR = path.resolve(process.cwd(), 'public', 'images', 'products')

function normalize(name) {
  return name.replace(/[\s\-_]+/g, '').toLowerCase()
}

function warn(msg) {
  console.error('  WARNING:', msg)
}

async function main() {
  // Read folders
  const folderEntries = fs.readdirSync(IMAGES_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .sort()

  console.log(`Found ${folderEntries.length} folders\n`)

  // Read products
  const products = await prisma.product.findMany({ orderBy: [{ name: 'asc' }, { id: 'asc' }] })
  console.log(`Found ${products.length} products\n`)

  // Build folder lookup strategies:
  // 1. Exact (case-insensitive)
  // 2. Normalized (remove spaces/dashes)
  const exactLookup = {}
  const normLookup = {}

  for (const f of folderEntries) {
    const fLower = f.toLowerCase()
    const fNorm = normalize(f)

    if (exactLookup[fLower]) warn(`Duplicate exact key "${fLower}" for "${f}" and "${exactLookup[fLower]}"`)
    if (normLookup[fNorm]) warn(`Duplicate norm key "${fNorm}" for "${f}" and "${normLookup[fNorm]}"`)

    exactLookup[fLower] = f
    normLookup[fNorm] = f
  }

  function findFolder(productName) {
    const pLower = productName.toLowerCase()

    // Strategy 1: Exact match (case-insensitive)
    if (exactLookup[pLower]) return exactLookup[pLower]

    // Strategy 2: Normalized match
    const pNorm = normalize(productName)
    if (normLookup[pNorm]) return normLookup[pNorm]

    // Strategy 3: Remove trailing variant (like "ACETHICS P" -> try "acethics" prefix match)
    // Only use this if there's a unique prefix match
    const prefixMatches = folderEntries.filter(f => normalize(f).startsWith(pNorm))
    if (prefixMatches.length === 1) return prefixMatches[0]

    return null
  }

  let updated = []
  let matched = []
  let pending = []
  let skipped = []

  for (const product of products) {
    const folder = findFolder(product.name)

    if (!folder) {
      pending.push(product)
      continue
    }

    matched.push({ folder, product })

    const folderPath = path.join(IMAGES_DIR, folder)
    let imageFiles
    try {
      imageFiles = fs.readdirSync(folderPath)
        .filter(f => /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(f))
        .sort()
    } catch (e) {
      warn(`Cannot read folder ${folder}: ${e.message}`)
      skipped.push(product)
      continue
    }

    if (imageFiles.length === 0) {
      warn(`Folder "${folder}" has no image files, skipping product "${product.name}"`)
      skipped.push(product)
      continue
    }

    const basePath = `/images/products/${folder}`
    const mainImage = `${basePath}/${imageFiles[0]}`
    const galleryImages = JSON.stringify(imageFiles.map(f => `${basePath}/${f}`))

    await prisma.product.update({
      where: { id: product.id },
      data: { image: mainImage, galleryImages }
    })

    updated.push({ id: product.id, name: product.name, folder, files: imageFiles.length, image: mainImage })
  }

  // === PRINT RESULTS ===
  const line = '─'.repeat(80)

  console.log('\n' + line)
  console.log('  UPDATED ✓')
  console.log(line)
  for (const u of updated) {
    console.log(`  [${u.id}] ${u.name}`)
    console.log(`       → ${u.folder} (${u.files} images)`)
    console.log(`       → image: ${u.image}`)
  }

  console.log('\n' + line)
  console.log('  PENDING — no matching folder found')
  console.log(line)
  if (pending.length === 0) {
    console.log('  (none)')
  }
  for (const p of pending) {
    console.log(`  [${p.id}] ${p.name} (slug: ${p.slug})`)
  }

  if (skipped.length > 0) {
    console.log('\n' + line)
    console.log('  SKIPPED — folder found but no image files')
    console.log(line)
    for (const s of skipped) {
      console.log(`  [${s.id}] ${s.name}`)
    }
  }

  console.log('\n' + line)
  console.log(`  TOTAL: ${updated.length} updated, ${pending.length} pending, ${skipped.length} skipped`)
  console.log(line)

  // Print the match mapping for verification
  console.log('\n  MATCH MAPPING (folder → product):')
  console.log(line)
  for (const m of matched) {
    console.log(`  "${m.folder}" → [${m.product.id}] ${m.product.name}`)
  }

  await prisma.$disconnect()
}

main()
