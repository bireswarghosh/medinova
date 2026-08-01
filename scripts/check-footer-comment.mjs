import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
const pages = await p.page.findMany({ where: { content: { contains: '<!-- Footer -->' } }, select: { id: true, slug: true } });
console.log('Pages with <!-- Footer --> comment:', pages.length);
for (const page of pages) {
  console.log(' -', page.id, page.slug);
}
await p.$disconnect();
