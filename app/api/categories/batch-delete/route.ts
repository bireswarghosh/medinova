import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'categories:delete')
  if (denied) return denied

  try {
    const { ids } = await request.json()
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'ids array required' }, { status: 400 })
    }

    const categories = await prisma.category.findMany({ where: { id: { in: ids } } })
    await prisma.category.deleteMany({ where: { id: { in: ids } } })

    for (const cat of categories) {
      await logAudit(session.userId, 'category.delete', 'categories', String(cat.id), `Deleted: ${cat.name}`, getClientIp(request))
    }

    return NextResponse.json({ success: true, deleted: categories.length })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
