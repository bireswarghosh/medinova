import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const c = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const content = c.content;
  const idx = content.indexOf('contact-form-section');
  if (idx >= 0) console.log('contact-form-section found at', idx);
  else console.log('contact-form-section NOT found');
  const idx2 = content.indexOf('dz-bnr-inr');
  console.log('dz-bnr-inr:', idx2 >= 0 ? 'found' : 'NOT found');
  const idx3 = content.indexOf('content-inner');
  console.log('content-inner:', idx3 >= 0 ? 'found' : 'NOT found');
  const idx4 = content.indexOf('class="row"');
  console.log('class="row":', idx4 >= 0 ? 'found at ' + idx4 : 'NOT found');
  const dzb = content.indexOf('dz-bnr-inr');
  if (dzb >= 0) console.log('AFTER BANNER:', content.substring(dzb, dzb + 1000));
  else {
    const bodyStart = content.indexOf('<main');
    if (bodyStart >= 0) console.log('MAIN:', content.substring(bodyStart, bodyStart + 1500));
  }
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
