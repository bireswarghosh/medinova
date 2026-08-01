import { NextResponse } from 'next/server'
import { generateProductHtml } from '@/lib/generate-product-html'

export async function POST(request: Request) {
  try {
    const { id } = await request.json()
    if (!id) return NextResponse.json({ error: 'Product ID required' }, { status: 400 })
    const slug = await generateProductHtml(Number(id))
    return NextResponse.json({ success: true, slug })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
