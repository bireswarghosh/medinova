import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

export const dynamic = 'force-dynamic'

const FRONTEND_DIR = path.resolve(process.cwd(), '..', 'webfront')

async function writeSiteSettingsFile(allSettings: Record<string, string>) {
  const siteKeys = [
    'site_logo', 'favicon_url', 'site_name', 'site_tagline',
    'header_font', 'body_font',
    'primary_color', 'secondary_color',
  ]
  const siteSettings: Record<string, string> = {}
  for (const k of siteKeys) {
    if (allSettings[k]) siteSettings[k] = allSettings[k]
  }
  const content = JSON.stringify(siteSettings, null, 2)
  try {
    await writeFile(path.join(FRONTEND_DIR, 'site-settings.json'), content, 'utf-8')
  } catch {}
}

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'settings:read')
  if (denied) return denied

  const settings = await prisma.setting.findMany()
  const obj: Record<string, string> = {}
  for (const s of settings) obj[s.key] = s.value
  return NextResponse.json(obj)
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'settings:write')
  if (denied) return denied

  try {
    const body = await request.json()
    for (const [key, value] of Object.entries(body)) {
      if (typeof value !== 'string') continue
      await prisma.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      })
    }
    // Write site-settings.json for frontend consumption
    const allSettings: Record<string, string> = {}
    for (const [key, value] of Object.entries(body)) {
      if (typeof value === 'string') allSettings[key] = value
    }
    // Merge with existing DB settings for complete file
    const dbSettings = await prisma.setting.findMany()
    for (const s of dbSettings) {
      if (!allSettings[s.key]) allSettings[s.key] = s.value
    }
    await writeSiteSettingsFile(allSettings)

    await logAudit(session.userId, 'settings.update', 'settings', '', `Updated ${Object.keys(body).length} settings`, getClientIp(request))
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
