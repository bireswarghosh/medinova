const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const p = new PrismaClient();
p.page.findUnique({ where: { slug: 'contact-us' } }).then(r => {
  if (r) {
    fs.writeFileSync(process.env.TEMP + '\\contact-current.html', r.content, 'utf8');
    console.log('Read ' + r.content.length + ' bytes');
  }
}).catch(e => console.error(e)).finally(() => p.$disconnect());
