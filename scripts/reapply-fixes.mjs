import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true}});
  
  let car = career.content;
  const con = contact.content;
  
  // 1. Fix vi-track.js URL
  car = car.replaceAll('http://localhost:3000/vi-track.js', '/vi-track.js');
  console.log('Fixed vi-track URL:', !car.includes('http://localhost:3000/vi-track.js'));
  
  // 2. Add CSS overrides from contact-us (fa-fix style block)
  // Extract the fa-fix style from contact-us
  const faFixMatch = con.match(/<style id="fa-fix">[\s\S]*?<\/style>/);
  if (faFixMatch) {
    // Check if career already has it
    if (car.includes('fa-fix')) {
      const existing = car.match(/<style id="fa-fix">[\s\S]*?<\/style>/);
      if (existing) car = car.replace(existing[0], faFixMatch[0]);
    } else {
      car = car.replace('</head>', faFixMatch[0] + '\n</head>');
    }
    console.log('Added fa-fix CSS:', car.includes('fa-fix'));
    console.log('Has contact-form-section CSS:', car.includes('contact-form-section .form-floating'));
  }
  
  // 3. Fix form background image - use '#' like contact-us instead of broken image path
  // Actually keep the bg8.png since it exists
  
  // 4. Fix the form JS handler - ensure it uses career-website source
  // Check current form source
  console.log('Form source:', car.includes('career-website') ? 'career-website' : 'contact-website');
  
  // If the career page still uses contact-website, change it
  if (car.includes('contact-website')) {
    car = car.replaceAll('contact-website', 'career-website');
    console.log('Fixed form source');
  }
  
  // 5. Fix the form action URL if needed
  // The career form submits to /api/enquiries, which is correct
  
  await p.page.update({where:{slug:'career'},data:{content: car}});
  console.log('All fixes applied');
  
  const final = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  console.log('Final length:', final.content.length);
  console.log('Has dz-bnr-inr:', final.content.includes('dz-bnr-inr'));
  console.log('Has contact-form-section:', final.content.includes('contact-form-section'));
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
