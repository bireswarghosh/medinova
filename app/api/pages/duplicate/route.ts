import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { copyFile } from 'fs/promises'
import path from 'path'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

const PUBLIC_DIR = path.resolve(process.cwd(), '..', 'webfront')

export async function POST(request: Request) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'pages:write')
    if (denied) return denied

    const { id } = await request.json()
    const original = await prisma.page.findUnique({ where: { id: Number(id) } })
    if (!original) return NextResponse.json({ error: 'Page not found' }, { status: 404 })

    let baseSlug = original.slug + '-copy'
    let slug = baseSlug
    let counter = 1
    while (await prisma.page.findUnique({ where: { slug } })) {
      slug = baseSlug + '-' + counter
      counter++
    }

    const duplicate = await prisma.page.create({
      data: {
        title: original.title + ' (Copy)',
        slug,
        content: original.content,
        tags: original.tags,
        metaTitle: original.metaTitle,
        metaDesc: original.metaDesc,
        isActive: original.isActive,
      },
    })

    const srcFile = path.join(PUBLIC_DIR, original.slug)
    const destFile = path.join(PUBLIC_DIR, slug)
    try {
      await copyFile(srcFile, destFile)
    } catch {}

    await logAudit(session.userId, 'page.create', 'page', String(duplicate.id), 'Duplicated page', getClientIp(request))

    return NextResponse.json(duplicate, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
