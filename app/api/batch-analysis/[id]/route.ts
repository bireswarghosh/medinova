import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:read')
  if (denied) return denied

  const { id } = await params
  const analysis = await prisma.batchAnalysis.findUnique({
    where: { id: Number(id) },
    include: {
      product: { select: { id: true, name: true, slug: true, image: true, composition: true, packing: true } },
      files: { orderBy: { createdAt: 'desc' } },
    },
  })
  if (!analysis) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(analysis)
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
    if (json.batchNumber !== undefined) data.batchNumber = json.batchNumber
    if (json.expDate !== undefined) data.expDate = json.expDate
    if (json.hsn !== undefined) data.hsn = json.hsn
    if (json.mrp !== undefined) data.mrp = json.mrp
    if (json.notes !== undefined) data.notes = json.notes
    if (json.isActive !== undefined) data.isActive = json.isActive

    const analysis = await prisma.batchAnalysis.update({
      where: { id: Number(id) },
      data,
      include: { files: true },
    })
    await logAudit(session.userId, 'batch_analysis.update', 'batch_analysis', String(id), `Updated batch ${analysis.batchNumber}`, getClientIp(request))
    return NextResponse.json(analysis)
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
  const analysis = await prisma.batchAnalysis.findUnique({ where: { id: Number(id) }, include: { files: true } })
  await prisma.batchAnalysis.delete({ where: { id: Number(id) } })
  await logAudit(session.userId, 'batch_analysis.delete', 'batch_analysis', id, `Deleted batch ${analysis?.batchNumber ?? 'unknown'}`, getClientIp(request))
  return NextResponse.json({ success: true })
}
