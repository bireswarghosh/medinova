import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission } from '@/lib/auth'

export const dynamic = 'force-dynamic'

function escapeCSV(value: string): string {
  if (!value) return ''
  if (value.includes(',') || value.includes('"') || value.includes('\n') || value.includes('\r')) {
    return '"' + value.replace(/"/g, '""') + '"'
  }
  return value
}

export async function GET(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:read')
  if (denied) return denied

  const { searchParams } = new URL(request.url)
  const categoryId = searchParams.get('categoryId')
  const dosageFormId = searchParams.get('dosageFormId')
  const therapyWiseId = searchParams.get('therapyWiseId')
  const search = searchParams.get('search')

  const where: any = {}
  if (categoryId) where.categoryId = Number(categoryId)
  if (dosageFormId) where.dosageFormId = Number(dosageFormId)
  if (therapyWiseId) where.therapyWiseId = Number(therapyWiseId)
  if (search) where.name = { contains: search }

    const products = await prisma.product.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
    })

    const categories = await prisma.category.findMany()
    const catMap = new Map<number, string>()
    for (const c of categories) catMap.set(c.id, c.name)

    const headers = ['name', 'slug', 'composition', 'packing', 'price', 'dosageForm', 'therapyWise', 'image', 'galleryImages', 'description', 'isActive', 'sortOrder', 'tags', 'metaTitle', 'metaDesc']

    const rows = products.map(p => [
      p.name,
      p.slug,
      p.composition,
      p.packing,
      p.price || '',
      p.dosageFormId ? (catMap.get(p.dosageFormId) || '') : '',
      p.therapyWiseId ? (catMap.get(p.therapyWiseId) || '') : '',
      p.image,
      p.galleryImages,
      p.description,
      p.isActive ? 'true' : 'false',
      String(p.sortOrder),
      p.tags,
      p.metaTitle,
      p.metaDesc,
    ].map(escapeCSV).join(','))

  const csv = '\uFEFF' + headers.join(',') + '\n' + rows.join('\n')

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="products-export-${Date.now()}.csv"`,
    },
  })
}
