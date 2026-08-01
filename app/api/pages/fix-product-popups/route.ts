import { NextResponse } from 'next/server'
import { writeFile } from 'fs/promises'
import path from 'path'
import { getSession, requirePermission } from '@/lib/auth'
import { replaceProductInfoPopup } from '@/lib/generate-product-html'
import { prisma } from '@/lib/prisma'

export async function POST() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:write')
  if (denied) return denied

  const siteNameSetting = await prisma.setting.findUnique({ where: { key: 'company_name' } })
  const siteName = siteNameSetting?.value || 'Ethics Medinova'

  const products = await prisma.product.findMany({
    where: { slug: { not: '' }, htmlContent: { not: '' } },
    select: { id: true, name: true, slug: true, htmlContent: true },
  })

  const fixed: string[] = []
  const skipped: string[] = []
  const errors: { slug: string; error: string }[] = []

  const PUBLIC_DIR = path.resolve(process.cwd(), '..', 'webfront')

  for (const product of products) {
    try {
      if (!product.htmlContent || !product.htmlContent.includes('productListPopup')) {
        skipped.push(product.slug)
        continue
      }

      let html = replaceProductInfoPopup(product.htmlContent, siteName, product.name || product.slug)

      await prisma.product.update({
        where: { id: product.id },
        data: { htmlContent: html },
      })

      await prisma.page.upsert({
        where: { slug: product.slug },
        update: { content: html },
        create: { slug: product.slug, title: product.name || product.slug, content: html },
      })

      try {
        const filePath = path.join(PUBLIC_DIR, product.slug)
        await writeFile(filePath, html, 'utf-8')
      } catch {}

      fixed.push(product.slug)
    } catch (err: any) {
      errors.push({ slug: product.slug, error: err.message })
    }
  }

  return NextResponse.json({
    fixed: fixed.length,
    skipped: skipped.length,
    errors: errors.length,
    errorDetails: errors.slice(0, 10),
  })
}
