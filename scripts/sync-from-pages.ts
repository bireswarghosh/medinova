import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'

const prisma = new PrismaClient()
const baseDir = 'H:\\MEDINOVA PRODUCTS\\Website\\webfront'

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

  // Fallback: look for /product_gallery/ URLs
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

function extractDescription(html: string) {
  const descDivStart = '<div class="row mt-5 mb-0">'
  const startIdx = html.indexOf(descDivStart)
  if (startIdx === -1) return ''

  const fromDesc = html.substring(startIdx)

  // Find marker after the <p> tag — could be '<p></p>' or '<p><!--...-->'
  const pTagMatch = fromDesc.match(/<p>[\s\S]*?>(?=\s*\n\s*<p|<p\b)/)
  let contentStart = -1
  if (pTagMatch) {
    contentStart = startIdx + (pTagMatch.index || 0) + pTagMatch[0].length
  }
  if (contentStart === -1) return ''

  const searchFrom = html.substring(contentStart)

  // Find the matching </div> that closes .row.mt-5.mb-0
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

  // Strip HTML comments
  desc = desc.replace(/<!--[\s\S]*?-->/g, '')

  // Clean trailing <strong> noise
  desc = desc.replace(/((?:<strong>\s*(?:&nbsp;)?\s*<\/strong>\s*)+)$/g, '')
  desc = desc.replace(/(?:<strong>\s*<\/strong>\s*)+/g, '')
  desc = desc.trim()

  // If everything is just a wrapper with no real content, return empty
  const stripped = desc.replace(/<[^>]*>/g, '').trim()
  if (!stripped) return ''

  return desc
}

async function main() {
  const products = await prisma.product.findMany({ select: { id: true, name: true, slug: true } })
  console.log(`Found ${products.length} products in DB`)

  let updated = 0
  let errors = 0

  for (const product of products) {
    if (!product.slug) continue

    try {
      const html = readFileSync(`${baseDir}/${product.slug}`, 'utf-8')

      const { mainImg, galleryImgs } = extractImages(html)
      const description = extractDescription(html)

      const updates: any = {}
      if (mainImg) updates.image = mainImg
      if (galleryImgs.length > 0) updates.galleryImages = JSON.stringify(galleryImgs)
      if (description) updates.description = description

      if (Object.keys(updates).length > 0) {
        await prisma.product.update({ where: { id: product.id }, data: updates })
        updated++
        if (updated <= 3 || updated % 50 === 0) {
          console.log(`  [${updated}] ${product.name}: image=${!!mainImg} gallery=${galleryImgs.length} desc=${description.length}chars`)
        }
      }
    } catch (err: any) {
      errors++
      if (errors <= 5) console.error(`  ERROR ${product.slug}: ${err.message}`)
    }
  }

  console.log(`\nDone! Updated ${updated} products, ${errors} errors`)
}

main().then(() => prisma.$disconnect())
