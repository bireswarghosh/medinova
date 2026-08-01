import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const c = career.content;
  
  // Find all "Contact Us" occurrences with context
  let idx = -1;
  let count = 0;
  while (true) {
    idx = c.indexOf('Contact Us', idx + 1);
    if (idx < 0) break;
    count++;
    const context = c.substring(Math.max(0, idx - 50), idx + 60);
    console.log(`[${count}] at ${idx}: ${context}`);
    if (count >= 10) break;
  }
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
