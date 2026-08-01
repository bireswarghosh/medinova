import { NextResponse } from 'next/server'
import { generateHeroHtml } from '@/lib/hero-slider'

export async function POST(request: Request) {
  try {
    const { slides } = await request.json()
    if (!Array.isArray(slides)) {
      return NextResponse.json({ error: 'slides array required' }, { status: 400 })
    }
    const html = generateHeroHtml(slides)
    return NextResponse.json({ html })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
