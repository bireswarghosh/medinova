import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, logAudit, getClientIp } from '@/lib/auth'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const keys = await prisma.aIApiKey.findMany({ orderBy: { createdAt: 'desc' } })
  const masked = keys.map(k => ({
    ...k,
    apiKey: '****' + k.apiKey.slice(-4),
  }))
  return NextResponse.json(masked)
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const json = await request.json()
  const key = await prisma.aIApiKey.create({
    data: {
      provider: json.provider,
      apiKey: json.apiKey,
      model: json.model || '',
    },
  })
  await logAudit(session.userId, 'ai_chat.api_key.create', 'AIApiKey', String(key.id), `Added ${json.provider} key`, getClientIp(request))
  return NextResponse.json({ ...key, apiKey: '****' + key.apiKey.slice(-4) }, { status: 201 })
}
