import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'

const prisma = new PrismaClient()

const backupPath = 'backups/homepage-2026-07-30T10-29-40-264Z.json'
const backup = JSON.parse(readFileSync(backupPath, 'utf8'))

await prisma.page.update({
  where: { slug: 'index' },
  data: {
    title: backup.title,
    type: backup.type,
    tags: backup.tags,
    metaTitle: backup.metaTitle,
    metaDesc: backup.metaDesc,
    isActive: backup.isActive,
    content: backup.content,
  },
})

console.log('Home page restored from backup')
console.log('Title:', backup.title)
console.log('Content:', backup.content.substring(0, 100))

await prisma.$disconnect()
