import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
async function main() {
  console.log('Category fields:', Object.keys(p.category.fields).join(', '));
  // Check for monarkbiocare in category fields that are strings
  const cats = await p.category.findMany({ select: { id: true, name: true, metaTitle: true, metaDesc: true } });
  let found = false;
  for (const c of cats) {
    if ((c.metaTitle && c.metaTitle.includes('monarkbiocare')) || (c.metaDesc && c.metaDesc.includes('monarkbiocare'))) {
      console.log('REMAINING in Category #' + c.id + ' ' + c.name + ': ' + (c.metaTitle || '') + ' | ' + (c.metaDesc || ''));
      found = true;
    }
  }
  if (!found) console.log('Categories: ALL CLEAR');
  await p.$disconnect();
}
main().catch(e => { console.error(e.message); p.$disconnect(); });
