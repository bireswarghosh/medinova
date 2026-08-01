import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
const section = await prisma.homePageSection.findFirst({ where: { slug: 'testimonials' } })
if (section) {
  console.log('Length:', section.content.length)
  console.log('Ends with:', section.content.substring(section.content.length - 200))
}
await prisma.$disconnect()
