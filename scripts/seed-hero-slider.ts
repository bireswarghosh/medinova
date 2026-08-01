import { PrismaClient } from '@prisma/client'
import { generateHeroHtml } from '../lib/hero-slider'

const prisma = new PrismaClient()

async function main() {
  const slides = [
    {
      id: 'slide-1',
      bgImage: 'https://appstrice.com/site/public/storage/magic-editor/1766405707.pic1.png',
      bgColor: 'background:linear-gradient(135deg,#0d1b2a 0%,#1b2838 40%,#1a237e 100%);',
      subtitle: 'Welcome to Ethics Medinova',
      heading: 'Trusted Pharmaceutical Manufacturing Partner',
      description: 'WHO-GMP certified manufacturer of 680+ pharmaceutical products. We provide PCD pharma franchise, third-party manufacturing, and contract manufacturing services across India.',
      buttonText: 'Free Consultation',
      buttonLink: 'contact-us',
      rightImage: 'https://appstrice.com/site/public/storage/magic-editor/1766405706.1.png',
      stat1Value: '680+',
      stat1Label: 'Products Range',
      stat2Value: '18+',
      stat2Label: 'Years of Experience',
      videoUrl: 'https://www.youtube.com/embed/tVphpcFHGaI',
      isActive: true,
    },
    {
      id: 'slide-2',
      bgImage: '',
      bgColor: 'background:linear-gradient(135deg,#004540 0%,#00695c 40%,#00897b 100%);',
      subtitle: 'Quality You Can Trust',
      heading: 'WHO-GMP Certified Manufacturing Facilities',
      description: 'Our state-of-the-art manufacturing units adhere to the highest quality standards. From formulation to packaging, every step is monitored for excellence.',
      buttonText: 'Explore Products',
      buttonLink: 'products',
      rightImage: '',
      stat1Value: '10+',
      stat1Label: 'Manufacturing Units',
      stat2Value: '50+',
      stat2Label: 'Therapeutic Categories',
      videoUrl: '',
      isActive: true,
    },
  ]

  const html = generateHeroHtml(slides)

  await prisma.homePageSection.deleteMany({ where: { slug: 'hero' } })

  const section = await prisma.homePageSection.create({
    data: {
      name: 'Hero Slider',
      slug: 'hero',
      content: html,
      settings: JSON.stringify({ slides }),
      boxOrder: 1,
      isActive: true,
    },
  })

  console.log(`Hero section created (id=${section.id})`)
  console.log(`Generated HTML length: ${html.length} chars`)
  console.log(`Slides: ${slides.length}`)

  await prisma.$disconnect()
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
