const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const prisma = new PrismaClient();
async function main() {
  const page = await prisma.page.findUnique({ where: { slug: 'about-us' } });
  if (!page) { console.log('NOT FOUND'); return; }
  let c = page.content;
  if (c.startsWith('{"content":')) {
    try { c = JSON.parse(c).content; } catch {}
  }
  fs.writeFileSync('about_current.html', c, 'utf-8');
  console.log('Wrote', c.length, 'bytes to about_current.html');
}
main().catch(e => { console.error(e.message); }).finally(() => prisma.$disconnect());
