import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function GET() {
  let config = await prisma.aIChatConfig.findFirst()
  if (!config) {
    config = await prisma.aIChatConfig.create({ data: {} })
  }
  let quickQuestions: string[] = []
  try { quickQuestions = JSON.parse(config.quickQuestions || '[]') } catch {}
  return NextResponse.json({ ...config, quickQuestions })
}

export async function PUT(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const json = await request.json()
  let config = await prisma.aIChatConfig.findFirst()
  if (!config) {
    config = await prisma.aIChatConfig.create({ data: {} })
  }

  const updateData: Record<string, unknown> = {
    welcomeMessage: json.welcomeMessage ?? config.welcomeMessage,
    systemPrompt: json.systemPrompt ?? config.systemPrompt,
    maxTokens: json.maxTokens ?? config.maxTokens,
    temperature: json.temperature ?? config.temperature,
    isActive: json.isActive ?? config.isActive,
  }
  if (json.quickQuestions !== undefined) {
    updateData.quickQuestions = JSON.stringify(json.quickQuestions)
  }

  config = await prisma.aIChatConfig.update({
    where: { id: config.id },
    data: updateData,
  })

  let quickQuestions: string[] = []
  try { quickQuestions = JSON.parse(config.quickQuestions || '[]') } catch {}
  return NextResponse.json({ ...config, quickQuestions })
}
