import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'
import fs from 'fs'
import path from 'path'

async function generatePublicMenuData() {
  const items = await prisma.menuItem.findMany({
    where: { parentId: null, isActive: true },
    include: {
      children: { where: { isActive: true }, include: { children: { where: { isActive: true } } } },
    },
    orderBy: { position: 'asc' },
  })
  const json = JSON.stringify(items)
  const targets = [
    path.join(process.cwd(), '..', 'webfront', 'menu-data.json'),
    path.join(process.cwd(), 'public', 'menu-data.json'),
  ]
  for (const p of targets) {
    try { fs.writeFileSync(p, json, 'utf8') } catch {}
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'menu:read')
  if (denied) return denied

  const { id } = await params
  const item = await prisma.menuItem.findUnique({
    where: { id: Number(id) },
    include: { children: { include: { children: true } } },
  })
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(item)
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'menu:write')
  if (denied) return denied

  try {
    const { id } = await params
    const json = await request.json()
    const data: any = {}
    if (json.label !== undefined) data.label = json.label
    if (json.url !== undefined) data.url = json.url
    if (json.target !== undefined) data.target = json.target
    if (json.icon !== undefined) data.icon = json.icon
    if (json.parentId !== undefined) data.parentId = json.parentId || null
    if (json.position !== undefined) data.position = Number(json.position) || 0
    if (json.menu !== undefined) data.menu = json.menu
    if (json.isActive !== undefined) data.isActive = json.isActive
    const item = await prisma.menuItem.update({ where: { id: Number(id) }, data })
    await logAudit(session.userId, 'menu.update', 'menu', id, `Updated: ${item.label}`, getClientIp(request))
    await generatePublicMenuData()
    return NextResponse.json(item)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

async function deleteChildren(parentId: number) {
  const children = await prisma.menuItem.findMany({ where: { parentId } })
  for (const child of children) {
    await deleteChildren(child.id)
    await prisma.menuItem.delete({ where: { id: child.id } })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'menu:delete')
  if (denied) return denied

  const { id } = await params
  const item = await prisma.menuItem.findUnique({ where: { id: Number(id) } })
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  await deleteChildren(Number(id))
  await prisma.menuItem.delete({ where: { id: Number(id) } })
  await logAudit(session.userId, 'menu.delete', 'menu', id, `Deleted: ${item.label}`, getClientIp(request))
  await generatePublicMenuData()
  return NextResponse.json({ success: true })
}
