import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'roles:read')
  if (denied) return denied

  const roles = await prisma.role.findMany({
    include: { _count: { select: { users: true } } },
    orderBy: { id: 'asc' },
  })
  return NextResponse.json(roles)
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'roles:write')
  if (denied) return denied

  const { name, description, permissions, isDefault } = await request.json()
  if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 })

  const existing = await prisma.role.findUnique({ where: { name } })
  if (existing) return NextResponse.json({ error: 'Role name already exists' }, { status: 409 })

  const role = await prisma.role.create({
    data: {
      name,
      description: description || '',
      permissions: JSON.stringify(permissions || []),
      isDefault: isDefault || false,
    },
  })

  await logAudit(session.userId, 'role.create', 'role', String(role.id), `Created role: ${name}`, getClientIp(request))
  return NextResponse.json(role, { status: 201 })
}
