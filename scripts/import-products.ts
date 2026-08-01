import { PrismaClient } from '@prisma/client'
import { readFileSync, readdirSync } from 'fs'
import path from 'path'

const prisma = new PrismaClient()
const baseDir = 'H:\\MEDINOVA PRODUCTS\\Website\\webfront'

function extractName(html: string): string {
  const m = html.match(/<h3\s+class="product-title[^"]*"[^>]*>([^<]+)<\/h3>/)
  return m ? m[1].trim() : ''
}

function extractPacking(html: string): string {
  const m = html.match(/Product Packing:\s*<\/b>\s*([^<]+)/)
  return m ? m[1].trim() : ''
}

function extractComposition(html: string): string {
  const m = html.match(/Product Composition:\s*<\/b>\s*([^<]+)/)
  return m ? m[1].trim() : ''
}

function extractImages(html: string) {
  const mainImgMatch = html.match(/<!-- MAIN IMAGE -->[\s\S]*?<img\s+src="([^"]+)"/)
  const mainImg = mainImgMatch ? mainImgMatch[1] : ''

  const galleryImgs: string[] = []
  const seen = new Set<string>()
  const galleryRegex = /<!-- GALLERY IMAGES -->[\s\S]*?(?:<div class="swiper-slide">\s*<img\s+src="([^"]+)")/g
  let m
  while ((m = galleryRegex.exec(html)) !== null) {
    if (m[1] && !seen.has(m[1])) {
      seen.add(m[1])
      galleryImgs.push(m[1])
    }
  }

  if (galleryImgs.length === 0) {
    const fallbackRegex = /src="(\/product_gallery\/[^"]+)"/g
    while ((m = fallbackRegex.exec(html)) !== null) {
      if (m[1] !== mainImg && !seen.has(m[1])) {
        seen.add(m[1])
        galleryImgs.push(m[1])
      }
    }
  }

  return { mainImg, galleryImgs }
}

function extractDescription(html: string): string {
  const descDivStart = '<div class="row mt-5 mb-0">'
  const startIdx = html.indexOf(descDivStart)
  if (startIdx === -1) return ''

  const fromDesc = html.substring(startIdx)

  const pTagMatch = fromDesc.match(/<p>[\s\S]*?>(?=\s*\n\s*<p|<p\b)/)
  let contentStart = -1
  if (pTagMatch) {
    contentStart = startIdx + (pTagMatch.index || 0) + pTagMatch[0].length
  }
  if (contentStart === -1) return ''

  const searchFrom = html.substring(contentStart)

  let depth = 0
  let endIdx = -1
  const divOpen = '<div'
  const divClose = '</div>'

  for (let i = 0; i < searchFrom.length; i++) {
    if (searchFrom.substring(i).startsWith(divClose)) {
      if (depth === 0) { endIdx = i; break }
      depth--
      i += divClose.length - 1
    } else if (searchFrom.substring(i).startsWith(divOpen)) {
      depth++
      i += divOpen.length - 1
    }
  }

  if (endIdx === -1) return ''

  let desc = searchFrom.substring(0, endIdx).trim()
  desc = desc.replace(/<!--[\s\S]*?-->/g, '')
  desc = desc.replace(/((?:<strong>\s*(?:&nbsp;)?\s*<\/strong>\s*)+)$/g, '')
  desc = desc.replace(/(?:<strong>\s*<\/strong>\s*)+/g, '')
  desc = desc.trim()

  const stripped = desc.replace(/<[^>]*>/g, '').trim()
  if (!stripped) return ''

  return desc
}

function isProductPage(html: string): boolean {
  return html.includes('product-title') && html.includes('Product Composition:')
}

async function main() {
  const skipDirs = new Set(['.bak', 'assets', 'blog', 'images', 'Products', 'product_gallery', 'storage'])
  const entries = readdirSync(baseDir, { withFileTypes: true })

  const htmlFiles: string[] = []
  for (const entry of entries) {
    if (entry.isDirectory()) continue
    if (skipDirs.has(entry.name)) continue
    if (entry.name.endsWith('.html')) continue
    htmlFiles.push(entry.name)
  }

  console.log(`Found ${htmlFiles.length} potential product pages`)

  let created = 0
  let skipped = 0
  let errors = 0

  for (const slug of htmlFiles) {
    try {
      const html = readFileSync(path.join(baseDir, slug), 'utf-8')

      if (!isProductPage(html)) {
        skipped++
        continue
      }

      const name = extractName(html)
      if (!name) { skipped++; continue }

      const packing = extractPacking(html)
      const composition = extractComposition(html)
      const { mainImg, galleryImgs } = extractImages(html)
      const description = extractDescription(html)

      await prisma.product.upsert({
        where: { slug },
        update: {
          name,
          packing,
          composition,
          image: mainImg,
          galleryImages: JSON.stringify(galleryImgs),
          description,
        },
        create: {
          name,
          slug,
          packing,
          composition,
          image: mainImg,
          galleryImages: JSON.stringify(galleryImgs),
          description,
        },
      })

      created++
      if (created <= 5 || created % 100 === 0) {
        console.log(`  [${created}] ${name} (${slug}): img=${!!mainImg} gallery=${galleryImgs.length} desc=${description.length}chars`)
      }
    } catch (err: any) {
      errors++
      if (errors <= 5) console.error(`  ERROR ${slug}: ${err.message}`)
    }
  }

  console.log(`\nDone! Created ${created} products, skipped ${skipped}, errors ${errors}`)
}

main().then(() => prisma.$disconnect())
