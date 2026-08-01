import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
const rows = await prisma.homePageSection.findMany({ orderBy: { boxOrder: 'asc' } })
for (const r of rows) {
  console.log(`${r.slug}: ${r.content.length} chars - starts: ${r.content.substring(0, 100).replace(/\n/g, ' ')}`)
}
await prisma.$disconnect()
