import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

function getDefaultRobots(): string {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'
  return `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: ${baseUrl}/sitemap.xml`
}

export async function GET() {
  try {
    const setting = await prisma.siteSetting.findUnique({ where: { key: 'robots.txt' } })
    const content = setting?.value || getDefaultRobots()
    return new NextResponse(content, {
      headers: { 'Content-Type': 'text/plain' },
    })
  } catch {
    return new NextResponse(getDefaultRobots(), {
      headers: { 'Content-Type': 'text/plain' },
    })
  }
}

export async function PUT(request: Request) {
  try {
    const { content } = await request.json()
    await prisma.siteSetting.upsert({
      where: { key: 'robots.txt' },
      update: { value: content },
      create: { key: 'robots.txt', value: content },
    })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
