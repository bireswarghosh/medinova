import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true, type: true, pageSlug: true, icon: true },
  })

  const dosageForm = categories
    .filter(c => c.type === 'dosage_form')
    .map(c => ({ id: c.id, name: c.name, slug: c.slug, pageSlug: c.pageSlug || '', icon: c.icon || '' }))

  const therapyWise = categories
    .filter(c => c.type === 'therapy_wise')
    .map(c => ({ id: c.id, name: c.name, slug: c.slug, pageSlug: c.pageSlug || '', icon: c.icon || '' }))

  return NextResponse.json({ dosageForm, therapyWise })
}
