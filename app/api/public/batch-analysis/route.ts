import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const productId = searchParams.get('productId')
  const categoryId = searchParams.get('categoryId')
  const batchNumber = searchParams.get('batchNumber')

  const where: any = {}
  if (productId) where.productId = Number(productId)
  if (batchNumber) where.batchNumber = { contains: batchNumber }
  if (categoryId) where.product = { categoryId: Number(categoryId) }

  const analyses = await prisma.batchAnalysis.findMany({
    where,
    include: {
      product: {
        select: { id: true, name: true, slug: true, image: true, composition: true, packing: true, categoryId: true },
      },
      files: { select: { id: true, originalName: true, fileUrl: true, fileSize: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(analyses)
}
