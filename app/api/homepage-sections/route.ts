import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const sections = await prisma.homePageSection.findMany({
      orderBy: { boxOrder: 'asc' },
    })
    return NextResponse.json(sections)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, slug, content } = body
    if (!name || !slug) return NextResponse.json({ error: 'name and slug required' }, { status: 400 })

    const maxOrder = await prisma.homePageSection.aggregate({ _max: { boxOrder: true } })
    const nextOrder = (maxOrder._max.boxOrder ?? 0) + 1

    const section = await prisma.homePageSection.create({
      data: { name, slug, content: content || '', boxOrder: nextOrder, isActive: true, settings: '{}' },
    })
    return NextResponse.json(section, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
