import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const products = await prisma.product.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true, image: true, composition: true, packing: true, categoryId: true },
  })
  return NextResponse.json(products)
}
