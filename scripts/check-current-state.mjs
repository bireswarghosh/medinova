import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true, title:true}});
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true}});
  
  // Check current career content for key elements
  const c = career.content;
  console.log('Career has dz-bnr-inr:', c.includes('dz-bnr-inr'));
  console.log('Career has contact-form-section:', c.includes('contact-form-section'));
  console.log('Career has map:', c.includes('map-wrapper'));
  console.log('Career has gallery:', c.includes('gallery'));
  console.log('Career has content-bx style-5:', c.includes('content-bx style-5'));
  console.log('Career has dz-footer (map link):', c.includes('dz-footer'));
  
  // Check contact-us for comparison
  const con = contact.content;
  console.log('Contact has dz-bnr-inr:', con.includes('dz-bnr-inr'));
  console.log('Contact has contact-form-section:', con.includes('contact-form-section'));
  console.log('Contact has map:', con.includes('map-wrapper'));
  console.log('Contact has content-bx style-5:', con.includes('content-bx style-5'));
  console.log('Contact has gallery:', con.includes('gallery'));
  
  // Check what the career page header looks like
  const headerEnd = c.indexOf('</header>');
  if (headerEnd >= 0) {
    console.log('\nCareer header ends at:', headerEnd);
    console.log('Header HTML:', c.substring(c.lastIndexOf('<header', headerEnd - 1000), headerEnd + 9).substring(0, 500));
  }
  
  // Check the page structure - does career have a proper DOCUMENT structure?
  console.log('\nCareer starts with:', c.substring(0, 50));
  console.log('Career ends with:', c.substring(c.length - 50));
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
