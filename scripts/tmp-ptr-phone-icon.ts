import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

const action = process.argv[2] || 'inspect'
const slug = 'ptr-pts-calculator'

async function main() {
  const page = await prisma.page.findUnique({ where: { slug }, select: { content: true } })
  if (!page) { console.log('page not found'); return }

  if (action === 'inspect') {
    const alt = (page.content.match(/fas fa-phone-alt/g) || []).length
    const flip = (page.content.match(/fas fa-phone fa-flip-horizontal/g) || []).length
    const plain = (page.content.match(/fas fa-phone[^ -]/g) || []).length
    console.log('fa-phone-alt:', alt, '| fa-phone fa-flip-horizontal:', flip, '| plain fa-phone (other):', plain)
    let i = page.content.indexOf('fa-phone-alt')
    if (i >= 0) console.log('ctx alt:', page.content.slice(i - 120, i + 80).replace(/\s+/g, ' '))
    i = page.content.indexOf('fa-flip-horizontal')
    if (i >= 0) console.log('ctx flip:', page.content.slice(i - 160, i + 80).replace(/\s+/g, ' '))
  }

  if (action === 'backup') {
    const fs = await import('fs')
    const path = await import('path')
    const dir = path.join(process.cwd(), 'backups', 'ptr-pts-phone-icon')
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'ptr-pts-calculator.html'), page.content)
    console.log('backup written')
  }

  if (action === 'apply') {
    const before = page.content
    const newContent = before
      .replace(/<i class="fas fa-phone-alt"><\/i>/g, '<i class="fas fa-phone"></i>')
      .replace(/<i class="fas fa-phone fa-flip-horizontal"><\/i>/g, '<i class="fas fa-phone"></i>')
    const altLeft = (newContent.match(/fas fa-phone-alt/g) || []).length
    const flipLeft = (newContent.match(/fas fa-phone fa-flip-horizontal/g) || []).length
    console.log('alt remaining:', altLeft, '| flip remaining:', flipLeft)
    if (newContent !== before) {
      await prisma.page.update({ where: { slug }, data: { content: newContent } })
      console.log('updated, length', before.length, '->', newContent.length)
    } else {
      console.log('no change')
    }
  }
}

main().finally(() => prisma.$disconnect())
