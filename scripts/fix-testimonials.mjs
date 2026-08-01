import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

const page = await prisma.page.findUnique({ where: { slug: 'index' }, select: { content: true } })
let html = page.content
try { const j = JSON.parse(html); html = j.content || html } catch {}

// Find blog section end
const blogEndIdx = html.indexOf('</section>', html.indexOf('cardStacking')) + '</section>'.length
const afterBlog = html.substring(blogEndIdx)

// Find all matching divs after blog
const re = /<div\s+class="relative\s+overflow-hidden[^"]*"[^>]*>/g
let match
let candidates = []
while ((match = re.exec(afterBlog)) !== null) {
  candidates.push({ idx: match.index, full: match[0] })
}
console.log(`Found ${candidates.length} candidate divs after blog`)
for (const c of candidates) {
  console.log(`  at pos ${c.idx}: ${c.full.substring(0, 100)}`)
}

// The testimonials div should be the first one that wraps a section
// Actually let me look at the raw HTML around that area
const afterBlog500 = html.substring(blogEndIdx, blogEndIdx + 1500)
console.log('\nAfter blog (500 chars):')
console.log(afterBlog500)
await prisma.$disconnect()
