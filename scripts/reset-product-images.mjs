import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

// These kept their original custom images (not the default placeholder)
const preserveIds = new Set([1048, 1049, 1050, 1051, 1052, 1053, 1372])

const result = await prisma.product.updateMany({
  where: { id: { notIn: [...preserveIds] } },
  data: {
    image: '/Products/product_1771586315.jpg',
    galleryImages: '[]'
  }
})

console.log(`Reset ${result.count} products to default image/gallery`)
await prisma.$disconnect()
