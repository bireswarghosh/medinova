import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { unlink } from 'fs/promises'
import path from 'path'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'
import { generateProductHtml } from '@/lib/generate-product-html'

const PUBLIC_DIR = path.resolve(process.cwd(), '..', 'webfront')

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:read')
  if (denied) return denied

  const { id } = await params
  const product = await prisma.product.findUnique({ where: { id: Number(id) }, include: { category: true, dosageForm: true, therapyWise: true } })
  if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(product)
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:write')
  if (denied) return denied

  try {
    const { id } = await params
    const json = await request.json()
    const data: any = {}
    if (json.name !== undefined) data.name = json.name
    if (json.slug !== undefined) data.slug = json.slug
    if (json.composition !== undefined) data.composition = json.composition
    if (json.packing !== undefined) data.packing = json.packing
    if (json.price !== undefined) data.price = json.price
    if (json.image !== undefined) data.image = json.image
    if (json.galleryImages !== undefined) data.galleryImages = json.galleryImages
    if (json.description !== undefined) data.description = json.description
    if (json.categoryId !== undefined) data.categoryId = json.categoryId || null
    if (json.dosageFormId !== undefined) data.dosageFormId = json.dosageFormId || null
    if (json.therapyWiseId !== undefined) data.therapyWiseId = json.therapyWiseId || null
    if (json.sortOrder !== undefined) data.sortOrder = Number(json.sortOrder) || 0
    if (json.tags !== undefined) data.tags = json.tags
    if (json.metaTitle !== undefined) data.metaTitle = json.metaTitle
    if (json.metaDesc !== undefined) data.metaDesc = json.metaDesc
    const product = await prisma.product.update({ where: { id: Number(id) }, data })
    try { await generateProductHtml(product.id) } catch {}
    await logAudit(session.userId, 'product.update', 'product', String(id), `Updated: ${product.name}`, getClientIp(request))
    return NextResponse.json(product)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:delete')
  if (denied) return denied

  const { id } = await params
  const product = await prisma.product.findUnique({ where: { id: Number(id) } })
  await prisma.product.delete({ where: { id: Number(id) } })
  await logAudit(session.userId, 'product.delete', 'product', id, `Deleted: ${product?.name ?? 'unknown'}`, getClientIp(request))
  if (product?.slug) {
    try { await unlink(path.join(PUBLIC_DIR, product.slug)) } catch {}
  }
  return NextResponse.json({ success: true })
}
