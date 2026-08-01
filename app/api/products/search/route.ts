import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search')
  if (!search) return NextResponse.json([])

  const products = await prisma.product.findMany({
    where: {
      OR: [
        { name: { contains: search } },
        { composition: { contains: search } },
        { packing: { contains: search } },
      ],
    },
    select: { id: true, name: true, slug: true, composition: true, packing: true, image: true, categoryId: true },
    orderBy: { name: 'asc' },
    take: 100,
  })
  return NextResponse.json(products)
}
