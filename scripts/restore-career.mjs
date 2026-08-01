import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
const p = new PrismaClient();
try {
  // Read the cached HTML (fetched before corruption)
  const cachedHtml = readFileSync('C:\\Users\\appst\\AppData\\Local\\Temp\\career-page.html', 'utf8');
  console.log('Cached HTML length:', cachedHtml.length);
  console.log('Has body tag:', cachedHtml.includes('<body'));
  console.log('Has dz-bnr-inr:', cachedHtml.includes('dz-bnr-inr'));
  console.log('Has contact-form-section:', cachedHtml.includes('contact-form-section'));
  console.log('Has vi-track.js:', cachedHtml.includes('vi-track.js'));
  console.log('Has localhost:3000:', cachedHtml.includes('localhost:3000'));
  
  // Restore from cached HTML
  await p.page.update({where:{slug:'career'},data:{content: cachedHtml, title: 'Career'}});
  console.log('Career page restored from cache');
  
  // Verify
  const restored = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  console.log('Restored length:', restored.content.length);
  console.log('Has dz-bnr-inr:', restored.content.includes('dz-bnr-inr'));
  console.log('Has contact-form-section:', restored.content.includes('contact-form-section'));
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
