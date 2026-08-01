import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

try {
  const page = await prisma.page.findUnique({ where: { slug: 'index' } })
  if (!page) { console.error('Home page not found'); process.exit(1) }

  const backup = {
    exportedAt: new Date().toISOString(),
    slug: page.slug,
    title: page.title,
    type: page.type,
    tags: page.tags,
    metaTitle: page.metaTitle,
    metaDesc: page.metaDesc,
    isActive: page.isActive,
    content: page.content,
  }

  const fs = await import('fs')
  const path = await import('path')
  const backupDir = path.resolve('backups')
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true })

  const filename = `homepage-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
  fs.writeFileSync(path.join(backupDir, filename), JSON.stringify(backup, null, 2))
  console.log(`Home page backed up to backups/${filename}`)
  console.log(`Title: ${page.title}`)
  console.log(`Content size: ${(page.content.length / 1024).toFixed(1)} KB`)
} finally {
  await prisma.$disconnect()
}
