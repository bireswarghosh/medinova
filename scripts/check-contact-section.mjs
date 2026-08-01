import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true}});
  const c = contact.content;
  
  // Find the actual section element
  const secStart = c.indexOf('<section class="content-inner contact-form-section"');
  if (secStart >= 0) {
    // Find the closing </section> after this
    const secEnd = c.indexOf('</section>', secStart);
    console.log('Section from', secStart, 'to', secEnd, '(' + (secEnd - secStart + 10) + ' chars)');
    
    // Get the full section
    let fullSection = c.substring(secStart, secEnd + 10);
    console.log(fullSection);
  } else {
    console.log('Section not found with that exact format');
    // Try other formats
    const altMatch = c.match(/<section[^>]*content-inner[^>]*contact-form-section[^>]*>[\s\S]*?<\/section>/);
    if (altMatch) {
      console.log('Found via regex');
      console.log(altMatch[0].substring(0, 5000));
    }
  }
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
