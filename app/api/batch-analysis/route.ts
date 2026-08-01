import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:read')
  if (denied) return denied

  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search')
  const where: any = {}
  if (search) where.product = { name: { contains: search } }

  const analyses = await prisma.batchAnalysis.findMany({
    where,
    include: {
      product: { select: { id: true, name: true, slug: true, image: true, composition: true, packing: true } },
      files: true,
    },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(analyses)
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:write')
  if (denied) return denied

  try {
    const json = await request.json()
    const analysis = await prisma.batchAnalysis.create({
      data: {
        productId: Number(json.productId),
        batchNumber: json.batchNumber,
        expDate: json.expDate || '',
        hsn: json.hsn || '',
        mrp: json.mrp || '',
        notes: json.notes || '',
      },
      include: { files: true },
    })
    await logAudit(session.userId, 'batch_analysis.create', 'batch_analysis', String(analysis.id), `Created batch ${analysis.batchNumber}`, getClientIp(request))
    return NextResponse.json(analysis, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
