import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission } from '@/lib/auth'
import { generateProductHtml } from '@/lib/generate-product-html'

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:write')
  if (denied) return denied

  try {
    const products = await prisma.product.findMany({ select: { id: true, slug: true, name: true } })
    const generated: { id: number; slug: string; name: string }[] = []
    const skipped: { id: number; slug: string; name: string }[] = []
    const errors: { id: number; slug: string; error: string }[] = []

    for (const product of products) {
      if (!product.slug) { skipped.push(product); continue }
      try {
        await generateProductHtml(product.id)
        generated.push(product)
      } catch (err: any) {
        errors.push({ id: product.id, slug: product.slug, error: err.message })
      }
    }

    return NextResponse.json({ generated: generated.length, skipped: skipped.length, errors: errors.length, errorDetails: errors })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
