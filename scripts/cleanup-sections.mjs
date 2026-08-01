import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
await prisma.homePageSection.deleteMany()
console.log('Cleaned up HomePageSection records')
await prisma.$disconnect()
