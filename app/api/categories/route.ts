import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'categories:read')
  if (denied) return denied

  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true, dosageFormProducts: true, therapyWiseProducts: true } } },
  })
  const result = categories.map(c => ({
    ...c,
    _count: {
      products: c._count.products + c._count.dosageFormProducts + c._count.therapyWiseProducts,
      _raw: c._count,
    },
  }))
  return NextResponse.json(result)
}

export async function POST(request: Request) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'categories:write')
    if (denied) return denied

    const json = await request.json()
    const slug = json.slug || json.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const category = await prisma.category.create({
      data: { name: json.name, slug, type: json.type || 'dosage_form', pageSlug: json.pageSlug || '', parentId: json.parentId || null },
    })

    await logAudit(session.userId, 'category.create', 'categories', String(category.id), 'Created category', getClientIp(request))

    return NextResponse.json(category, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
