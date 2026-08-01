import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  let c = career.content;
  
  // Fix vi-track.js URL
  const oldUrl = 'http://localhost:3000/vi-track.js';
  const newUrl = '/vi-track.js';
  
  if (c.includes(oldUrl)) {
    c = c.replaceAll(oldUrl, newUrl);
    await p.page.update({where:{slug:'career'},data:{content:c}});
    console.log('Fixed vi-track.js URL');
  } else {
    console.log('vi-track.js URL not found (already fixed?)');
  }
  
  // Check for any other localhost references
  const localhostRefs = c.match(/http:\/\/localhost:\d+/g);
  if (localhostRefs) {
    console.log('Other localhost references found:', [...new Set(localhostRefs)]);
  } else {
    console.log('No other localhost references');
  }
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
