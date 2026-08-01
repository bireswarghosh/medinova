import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
const page = await prisma.page.findUnique({ where: { slug: 'index' }, select: { content: true } })
let c = page.content
try { const j = JSON.parse(c); c = j.content || c } catch {}
// Save raw HTML to file
const fs = await import('fs')
fs.writeFileSync('scripts/homepage-raw.html', c)
console.log('Content length:', c.length)
// Print section markers
const sections = c.match(/<section[^>]*class="[^"]*"/gi)
if (sections) sections.forEach(s => console.log(s))
// Print all h2 headings
const h2 = c.match(/<h2[^>]*>[\s\S]*?<\/h2>/gi)
if (h2) h2.forEach(h => console.log(h.replace(/<[^>]+>/g, '').trim()))
await prisma.$disconnect()
