import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'
import { generateProductHtml } from '@/lib/generate-product-html'

export const dynamic = 'force-dynamic'

function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let current: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        field += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === ',') {
        current.push(field.trim())
        field = ''
      } else if (ch === '\r' && next === '\n') {
        current.push(field.trim())
        field = ''
        rows.push(current)
        current = []
        i++
      } else if (ch === '\n') {
        current.push(field.trim())
        field = ''
        rows.push(current)
        current = []
      } else {
        field += ch
      }
    }
  }

  current.push(field.trim())
  if (current.length > 1 || current[0] !== '') {
    rows.push(current)
  }

  return rows
}

function makeSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:write')
  if (denied) return denied

  try {
    const { csv } = await request.json()
    if (!csv || typeof csv !== 'string') {
      return NextResponse.json({ error: 'No CSV data provided' }, { status: 400 })
    }

    const allRows = parseCSV(csv)
    if (allRows.length < 2) {
      return NextResponse.json({ error: 'CSV must contain a header row and at least one data row' }, { status: 400 })
    }

    const header = allRows[0].map(h => h.toLowerCase().replace(/\s+/g, ''))
    const requiredCols = ['name', 'composition', 'packing', 'image', 'description']
    for (const col of requiredCols) {
      if (!header.includes(col)) {
        return NextResponse.json({ error: `Missing required column: ${col}` }, { status: 400 })
      }
    }

    const colIndex = (name: string) => header.indexOf(name)
    const dataRows = allRows.slice(1)
    const errors: string[] = []
    let imported = 0

    const existingSlugs = new Set(
      (await prisma.product.findMany({ select: { slug: true } })).map(p => p.slug)
    )
    const usedSlugs = new Set<string>()

    const categories = await prisma.category.findMany()
    const dosageForms = categories.filter(c => c.type === 'dosage_form')
    const therapyWises = categories.filter(c => c.type === 'therapy_wise')

    function resolveCatId(name: string, type: string): number | null {
      if (!name) return null
      const list = type === 'dosage_form' ? dosageForms : therapyWises
      const match = list.find(c => c.name.toLowerCase() === name.toLowerCase())
      return match ? match.id : null
    }

    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i]
      const rowNum = i + 2

      try {
        const name = row[colIndex('name')] || ''
        if (!name) {
          errors.push(`Row ${rowNum}: Missing name`)
          continue
        }

        const composition = row[colIndex('composition')] || ''
        const packing = row[colIndex('packing')] || ''
        const price = colIndex('price') !== -1 ? (row[colIndex('price')] || '') : ''
        const image = row[colIndex('image')] || ''
        const description = row[colIndex('description')] || ''

        const categoryIdRaw = row[colIndex('categoryid')] || ''
        const categoryId = categoryIdRaw && !isNaN(Number(categoryIdRaw)) ? Number(categoryIdRaw) : null

        let dosageFormId: number | null = null
        const dosageFormIdx = colIndex('dosageform')
        const dosageFormIdIdx = colIndex('dosageformid')
        if (dosageFormIdx !== -1) {
          dosageFormId = resolveCatId(row[dosageFormIdx] || '', 'dosage_form')
        } else if (dosageFormIdIdx !== -1 && row[dosageFormIdIdx] && !isNaN(Number(row[dosageFormIdIdx]))) {
          dosageFormId = Number(row[dosageFormIdIdx])
        }

        let therapyWiseId: number | null = null
        const therapyWiseIdx = colIndex('therapywise')
        const therapyWiseIdIdx = colIndex('therapywiseid')
        if (therapyWiseIdx !== -1) {
          therapyWiseId = resolveCatId(row[therapyWiseIdx] || '', 'therapy_wise')
        } else if (therapyWiseIdIdx !== -1 && row[therapyWiseIdIdx] && !isNaN(Number(row[therapyWiseIdIdx]))) {
          therapyWiseId = Number(row[therapyWiseIdIdx])
        }

        const isActiveRaw = (row[colIndex('isactive')] || '').toLowerCase()
        const isActive = isActiveRaw === '' ? true : isActiveRaw === 'true' || isActiveRaw === '1'

        const sortOrderRaw = row[colIndex('sortorder')] || ''
        const sortOrder = sortOrderRaw && !isNaN(Number(sortOrderRaw)) ? Number(sortOrderRaw) : 0

        let slug = makeSlug(name)
        if (!slug) slug = `product-${rowNum}`

        if (existingSlugs.has(slug) || usedSlugs.has(slug)) {
          let counter = 1
          let candidate = `${slug}-${counter}`
          while (existingSlugs.has(candidate) || usedSlugs.has(candidate)) {
            counter++
            candidate = `${slug}-${counter}`
          }
          slug = candidate
        }

        usedSlugs.add(slug)

        const created = await prisma.product.create({
          data: {
            name,
            slug,
            composition,
            packing,
            price,
            image,
            galleryImages: '[]',
            description,
            categoryId,
            dosageFormId,
            therapyWiseId,
            isActive,
            sortOrder,
          },
        })

        try { await generateProductHtml(created.id) } catch {}

        imported++
      } catch (err: any) {
        errors.push(`Row ${rowNum}: ${err.message || 'Unknown error'}`)
      }
    }

    await logAudit(session.userId, 'product.create', 'product', '', `Imported ${imported} products`, getClientIp(request))
    return NextResponse.json({ imported, errors })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
