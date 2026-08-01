import { PrismaClient } from '@prisma/client'
import { writeFileSync, mkdirSync } from 'fs'

const prisma = new PrismaClient()
const terms = ['Let&#39;s Talk', 'Let&rsquo;s Talk', 'Lets Talk', "Let's Talk", 'Let’s Talk']

async function loadHits() {
  const pages = await prisma.page.findMany({
    where: { content: { contains: 'letsTalkPopup' } },
    select: { id: true, slug: true, type: true, content: true },
  })
  return pages
}

function extractBlock(content: string): string {
  const i = content.indexOf('id="letsTalkPopup"')
  if (i === -1) return ''
  let depth = 0
  for (let k = i - 40; k < content.length; k++) {
    if (content.startsWith('<div', k)) depth++
    if (content.startsWith('</div>', k)) {
      depth--
      if (depth <= 0) return content.slice(i - 40, k + 6)
    }
  }
  return content.slice(i - 40, i + 4000)
}

async function main() {
  const action = process.argv[2] || 'scan'
  const hits = await loadHits()
  console.log('Pages with letsTalkPopup:', hits.length)
  hits.forEach((p) => console.log('  -', p.slug))

  if (action === 'scan') {
    const p = hits.find((x) => x.slug === 'index') || hits[0]
    if (p) {
      writeFileSync('scripts/tmp-lets-talk-block.html', extractBlock(p.content))
      console.log('Block written to scripts/tmp-lets-talk-block.html (' + extractBlock(p.content).length + ' chars)')
    }
    return
  }

  if (action === 'compare') {
    const ref = hits.find((x) => x.slug === 'index')
    const refBlock = ref ? extractBlock(ref.content) : ''
    hits.forEach((p) => {
      const b = extractBlock(p.content)
      const same = b === refBlock
      console.log('  -', p.slug, same ? 'IDENTICAL' : 'DIFFERS (len ' + b.length + ')')
    })
    return
  }

  if (action === 'dump') {
    const slug = process.argv[3] || 'digital-marketing-pharma-franchise-leads'
    const p = hits.find((x) => x.slug === slug)
    if (!p) {
      console.log('not found')
      return
    }
    const b = extractBlock(p.content)
    console.log('=== ' + slug + ' (len ' + b.length + ') ===')
    console.log(b.slice(0, 1400))
    console.log('...')
    console.log(b.slice(-1200))
    return
  }

  if (action === 'triggers') {
    const slug = process.argv[3] || 'index'
    const p = hits.find((x) => x.slug === slug)
    if (!p) {
      console.log('not found')
      return
    }
    const content = p.content
    let k = 0
    while (true) {
      k = content.indexOf('letsTalkPopup', k)
      if (k === -1) break
      const seg = content.slice(Math.max(0, k - 120), Math.min(content.length, k + 170)).replace(/\s+/g, ' ')
      console.log('--- pos ' + k + ' ---')
      console.log(seg)
      k += 1
    }
    return
  }

  if (action === 'backup') {
    mkdirSync('scripts/backups-lets-talk', { recursive: true })
    hits.forEach((p) => writeFileSync('scripts/backups-lets-talk/' + p.slug + '.html', p.content))
    console.log('Backed up', hits.length, 'page(s)')
    return
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
