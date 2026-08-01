import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { copyFile } from 'fs/promises'
import path from 'path'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

const PUBLIC_DIR = path.resolve(process.cwd(), '..', 'webfront')

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:write')
  if (denied) return denied

  try {
    const { id } = await request.json()
    const original = await prisma.product.findUnique({ where: { id: Number(id) } })
    if (!original) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

    let baseSlug = original.slug + '-copy'
    let slug = baseSlug
    let counter = 1
    while (await prisma.product.findUnique({ where: { slug } })) {
      slug = baseSlug + '-' + counter
      counter++
    }

    const duplicate = await prisma.product.create({
      data: {
        name: original.name + ' (Copy)',
        slug,
        composition: original.composition,
        packing: original.packing,
        image: original.image,
        galleryImages: original.galleryImages,
        description: original.description,
        categoryId: original.categoryId,
        dosageFormId: original.dosageFormId,
        therapyWiseId: original.therapyWiseId,
        sortOrder: original.sortOrder,
        tags: original.tags,
        metaTitle: original.metaTitle,
        metaDesc: original.metaDesc,
      },
    })

    const srcFile = path.join(PUBLIC_DIR, original.slug)
    const destFile = path.join(PUBLIC_DIR, slug)
    try {
      await copyFile(srcFile, destFile)
    } catch {
      // original file may not exist, skip
    }

    await logAudit(session.userId, 'product.create', 'product', String(duplicate.id), `Duplicated from: ${original.name}`, getClientIp(request))
    return NextResponse.json(duplicate, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
