import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  
  const c = career.content;
  const secStart = c.indexOf('contact-form-section');
  const formSection = c.substring(secStart + 100, secStart + 6000);
  
  // Check for form elements
  console.log('=== Form elements ===');
  const formEls = ['form', 'input', 'textarea', 'select', 'button', 'type="file"', 'cv', 'CV', 'upload', 'Upload'];
  for (const el of formEls) {
    console.log(`${el}: ${formSection.includes(el) ? '✓' : '✗'}`);
  }
  
  // Show the full form right column
  const rightCol = c.indexOf('col-xl-5');
  if (rightCol >= 0) {
    console.log('\n=== Right column (form) HTML ===');
    console.log(c.substring(rightCol, rightCol + 3000));
  }
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
