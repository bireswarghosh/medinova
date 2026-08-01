import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const c = career.content;
  console.log('Has fa-fix:', c.includes('fa-fix'));
  console.log('Has contact-form-section CSS:', c.includes('contact-form-section .form-floating'));
  console.log('Has background-blend-burn:', c.includes('background-blend-burn'));
  
  const fbIdx = c.indexOf('form-body bg-primary background-blend-burn');
  if (fbIdx >= 0) {
    console.log('Form body HTML:', c.substring(fbIdx, fbIdx + 200));
  }
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
