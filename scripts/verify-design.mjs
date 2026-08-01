import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true, updatedAt:true}});
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true, updatedAt:true}});
  
  console.log('Career updatedAt:', career.updatedAt);
  console.log('Contact-us updatedAt:', contact.updatedAt);
  
  const c = career.content;
  
  // Check for key design features
  const checks = [
    ['dz-bnr-inr', 'Hero banner'],
    ['dz-banner-dark', 'Dark banner'],
    ['overlay-secondary-middle', 'Overlay'],
    ['breadcrumb', 'Breadcrumb'],
    ['dz-social', 'Social icons'],
    ['content-inner', 'Content inner'],
    ['contact-form-section', 'Contact form section'],
    ['form-floating', 'Floating form labels'],
    ['col-xl-7', 'Left column'],
    ['col-xl-5', 'Right column (form)'],
    ['file-upload', 'File upload'],
    ['icon-bx-wraper', 'Info cards'],
    ['row g-xl-4 align-items-center', 'Two column row'],
    ['section-head style-1', 'Section heading'],
    ['widget-rating3', 'Rating widget'],
  ];
  
  for (const [pattern, label] of checks) {
    console.log(`${label} (${pattern}): ${c.includes(pattern) ? '✓' : '✗'}`);
  }
  
  // Get the full contact-form-section (both columns)
  const secStart = c.indexOf('contact-form-section');
  const formSection = c.substring(secStart, secStart + 4000);
  console.log('\n=== Full form section area ===');
  console.log(formSection);
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
