import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission } from '@/lib/auth'
import { generateProductHtml } from '@/lib/generate-product-html'

export const dynamic = 'force-dynamic'

function generateSeoTags(name: string, dosageForm: string, therapyWise: string): string[] {
  const words = name.replace(/[^a-zA-Z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)
  const base = words.join(' ')
  const nameNoNum = words.filter(w => !/^\d+$/.test(w)).join(' ')
  const tags: string[] = []
  const add = (t: string) => { const v = t.trim(); if (v && !tags.includes(v)) tags.push(v) }
  add(base)
  if (nameNoNum !== base) add(nameNoNum)
  add(`${base} PCD Pharma`)
  add(`${base} Franchise`)
  add(`${base} Manufacturer`)
  add(`${base} Supplier`)
  add(`${base} Price`)
  if (dosageForm) add(dosageForm)
  if (therapyWise) add(therapyWise)
  if (words.length >= 2) add(`${words[0]} ${words[1]}`)
  return tags.slice(0, 10)
}

function generateMetaTitle(name: string, dosageForm: string): string {
  const parts = [name]
  if (dosageForm) parts.push(dosageForm)
  parts.push('PCD Pharma Franchise')
  return parts.join(' | ')
}

function generateMetaDesc(name: string, dosageForm: string, therapyWise: string, companyName: string): string {
  let desc = `${name} is a pharmaceutical product`
  if (dosageForm) desc += ` available in ${dosageForm} form`
  if (therapyWise) desc += ` for ${therapyWise} treatments`
  desc += `. Get the best PCD Pharma Franchise and Third Party Manufacturing services from ${companyName}.`
  return desc
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:write')
  if (denied) return denied

  try {
    const { ids } = await request.json() as { ids?: number[] }

    const where: any = {}
    if (ids && ids.length > 0) {
      where.id = { in: ids }
    }

    const [products, categories, siteNameSetting] = await Promise.all([
      prisma.product.findMany({ where, orderBy: { sortOrder: 'asc' } }),
      prisma.category.findMany(),
      prisma.setting.findUnique({ where: { key: 'company_name' } }),
    ])

    const companyName = siteNameSetting?.value || 'Ethics Medinova'

    const dosageMap = new Map<number, string>()
    const therapyMap = new Map<number, string>()
    for (const c of categories) {
      if (c.type === 'dosage_form') dosageMap.set(c.id, c.name)
      if (c.type === 'therapy_wise') therapyMap.set(c.id, c.name)
    }

    let updated = 0
    let skipped = 0
    const details: { id: number; name: string; status: string }[] = []

    for (const p of products) {
      const hasMetaTitle = p.metaTitle && p.metaTitle.trim().length > 0
      const hasMetaDesc = p.metaDesc && p.metaDesc.trim().length > 0
      const hasTags = p.tags && p.tags !== '[]' && p.tags.trim().length > 2

      if (hasMetaTitle && hasMetaDesc && hasTags) {
        skipped++
        details.push({ id: p.id, name: p.name, status: 'skipped' })
        continue
      }

      const df = (p.dosageFormId && dosageMap.get(p.dosageFormId)) || ''
      const tw = (p.therapyWiseId && therapyMap.get(p.therapyWiseId)) || ''

      const updateData: any = {}
      if (!hasTags) {
        updateData.tags = JSON.stringify(generateSeoTags(p.name, df, tw))
      }
      if (!hasMetaTitle) {
        updateData.metaTitle = generateMetaTitle(p.name, df)
      }
      if (!hasMetaDesc) {
        updateData.metaDesc = generateMetaDesc(p.name, df, tw, companyName)
      }

      await prisma.product.update({ where: { id: p.id }, data: updateData })
      try { await generateProductHtml(p.id) } catch {}
      updated++
      details.push({ id: p.id, name: p.name, status: 'updated' })
    }

    return NextResponse.json({ updated, skipped, total: products.length, details })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
