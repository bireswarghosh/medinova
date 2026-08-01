import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'roles:read')
  if (denied) return denied

  const { id } = await params
  const role = await prisma.role.findUnique({
    where: { id: Number(id) },
    include: { _count: { select: { users: true } }, users: { select: { id: true, name: true, email: true } } },
  })
  if (!role) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(role)
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'roles:write')
  if (denied) return denied

  const { id } = await params
  const roleId = Number(id)
  const body = await request.json()

  const existing = await prisma.role.findUnique({ where: { id: roleId } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const updateData: Record<string, unknown> = {}
  if (body.name !== undefined) {
    const nameTaken = await prisma.role.findFirst({ where: { name: body.name, id: { not: roleId } } })
    if (nameTaken) return NextResponse.json({ error: 'Role name already exists' }, { status: 409 })
    updateData.name = body.name
  }
  if (body.description !== undefined) updateData.description = body.description
  if (body.permissions !== undefined) updateData.permissions = JSON.stringify(body.permissions)
  if (body.isDefault !== undefined) updateData.isDefault = body.isDefault

  const role = await prisma.role.update({ where: { id: roleId }, data: updateData })
  await logAudit(session.userId, 'role.update', 'role', String(roleId), `Updated role: ${role.name}`, getClientIp(request))
  return NextResponse.json(role)
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'roles:delete')
  if (denied) return denied

  const { id } = await params
  const roleId = Number(id)
  const role = await prisma.role.findUnique({ where: { id: roleId }, include: { _count: { select: { users: true } } } })
  if (!role) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (role._count.users > 0) return NextResponse.json({ error: `Cannot delete role with ${role._count.users} assigned users. Reassign them first.` }, { status: 400 })

  await prisma.role.delete({ where: { id: roleId } })
  await logAudit(session.userId, 'role.delete', 'role', String(roleId), `Deleted role: ${role.name}`, getClientIp(_))
  return NextResponse.json({ success: true })
}
