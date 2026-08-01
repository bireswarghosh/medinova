const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const p = new PrismaClient();
const html = fs.readFileSync(process.env.TEMP + '\\career-current.html', 'utf8');
p.page.update({
  where: { slug: 'career' },
  data: { content: html }
}).then(r => {
  console.log('Updated id=' + r.id + ' slug=' + r.slug + ' len=' + r.content.length);
}).catch(e => console.error(e)).finally(() => p.$disconnect());
