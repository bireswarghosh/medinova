import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
const section = await prisma.homePageSection.findFirst({ where: { slug: 'hero' } })
console.log(section.content)
await prisma.$disconnect()
