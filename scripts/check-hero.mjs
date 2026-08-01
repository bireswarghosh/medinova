import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const c = career.content;
  
  // Find the hero section
  const dzb = c.indexOf('dz-bnr-inr');
  if (dzb >= 0) {
    const heroSection = c.substring(dzb, dzb + 800);
    console.log('Hero section:');
    console.log(heroSection);
  }
  
  // Find h1 tags
  const h1Regex = /<h1[^>]*>[\s\S]*?<\/h1>/g;
  let m;
  while ((m = h1Regex.exec(c)) !== null) {
    console.log('\nH1 found:', m[0].substring(0, 200));
  }
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
