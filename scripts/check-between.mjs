import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const c = career.content;
  
  // Check: what's between header end and dz-bnr-inr?
  const headerEnd = c.indexOf('</header>');
  if (headerEnd >= 0) {
    console.log('</header> at', headerEnd);
    const rest = c.substring(headerEnd + 9, c.indexOf('class="dz-bnr-inr')).trim();
    console.log('Between header and dz-bnr-inr:', rest.substring(0, 300));
  }
  
  // Check: what comes after dz-bnr-inr parent closing section?
  // The form section is at position 29038
  // Let me check what's just before the form section
  const formStart = c.indexOf('<section class="content-inner');
  console.log('\nBefore form section (200 chars):');
  console.log(c.substring(formStart - 200, formStart));
  
  // Check if there's any other content between banner and form
  console.log('\nContent between dz-bnr-inr end and form start:');
  const dzEnd = c.indexOf('</div>', c.lastIndexOf('dz-social', c.indexOf('dz-bnr-inr')));
  if (dzEnd >= 0) {
    console.log(c.substring(dzEnd + 6, formStart).trim().substring(0, 300));
  }
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
