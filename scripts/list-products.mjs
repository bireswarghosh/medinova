import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
const products = await prisma.product.findMany({ orderBy: { name: 'asc' } })
console.log(JSON.stringify(products.map(p => ({ id: p.id, name: p.name, slug: p.slug, image: p.image, galleryImages: p.galleryImages }))))
await prisma.$disconnect()
