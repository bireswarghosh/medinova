import { prisma } from '../lib/prisma'
import { parseSlidesFromHtml, generateHeroHtml } from '../lib/hero-slider'

async function main() {
  const section = await prisma.homePageSection.findFirst({ where: { slug: 'hero' } })
  if (!section) { console.error('No hero section found'); process.exit(1) }

  const slides = parseSlidesFromHtml(section.content)
  console.log(`Parsed ${slides.length} slides`)

  const html = generateHeroHtml(slides)
  console.log(`Generated HTML (${html.length} chars)`)

  console.log('Has pagination:', html.includes('hero-slider-pagination-1'))
  console.log('Has play video:', html.includes('Play Video'))
  console.log('Has position relative:', html.includes('position:relative'))

  await prisma.homePageSection.update({
    where: { id: section.id },
    data: {
      content: html,
      settings: JSON.stringify({ slides }),
    },
  })
  console.log('Saved to DB')
}

main().catch(console.error).finally(() => prisma.$disconnect())
