import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'
import fs from 'fs'
import path from 'path'

export const dynamic = 'force-dynamic'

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

export async function GET(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'menu:read')
  if (denied) return denied

  const { searchParams } = new URL(request.url)
  const menu = searchParams.get('menu') || 'main'
  const items = await prisma.menuItem.findMany({
    where: { parentId: null, menu },
    include: {
      children: {
        include: { children: true },
      },
    },
    orderBy: { position: 'asc' },
  })
  await generatePublicMenuData()
  return NextResponse.json(items)
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'menu:write')
  if (denied) return denied

  try {
    const json = await request.json()

    // Bulk reorder: { updates: [{ id, position, parentId }] }
    if (json.updates && Array.isArray(json.updates)) {
      for (const u of json.updates) {
        await prisma.menuItem.update({
          where: { id: u.id },
          data: { position: u.position, parentId: u.parentId ?? undefined },
        })
      }
      await logAudit(session.userId, 'menu.reorder', 'menu', 'bulk', `Reordered ${json.updates.length} items`, getClientIp(request))
      await generatePublicMenuData()
      return NextResponse.json({ success: true })
    }

    // Single create
    const slug = json.slug || json.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const item = await prisma.menuItem.create({
      data: {
        label: json.label, url: json.url || '/', target: json.target || '',
        icon: json.icon || '',
        parentId: json.parentId || null,
        position: json.position || 0, menu: json.menu || 'main',
        isActive: json.isActive ?? true,
      },
    })
    await logAudit(session.userId, 'menu.create', 'menu', String(item.id), `Created: ${item.label}`, getClientIp(request))
    await generatePublicMenuData()
    return NextResponse.json(item, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
