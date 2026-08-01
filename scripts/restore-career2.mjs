import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
const p = new PrismaClient();
try {
  // Read cached HTML, strip null bytes
  let cachedHtml = readFileSync('C:\\Users\\appst\\AppData\\Local\\Temp\\career-page.html', 'utf8');
  cachedHtml = cachedHtml.replace(/\0/g, '');
  console.log('Cached HTML length (cleaned):', cachedHtml.length);
  console.log('Has body tag:', cachedHtml.includes('<body'));
  console.log('Has dz-bnr-inr:', cachedHtml.includes('dz-bnr-inr'));
  console.log('Has contact-form-section:', cachedHtml.includes('contact-form-section'));
  console.log('Has localhost:', cachedHtml.includes('localhost:3000'));
  
  if (cachedHtml.includes('<body') && cachedHtml.includes('dz-bnr-inr')) {
    await p.page.update({where:{slug:'career'},data:{content: cachedHtml, title: 'Career'}});
    console.log('Career page restored from cache');
    
    const restored = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
    console.log('Restored length:', restored.content.length);
  } else {
    console.log('Cached HTML is invalid - cannot restore');
  }
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
