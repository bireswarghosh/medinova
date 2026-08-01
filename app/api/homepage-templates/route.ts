import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'settings:read')
  if (denied) return denied

  const templates = await prisma.homePageTemplate.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, description: true, isActive: true, createdAt: true, updatedAt: true },
  })
  return NextResponse.json(templates)
}

export async function POST(request: Request) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'settings:write')
    if (denied) return denied

    const json = await request.json()
    if (!json.name) return NextResponse.json({ error: 'Name is required' }, { status: 400 })

    const template = await prisma.homePageTemplate.create({
      data: {
        name: json.name,
        description: json.description || '',
        htmlContent: json.htmlContent || '',
        isActive: false,
      },
    })

    await logAudit(session.userId, 'homepage_template.create', 'homepage_template', String(template.id), `Created template: ${template.name}`, getClientIp(request))

    return NextResponse.json(template, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
