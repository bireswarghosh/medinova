import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true}});
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  
  // Find the contact-form-section CSS overrides in contact-us page
  const cssMatch = contact.content.match(/<style>[\s\S]*?contact-form-section[\s\S]*?<\/style>/);
  if (cssMatch) {
    console.log('=== Contact-us CSS overrides for contact-form-section ===');
    console.log(cssMatch[0]);
  } else {
    console.log('No contact-form-section CSS found in contact-us page');
    // Search more broadly
    const cssSection = contact.content.match(/contact-form-section[\s\S]*?<\/style>/);
    if (cssSection) {
      console.log('Found broader CSS:');
      console.log(cssSection[0]);
    }
  }
  
  // Check if career page already has similar CSS
  const careerCss = career.content.match(/<style>[\s\S]*?contact-form-section[\s\S]*?<\/style>/);
  if (careerCss) {
    console.log('\n=== Career page already has contact-form-section CSS ===');
    console.log(careerCss[0]);
  } else {
    console.log('\nCareer page: NO contact-form-section CSS overrides found - will need to add them');
  }
  
  // Find the last style tag in career page to add after it
  const lastStyle = career.content.lastIndexOf('</style>');
  if (lastStyle >= 0) {
    console.log('\nLast style tag ends at position:', lastStyle);
    console.log('Context:', career.content.substring(lastStyle - 30, lastStyle + 30));
  }
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
