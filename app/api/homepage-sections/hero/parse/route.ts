import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { parseSlidesFromHtml } from '@/lib/hero-slider'

export async function POST() {
  try {
    const section = await prisma.homePageSection.findFirst({ where: { slug: 'hero' } })
    if (!section) return NextResponse.json({ slides: [] })

    const slides = parseSlidesFromHtml(section.content)

    // Save parsed slides into settings
    await prisma.homePageSection.update({
      where: { id: section.id },
      data: { settings: JSON.stringify({ slides }) },
    })

    return NextResponse.json({ slides })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
