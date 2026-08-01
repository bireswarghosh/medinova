import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { unlink } from 'fs/promises'
import path from 'path'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

const PUBLIC_DIR = path.resolve(process.cwd(), '..', 'webfront')

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:delete')
  if (denied) return denied

  try {
    const { ids } = await request.json()
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'ids array required' }, { status: 400 })
    }

    const products = await prisma.product.findMany({ where: { id: { in: ids } } })
    await prisma.product.deleteMany({ where: { id: { in: ids } } })

    for (const product of products) {
      await logAudit(session.userId, 'product.delete', 'product', String(product.id), `Deleted: ${product.name}`, getClientIp(request))
      if (product.slug) {
        try { await unlink(path.join(PUBLIC_DIR, product.slug)) } catch {}
      }
    }

    return NextResponse.json({ success: true, deleted: products.length })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
