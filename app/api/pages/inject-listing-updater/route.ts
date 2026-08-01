import { NextResponse } from 'next/server'
import { readFile, writeFile } from 'fs/promises'
import path from 'path'
import { getSession, requirePermission } from '@/lib/auth'
import { injectListingPageUpdater } from '@/lib/generate-product-html'

const PUBLIC_DIR = path.resolve(process.cwd(), '..', 'webfront')

const LISTING_PAGES = [
  'tablets', 'anti-allergic', 'anti-asthmatic', 'anti-biotic', 'anti-cough-mucolytic-cough-syurp',
  'anti-fungal', 'anti-malarial', 'ayurvedic-and-herbal-medicine', 'capsules-softgel-capsules',
  'cardio-care', 'corticosteroids-drugs', 'dental-care', 'derma', 'diabetic', 'drops-nano-shots',
  'dry-syrups', 'eyeearnasal-drops', 'gastro-enterology', 'general', 'gynaecology',
  'injections-infusion', 'migraine', 'multivitamins', 'neurology', 'new-launch-products',
  'nutraceutical', 'ointments-cream-gel-oil', 'orthopedic', 'pain-killer', 'respules',
  'sachets-powder-jar', 'surgical', 'syrups-suspension', 'urology', 'visual-aids',
]

export async function POST() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:write')
  if (denied) return denied

  const updated: string[] = []
  const skipped: string[] = []
  const errors: { page: string; error: string }[] = []

  for (const slug of LISTING_PAGES) {
    try {
      const filePath = path.join(PUBLIC_DIR, slug)
      let html = await readFile(filePath, 'utf-8')

      if (html.includes('api/products/public')) {
        skipped.push(slug)
        continue
      }

      html = injectListingPageUpdater(html)
      await writeFile(filePath, html, 'utf-8')
      updated.push(slug)
    } catch (err: any) {
      errors.push({ page: slug, error: err.message })
    }
  }

  return NextResponse.json({
    updated: updated.length,
    skipped: skipped.length,
    errors: errors.length,
    errorDetails: errors,
  })
}
