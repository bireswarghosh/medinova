import { NextResponse } from 'next/server'
import { readFile, writeFile, readdir } from 'fs/promises'
import path from 'path'
import { getSession, requirePermission } from '@/lib/auth'
import { replaceProductListPopup } from '@/lib/generate-product-html'
import { prisma } from '@/lib/prisma'

const PUBLIC_DIR = path.resolve(process.cwd(), '..', 'webfront')

async function getFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'assets' || entry.name === 'Products' || entry.name === 'storage' || entry.name === 'images' || entry.name === 'fonts' || entry.name === 'webfonts' || entry.name === 'styleat' || entry.name === '.bak' || entry.name === 'backups' || entry.name === 'node_modules') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...await getFiles(full))
    } else if (entry.name.endsWith('.json') || entry.name.endsWith('.js') || entry.name.endsWith('.css') || entry.name.endsWith('.ico') || entry.name === '_headers' || entry.name === 'favicon.ico') {
      continue
    } else {
      files.push(full)
    }
  }
  return files
}

export async function POST() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'products:write')
  if (denied) return denied

  const siteNameSetting = await prisma.setting.findUnique({ where: { key: 'company_name' } })
  const siteName = siteNameSetting?.value || 'Ethics Medinova'

  const files = await getFiles(PUBLIC_DIR)
  const fixed: string[] = []
  const skipped: string[] = []
  const errors: { file: string; error: string }[] = []

  for (const filePath of files) {
    try {
      let html = await readFile(filePath, 'utf-8')

      if (!html.includes('Get the Product List Of') && !html.includes('exampleModal2')) {
        skipped.push(path.relative(PUBLIC_DIR, filePath))
        continue
      }

      html = replaceProductListPopup(html, siteName)

      await writeFile(filePath, html, 'utf-8')
      fixed.push(path.relative(PUBLIC_DIR, filePath))
    } catch (err: any) {
      errors.push({ file: path.relative(PUBLIC_DIR, filePath), error: err.message })
    }
  }

  return NextResponse.json({
    fixed: fixed.length,
    skipped: skipped.length,
    errors: errors.length,
    errorDetails: errors.slice(0, 10),
  })
}
