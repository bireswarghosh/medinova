import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'
import { generateProductHtml } from '@/lib/generate-product-html'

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
    include: { category: true, dosageForm: true, therapyWise: true },
    orderBy: { sortOrder: 'asc' },
  })
  return NextResponse.json(products)
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:write')
  if (denied) return denied

  try {
    const json = await request.json()
    const slug = json.slug || json.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const product = await prisma.product.create({
      data: {
        name: json.name, slug, composition: json.composition || '',
        packing: json.packing || '', price: json.price || '', image: json.image || '',
        galleryImages: json.galleryImages || '[]',
        description: json.description || '', categoryId: json.categoryId || null,
        dosageFormId: json.dosageFormId || null,
        therapyWiseId: json.therapyWiseId || null,
        sortOrder: json.sortOrder || 0,
        tags: json.tags || '[]',
        metaTitle: json.metaTitle || '', metaDesc: json.metaDesc || '',
      },
    })
    try { await generateProductHtml(product.id) } catch {}
    await logAudit(session.userId, 'product.create', 'product', String(product.id), `Created: ${product.name}`, getClientIp(request))
    return NextResponse.json(product, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
