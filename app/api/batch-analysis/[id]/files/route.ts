import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'
import { writeFile, mkdir, unlink } from 'fs/promises'
import path from 'path'

const UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads', 'batch-analysis')

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:write')
  if (denied) return denied

  try {
    const { id } = await params
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 })
    }

    const batchAnalysis = await prisma.batchAnalysis.findUnique({ where: { id: Number(id) } })
    if (!batchAnalysis) return NextResponse.json({ error: 'Batch analysis not found' }, { status: 404 })

    await mkdir(UPLOAD_DIR, { recursive: true })

    const createdFiles = []
    for (const file of files) {
      if (file.type !== 'application/pdf') continue

      const ext = file.name.split('.').pop() || 'pdf'
      const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      const buffer = Buffer.from(await file.arrayBuffer())
      await writeFile(path.join(UPLOAD_DIR, safeName), buffer)

      const dbFile = await prisma.batchAnalysisFile.create({
        data: {
          batchAnalysisId: Number(id),
          fileName: safeName,
          originalName: file.name,
          fileUrl: `/uploads/batch-analysis/${safeName}`,
          fileSize: file.size,
          mimeType: file.type,
        },
      })
      createdFiles.push(dbFile)
    }

    await logAudit(session.userId, 'batch_analysis_file.create', 'batch_analysis_file', String(id), `Added ${createdFiles.length} file(s) to batch ${batchAnalysis.batchNumber}`, getClientIp(request))
    return NextResponse.json(createdFiles, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:delete')
  if (denied) return denied

  try {
    const { id } = await params
    const { fileId } = await request.json()

    const file = await prisma.batchAnalysisFile.findUnique({ where: { id: Number(fileId) } })
    if (!file) return NextResponse.json({ error: 'File not found' }, { status: 404 })

    const fileName = file.fileUrl.split('/').pop()
    if (fileName) {
      try { await unlink(path.join(UPLOAD_DIR, fileName)) } catch {}
    }

    await prisma.batchAnalysisFile.delete({ where: { id: Number(fileId) } })
    await logAudit(session.userId, 'batch_analysis_file.delete', 'batch_analysis_file', String(fileId), `Deleted file ${file.originalName}`, getClientIp(request))
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
