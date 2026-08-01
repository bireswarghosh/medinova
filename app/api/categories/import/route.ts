import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export const dynamic = 'force-dynamic'

function parseCSV(text: string): string[][] {
  const allRows: string[][] = []
  let current: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') { field += '"'; i++ }
      else if (ch === '"') inQuotes = false
      else field += ch
    } else {
      if (ch === '"') inQuotes = true
      else if (ch === ',') { current.push(field.trim()); field = '' }
      else if (ch === '\r' && next === '\n') { current.push(field.trim()); field = ''; allRows.push(current); current = []; i++ }
      else if (ch === '\n') { current.push(field.trim()); field = ''; allRows.push(current); current = [] }
      else field += ch
    }
  }

  current.push(field.trim())
  if (current.length > 1 || current[0] !== '') allRows.push(current)

  return allRows
}

export async function POST(request: Request) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'categories:write')
    if (denied) return denied

    const { csv } = await request.json()
    if (!csv) return NextResponse.json({ error: 'No CSV data provided' }, { status: 400 })

    const rows = parseCSV(csv)
    if (rows.length < 2) return NextResponse.json({ error: 'CSV has no data rows' }, { status: 400 })

    const headers = rows[0].map(h => h.toLowerCase().trim())
    const nameIdx = headers.indexOf('name')
    const typeIdx = headers.indexOf('type')
    const slugIdx = headers.indexOf('slug')

    if (nameIdx === -1) return NextResponse.json({ error: 'CSV must have a "name" column' }, { status: 400 })

    let imported = 0
    const errors: string[] = []

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i]
      const name = row[nameIdx]?.trim()
      if (!name) { errors.push(`Row ${i + 1}: Empty name, skipped`); continue }

      const type = (typeIdx >= 0 && row[typeIdx]?.trim()) || 'dosage_form'
      const validTypes = ['dosage_form', 'therapy_wise']
      if (!validTypes.includes(type)) { errors.push(`Row ${i + 1}: Invalid type "${type}", must be dosage_form or therapy_wise`); continue }

      const slug = (slugIdx >= 0 && row[slugIdx]?.trim()) || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

      try {
        const existing = await prisma.category.findUnique({ where: { slug } })
        if (existing) {
          await prisma.category.update({ where: { id: existing.id }, data: { name, type } })
        } else {
          await prisma.category.create({ data: { name, slug, type } })
        }
        imported++
      } catch (err: any) {
        errors.push(`Row ${i + 1}: ${err.message}`)
      }
    }

    if (imported > 0) {
      await logAudit(session.userId, 'category.import', 'categories', 'bulk', `Imported ${imported} categories`, getClientIp(request))
    }

    return NextResponse.json({ imported, errors })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
