import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, hashPassword, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'users:read')
  if (denied) return denied

  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, roleId: true, isActive: true, lastLogin: true, createdAt: true, userRole: { select: { id: true, name: true, permissions: true } } },
    orderBy: { id: 'asc' },
  })
  return NextResponse.json(users)
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'users:write')
  if (denied) return denied

  const { email, name, password, roleId, isActive } = await request.json()
  if (!email || !name || !password) {
    return NextResponse.json({ error: 'Email, name, and password are required' }, { status: 400 })
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) return NextResponse.json({ error: 'Email already exists' }, { status: 409 })

  const hashedPassword = await hashPassword(password)
  const roleObj = roleId ? await prisma.role.findUnique({ where: { id: roleId } }) : null

  const user = await prisma.user.create({
    data: {
      email,
      name,
      password: hashedPassword,
      role: roleObj?.name?.toLowerCase().replace(/\s+/g, '_') || 'admin',
      roleId: roleId || null,
      isActive: isActive !== false,
    },
    select: { id: true, email: true, name: true, role: true, roleId: true, isActive: true, createdAt: true },
  })

  await logAudit(session.userId, 'user.create', 'user', String(user.id), `Created user: ${email}`, getClientIp(request))
  return NextResponse.json(user, { status: 201 })
}
