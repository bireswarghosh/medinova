import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const prisma = new PrismaClient()
const IMAGES_DIR = path.resolve(process.cwd(), 'public', 'images', 'products')

function getImages(folder) {
  const fp = path.join(IMAGES_DIR, folder)
  if (!fs.existsSync(fp)) { console.error(`  Folder not found: ${folder}`); return null }
  const files = fs.readdirSync(fp).filter(f => /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(f)).sort()
  if (files.length === 0) { console.error(`  No images in: ${folder}`); return null }
  const base = `/images/products/${folder}`
  return { main: `${base}/${files[0]}`, gallery: JSON.stringify(files.map(f => `${base}/${f}`)), count: files.length }
}

const mappings = [
  { folder: '02-Derm Plus Cream', productId: 1505, note: 'O2-DERM PLUS' },
  { folder: 'Cefbran-50', productId: 1447, note: 'CEFBRAN 50 D/S' },
  { folder: 'Cefopro-100', productId: 1450, note: 'CEFOPRO 100 D/S' },
  { folder: 'Cefopro-CV', productId: 1451, note: 'CEFOPRO CV D/S' },
  { folder: 'Eliv 100 ml', productId: 1480, note: 'ELIV (slug: eliv-1)' },
  { folder: 'Eliv 200 mL', productId: 1479, note: 'ELIV (slug: eliv)' },
  { folder: 'FERTEX XT CAP', productId: 1483, note: 'FERTEK-XT' },
  { folder: 'Gasacrol-MPS', productId: 1464, note: 'GASACROL MPS MINT' },
  { folder: 'Glycliow TM', productId: 1424, note: 'GLYCILOW TM 500' },
  { folder: 'Glycliow Trio1', productId: 1422, note: 'GLYCILOW TRIO 1' },
  { folder: 'OSMOFLUX DSR MONO', productId: 1427, note: 'OSMOFLUX DSR' },
  { folder: 'OSMOFLUX DSR NORMAL PACK', productId: 1428, note: 'OSMOFLUX DSR (slug: osmoflux-dsr-1)' },
  { folder: 'PPNIP DSR', productId: 1425, note: 'RPNIP DSR' },
  { folder: 'RUTWIN TAB', productId: 1384, note: 'RUTWIN' },
  { folder: 'XTRABION 12G', productId: 1445, note: 'XTRABION PLUS' },
  { folder: 'Xtrabion Syrup', productId: 1473, note: 'XTRABION' },
]

let ok = 0, fail = 0

for (const m of mappings) {
  const imgs = getImages(m.folder)
  if (!imgs) { fail++; continue }
  await prisma.product.update({
    where: { id: m.productId },
    data: { image: imgs.main, galleryImages: imgs.gallery }
  })
  console.log(`  ✓ [${m.productId}] ${m.note} ← "${m.folder}" (${imgs.count} images)`)
  ok++
}

console.log(`\nDone: ${ok} updated, ${fail} failed`)
await prisma.$disconnect()
