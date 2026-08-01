const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const prisma = new PrismaClient();

async function main() {
  const raw = fs.readFileSync('C:\\Users\\appst\\AppData\\Local\\Temp\\about-us-updated.json', 'utf8');
  const parsed = JSON.parse(raw);
  const content = parsed.content;
  
  const result = await prisma.page.update({
    where: { slug: 'about-us' },
    data: { content }
  });
  
  console.log('Updated page:', result.slug, 'length:', result.content.length);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());