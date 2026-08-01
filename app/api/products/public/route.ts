import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const pageSlug = searchParams.get('pageSlug')
  if (!pageSlug) return NextResponse.json({ products: [], category: null })

  const category = await prisma.category.findFirst({
    where: { pageSlug },
    select: { id: true, name: true, slug: true, type: true, pageSlug: true },
  })
  if (!category) return NextResponse.json({ products: [], category: null })

  const products = await prisma.product.findMany({
    where: {
      OR: [
        { dosageFormId: category.id },
        { therapyWiseId: category.id },
        { categoryId: category.id },
      ],
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      composition: true,
      packing: true,
      image: true,
    },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })

  return NextResponse.json({ products, category })
}
