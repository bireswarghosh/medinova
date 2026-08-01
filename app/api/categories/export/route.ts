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
  const denied = await requirePermission(session.userId, 'categories:read')
  if (denied) return denied

  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')

  const where: any = {}
  if (type && type !== 'all') where.type = type

  const categories = await prisma.category.findMany({
    where,
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true } } },
  })

  const headers = ['name', 'slug', 'type']
  const rows = categories.map(c => [
    c.name,
    c.slug,
    c.type,
  ].map(escapeCSV).join(','))

  const csv = '\uFEFF' + headers.join(',') + '\n' + rows.join('\n')
  const typeLabel = type && type !== 'all' ? `-${type.replace('_', '-')}` : ''

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="categories${typeLabel}-export-${Date.now()}.csv"`,
    },
  })
}
