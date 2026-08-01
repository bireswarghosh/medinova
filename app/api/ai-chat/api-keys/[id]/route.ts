import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, logAudit, getClientIp } from '@/lib/auth'

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const json = await request.json()
  const key = await prisma.aIApiKey.update({
    where: { id: Number(id) },
    data: {
      provider: json.provider ?? undefined,
      apiKey: json.apiKey ?? undefined,
      model: json.model ?? undefined,
      isActive: json.isActive ?? undefined,
    },
  })
  await logAudit(session.userId, 'ai_chat.api_key.update', 'AIApiKey', id, `Updated ${key.provider} key`, getClientIp(request))
  return NextResponse.json({ ...key, apiKey: '****' + key.apiKey.slice(-4) })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const key = await prisma.aIApiKey.delete({ where: { id: Number(id) } })
  await logAudit(session.userId, 'ai_chat.api_key.delete', 'AIApiKey', id, `Deleted ${key.provider} key`, getClientIp(request))
  return NextResponse.json({ ok: true })
}
