import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

const page = await prisma.page.findUnique({ where: { slug: 'index' }, select: { content: true } })
if (!page) { console.error('Home page not found'); process.exit(1) }

let html = page.content
try { const j = JSON.parse(html); html = j.content || html } catch {}

function extractBalanced(html, startTag, endTagName) {
  const si = html.indexOf(startTag)
  if (si === -1) return null

  let depth = 0
  let pos = si
  const re = new RegExp(`<(\/?${endTagName})(?:\\s[^>]*)?>`, 'gi')
  let match

  while ((match = re.exec(html.substring(pos))) !== null) {
    if (match[1].startsWith('/')) {
      depth--
      if (depth === 0) {
        const end = pos + match.index + match[0].length
        return html.substring(si, end)
      }
    } else {
      depth++
    }
  }

  const ei = html.indexOf(`</${endTagName}>`, si)
  if (ei === -1) return null
  return html.substring(si, ei + endTagName.length + 3)
}

const sections = [
  { name: 'Hero Slider', slug: 'hero', order: 1, extract: () => extractBalanced(html, '<section class="hero-slider-active-1"', 'section') },
  { name: 'About & Stats', slug: 'about', order: 2, extract: () => extractBalanced(html, '<div class="noice-overlay about-us-1-section">', 'div') },
  { name: 'End-to-End Solutions', slug: 'services', order: 3, extract: () => extractBalanced(html, '<section class="xl:py-150 sm:py-80 py-40 bg-linear-(--primary-gradient)', 'section') },
  { name: 'Diverse Products', slug: 'products', order: 4, extract: () => extractBalanced(html, '<section class="xl:py-120 sm:py-80 py-40 noice-overlay z-2"', 'section') },
  { name: 'Branding Ticker', slug: 'branding', order: 5, extract: () => extractBalanced(html, '<section class="noice-overlay">', 'section') },
  { name: 'How It Works', slug: 'process', order: 6, extract: () => extractBalanced(html, '<section class="noice-overlay rocket-section"', 'section') },
  { name: 'Call to Action', slug: 'cta', order: 7, extract: () => extractBalanced(html, '<section class="noice-overlay bg-bg8', 'section') },
  { name: 'Promotional Support', slug: 'support', order: 8, extract: () => extractBalanced(html, '<div class="xl:py-148 sm:py-80 py-40">', 'div') },
  { name: 'Blog', slug: 'blog', order: 9, extract: () => extractBalanced(html, '<section class="noice-overlay cardStacking"', 'section') },
  { name: 'Testimonials', slug: 'testimonials', order: 10, extract: () => {
    const blogEnd = html.indexOf('</section>', html.indexOf('cardStacking')) + '</section>'.length
    const afterBlog = html.substring(blogEnd)
    // Find the first div with class starting with "relative after:content-"
    const startTag = afterBlog.match(/<div\s+class="relative\s+after:content-[^"]*"/)
    if (!startTag) return null

    let depth = 0
    let pos = 0
    const re = /<(\/?div)(?:\s[^>]*)?>/gi
    let match
    while ((match = re.exec(afterBlog)) !== null) {
      if (match[1].startsWith('/')) {
        depth--
        if (depth === 0) {
          const end = match.index + match[0].length
          if (end > startTag.index) {
            return afterBlog.substring(startTag.index, end)
          }
        }
      } else {
        depth++
      }
    }
    return null
  }},
  { name: 'FAQ', slug: 'faq', order: 11, extract: () => extractBalanced(html, '<section class="xl:py-145 py-40 faq-dark"', 'section') },
  { name: 'Trusted Brands', slug: 'trusted', order: 12, extract: () => extractBalanced(html, '<section class="noice-overlay bg-linear-(--primary2-gradient)', 'section') },
  { name: "Let's Talk Popup", slug: 'popup', order: 13, extract: () => extractBalanced(html, '<div id="letsTalkPopup"', 'div') },
]

await prisma.homePageSection.deleteMany()
console.log('Cleared existing sections.\n')

let imported = 0
for (const s of sections) {
  const content = s.extract()
  if (!content) {
    console.log(`  SKIP: ${s.name} - not found`)
    continue
  }
  await prisma.homePageSection.create({
    data: {
      name: s.name,
      slug: s.slug,
      content,
      boxOrder: s.order,
      isActive: true,
      settings: '{}',
    },
  })
  imported++
  console.log(`  OK: ${s.name} (${s.slug}) - ${content.length} chars`)
}

console.log(`\nDone! ${imported} sections imported.`)
await prisma.$disconnect()
