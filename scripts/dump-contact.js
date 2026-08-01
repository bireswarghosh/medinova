const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const p = new PrismaClient();
p.page.findUnique({ where: { slug: 'contact-us' } }).then(r => {
  if (r) {
    fs.writeFileSync(process.env.TEMP + '\\contact-current.html', r.content, 'utf8');
    console.log('Written ' + r.content.length + ' bytes');
  } else {
    console.log('Not found');
  }
}).catch(e => console.error(e)).finally(() => p.$disconnect());
