import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
async function main() {
  const slugs = await p.page.findMany({ where: { slug: { contains: 'monarkbiocare' } }, select: { slug: true } });
  console.log('Skipped slugs (' + slugs.length + '):');
  slugs.forEach(x => console.log(' -', x.slug));

  const prod = await p.product.findFirst({ where: { htmlContent: { contains: 'monarkbiocare' } }, select: { id: true, name: true } });
  console.log('Products:', prod ? 'REMAINING ' + prod.name : 'ALL CLEAR');

  const page = await p.page.findFirst({ where: { OR: [{ content: { contains: 'monarkbiocare' } }, { metaTitle: { contains: 'monarkbiocare' } }, { metaDesc: { contains: 'monarkbiocare' } }, { title: { contains: 'monarkbiocare' } }], NOT: { slug: { contains: 'monarkbiocare' } } }, select: { id: true, slug: true } });
  console.log('Pages (non-slug):', page ? 'REMAINING ' + page.slug : 'ALL CLEAR');

  const cat = await p.category.findFirst({ where: { OR: [{ description: { contains: 'monarkbiocare' } }, { metaTitle: { contains: 'monarkbiocare' } }, { metaDesc: { contains: 'monarkbiocare' } }] }, select: { id: true, name: true } });
  console.log('Categories:', cat ? 'REMAINING ' + cat.name : 'ALL CLEAR');

  await p.$disconnect();
}
main().catch(e => { console.error(e); p.$disconnect(); });
