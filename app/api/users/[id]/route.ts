import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, hashPassword, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'users:read')
  if (denied) return denied

  const { id } = await params
  const user = await prisma.user.findUnique({
    where: { id: Number(id) },
    select: { id: true, email: true, name: true, role: true, roleId: true, isActive: true, lastLogin: true, createdAt: true, userRole: { select: { id: true, name: true, permissions: true } } },
  })
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(user)
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'users:write')
  if (denied) return denied

  const { id } = await params
  const userId = Number(id)
  const body = await request.json()

  const existing = await prisma.user.findUnique({ where: { id: userId } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const updateData: Record<string, unknown> = {}
  if (body.name !== undefined) updateData.name = body.name
  if (body.email !== undefined) {
    const emailTaken = await prisma.user.findFirst({ where: { email: body.email, id: { not: userId } } })
    if (emailTaken) return NextResponse.json({ error: 'Email already in use' }, { status: 409 })
    updateData.email = body.email
  }
  if (body.password) updateData.password = await hashPassword(body.password)
  if (body.roleId !== undefined) {
    updateData.roleId = body.roleId
    if (body.roleId) {
      const roleObj = await prisma.role.findUnique({ where: { id: body.roleId } })
      if (roleObj) updateData.role = roleObj.name.toLowerCase().replace(/\s+/g, '_')
    }
  }
  if (body.isActive !== undefined) updateData.isActive = body.isActive

  const user = await prisma.user.update({ where: { id: userId }, data: updateData, select: { id: true, email: true, name: true, role: true, roleId: true, isActive: true } })
  await logAudit(session.userId, 'user.update', 'user', String(userId), `Updated user: ${user.email}`, getClientIp(request))
  return NextResponse.json(user)
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'users:delete')
  if (denied) return denied

  const { id } = await params
  const userId = Number(id)
  if (userId === session.userId) return NextResponse.json({ error: 'Cannot delete yourself' }, { status: 400 })

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  await prisma.user.delete({ where: { id: userId } })
  await logAudit(session.userId, 'user.delete', 'user', String(userId), `Deleted user: ${user.email}`, getClientIp(_))
  return NextResponse.json({ success: true })
}
