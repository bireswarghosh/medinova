import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

const page = await prisma.page.findUnique({ where: { slug: 'index' }, select: { content: true, title: true, metaTitle: true, metaDesc: true, tags: true } })
if (!page) { console.error('Home page not found'); process.exit(1) }

let html = page.content
try { const j = JSON.parse(html); html = j.content || html } catch {}

// More precise extraction using position matching
function extractPrecise(html, startTag, endTag) {
  const si = html.indexOf(startTag)
  if (si === -1) return null
  const ei = html.indexOf(endTag, si + startTag.length)
  if (ei === -1) return null
  return html.substring(si, ei + endTag.length)
}

const sectionPositions = [
  { name: 'Hero Slider', slug: 'hero', order: 1, start: '<section class="hero-slider-active-1"', end: '</section>' },
  { name: 'About & Stats', slug: 'about', order: 2, start: '<div class="noice-overlay about-us-1-section">', end: '</div>' },
  { name: 'End-to-End Solutions', slug: 'services', order: 3, start: '<section class="xl:py-150 sm:py-80 py-40 bg-linear-(--primary-gradient)', end: '</section>' },
  { name: 'Diverse Products', slug: 'products', order: 4, start: '<section class="xl:py-120 sm:py-80 py-40 noice-overlay z-2"', end: '</section>' },
  { name: 'Branding Ticker', slug: 'branding', order: 5, start: '<section class="noice-overlay">', end: '</section>' },
  { name: 'How It Works', slug: 'process', order: 6, start: '<section class="noice-overlay rocket-section"', end: '</section>' },
  { name: 'Call to Action', slug: 'cta', order: 7, start: '<section class="noice-overlay bg-bg8', end: '</section>' },
  { name: 'Promotional Support', slug: 'support', order: 8, start: '<div class="xl:py-148 sm:py-80 py-40">', end: '</div>' },
  { name: 'Blog', slug: 'blog', order: 9, start: '<section class="noice-overlay cardStacking"', end: '</section>' },
  { name: 'Testimonials', slug: 'testimonials', order: 10, start: '<div class="relative overflow-hidden', end: '</div>' },
  { name: 'FAQ', slug: 'faq', order: 11, start: '<section class="xl:py-145 py-40 faq-dark"', end: '</section>' },
  { name: 'Trusted Brands', slug: 'trusted', order: 12, start: '<section class="noice-overlay bg-linear-(--primary2-gradient)', end: '</section>' },
  { name: "Let's Talk Popup", slug: 'popup', order: 13, start: '<div id="letsTalkPopup"', end: '</div>' },
]

// Delete existing sections and re-import
await prisma.homePageSection.deleteMany()
console.log('Cleared existing sections.\n')

let imported = 0
for (const sp of sectionPositions) {
  const content = extractPrecise(html, sp.start, sp.end)
  if (!content) {
    console.log(`  SKIP: ${sp.name} - not found`)
    continue
  }
  
  await prisma.homePageSection.create({
    data: {
      name: sp.name,
      slug: sp.slug,
      content,
      boxOrder: sp.order,
      isActive: true,
      settings: '{}',
    },
  })
  imported++
  console.log(`  OK: ${sp.name} (${sp.slug}) - ${content.length} chars`)
}

console.log(`\nDone! ${imported} sections imported.`)
await prisma.$disconnect()
