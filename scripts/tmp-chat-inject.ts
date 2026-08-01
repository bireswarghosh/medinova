import { PrismaClient } from '@prisma/client'
import { writeFileSync, readFileSync } from 'fs'

const prisma = new PrismaClient()

async function main() {
  const action = process.argv[2] || 'inspect'
  const page = await prisma.page.findUnique({ where: { slug: 'contact-us' } })
  if (!page) {
    console.log('PAGE NOT FOUND')
    return
  }

  if (action === 'inspect') {
    console.log('Length:', page.content.length)
    console.log('=== LAST 600 CHARS ===')
    console.log(page.content.slice(-600))
    return
  }

  if (action === 'backup') {
    writeFileSync('scripts/tmp-contact-us-backup.html', page.content)
    console.log('Backup saved:', page.content.length, 'chars')
    return
  }

  if (action === 'restore') {
    const content = readFileSync('scripts/tmp-contact-us-backup.html', 'utf8')
    await prisma.page.update({
      where: { slug: 'contact-us' },
      data: { content },
    })
    console.log('Restored from backup:', content.length, 'chars')
    return
  }

  if (action === 'remove-db-widgets') {
    const all = await prisma.page.findMany({
      where: { content: { contains: 'chat-widget.js' } },
      select: { id: true, slug: true, content: true },
    })
    let removed = 0
    for (const p of all) {
      const after = p.content.replace(/<script[^>]*src=["']?\/chat-widget\.js["']?[^>]*><\/script>\s*/g, '')
      if (after !== p.content) {
        await prisma.page.update({ where: { id: p.id }, data: { content: after } })
        removed++
      }
    }
    console.log('Removed widget tags from', removed, 'of', all.length, 'page(s)')
    return
  }

  if (action === 'inject-widget') {
    writeFileSync('scripts/tmp-contact-us-with-fab-backup.html', page.content)
    let content = page.content
    content = content.replace(/<button\s+id="ai-chat-fab"[\s\S]*?<\/button>\s*/g, '')
    content = content.replace(/<script\s+src="\/chat-widget\.js"><\/script>\s*/g, '')
    const marker = '</body>'
    const idx = content.lastIndexOf(marker)
    if (idx === -1) {
      console.log('NO </body> FOUND')
      return
    }
    const widget = '<script src="/chat-widget.js"></script>'
    content = content.slice(0, idx) + widget + '\n' + content.slice(idx)
    await prisma.page.update({
      where: { slug: 'contact-us' },
      data: { content },
    })
    console.log('Widget injected. Length:', content.length, '(was', page.content.length + ')')
    return
  }

  if (action === 'inject') {
    const button =
      '<button id="ai-chat-fab" title="Chat with us" style="position:fixed!important;bottom:300px!important;right:10px!important;z-index:999998!important;width:180px!important;height:180px!important;border:none!important;background:none!important;box-shadow:none!important;cursor:pointer!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:0!important;margin:0!important" class=""><img src="/storage/HelloChatBot.svg" alt="Chat" width="180" height="180" style="width: 180px !important; height: 180px !important; display: block !important; max-width: none !important; max-height: none !important; margin: 0px !important; box-sizing: border-box !important;"></button>'
    const marker = '</body>'
    if (!page.content.includes(marker)) {
      console.log('NO </body> FOUND IN CONTENT')
      return
    }
    const idx = page.content.lastIndexOf(marker)
    const newContent = page.content.slice(0, idx) + button + '\n' + page.content.slice(idx)
    await prisma.page.update({
      where: { slug: 'contact-us' },
      data: { content: newContent },
    })
    console.log('Injected. New length:', newContent.length, '(was', page.content.length + ')')
    return
  }

  console.log('Unknown action:', action)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
