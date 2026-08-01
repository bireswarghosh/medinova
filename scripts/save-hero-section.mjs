import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'

const prisma = new PrismaClient()

// Read the backup to get the original hero slider HTML
const backup = JSON.parse(readFileSync('backups/homepage-2026-07-30T10-29-40-264Z.json', 'utf8'))
let html = backup.content
try { const j = JSON.parse(html); html = j.content || html } catch {}

// Extract hero slider section using balanced tag approach
function extractBalanced(source, startTag, endTagName) {
  const si = source.indexOf(startTag)
  if (si === -1) return null
  let depth = 0
  const re = new RegExp(`<(\/?${endTagName})(?:\\s[^>]*)?>`, 'gi')
  let m
  while ((m = re.exec(source.substring(si))) !== null) {
    if (m[1].startsWith('/')) {
      depth--
      if (depth === 0) {
        return source.substring(si, si + m.index + m[0].length)
      }
    } else {
      depth++
    }
  }
  return null
}

const heroHtml = extractBalanced(html, '<section class="hero-slider-active-1"', 'section')
if (!heroHtml) { console.log('Hero section not found'); process.exit(1) }

console.log('Hero section extracted:', heroHtml.length, 'chars')
console.log('First 200 chars:', heroHtml.substring(0, 200))

// Parse slides from hero HTML
const slideRe = /<div\s+class="swiper-slide[^"]*"[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/gi
const slides = []
let slideMatch
while ((slideMatch = slideRe.exec(heroHtml)) !== null) {
  // Extract the full slide content including inner structure
  const slideContent = slideMatch[0]
  
  // Extract background image
  const bgMatch = slideContent.match(/background-image:\s*url\(['"]?([^'"]+)['"]?\)/i)
  const bgImage = bgMatch ? bgMatch[1] : ''
  
  // Extract headings
  const h1Match = slideContent.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
  const heading = h1Match ? h1Match[1].trim() : ''
  
  // Extract subtitle/paragraph
  const pMatch = slideContent.match(/<p[^>]*>([\s\S]*?)<\/p>/i)
  const subtitle = pMatch ? pMatch[1].trim() : ''
  
  // Extract button
  const btnMatch = slideContent.match(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/i)
  const buttonText = btnMatch ? btnMatch[2].trim() : ''
  const buttonLink = btnMatch ? btnMatch[1] : ''

  slides.push({
    bgImage,
    heading,
    subtitle,
    buttonText,
    buttonLink,
    fullHtml: slideContent,
  })
}

console.log(`\nFound ${slides.length} slides:`)
slides.forEach((s, i) => {
  console.log(`\nSlide ${i + 1}:`)
  console.log(`  Image: ${s.bgImage.substring(0, 80)}`)
  console.log(`  Heading: ${s.heading.substring(0, 60)}`)
  console.log(`  Subtitle: ${s.subtitle.substring(0, 60)}`)
  console.log(`  Button: ${s.buttonText} -> ${s.buttonLink}`)
})

// Store slides as settings JSON
const settings = { slides }

// Save to database - delete existing hero section if any
await prisma.homePageSection.deleteMany({ where: { slug: 'hero' } })

await prisma.homePageSection.create({
  data: {
    name: 'Hero Slider',
    slug: 'hero',
    content: heroHtml,
    settings: JSON.stringify(settings),
    boxOrder: 1,
    isActive: true,
  },
})

console.log('\nHero section saved to database.')
await prisma.$disconnect()
