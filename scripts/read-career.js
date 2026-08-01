const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const p = new PrismaClient();
p.page.findUnique({ where: { slug: 'career' } }).then(r => {
  if (r) {
    fs.writeFileSync(process.env.TEMP + '\\career-current.html', r.content, 'utf8');
    console.log('Read career page: ' + r.content.length + ' bytes');
  } else {
    console.log('Not found');
    p.page.findMany({ where: { slug: { contains: 'career' } }, select: { slug: true } }).then(pp => {
      pp.forEach(x => console.log('  ' + x.slug));
    });
  }
}).catch(e => console.error(e)).finally(() => p.$disconnect());
