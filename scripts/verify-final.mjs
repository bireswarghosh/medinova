import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const c = career.content;
  
  // Check vi-track URL
  const viIdx = c.indexOf('vi-track.js');
  if (viIdx >= 0) {
    const context = c.substring(Math.max(0, viIdx - 50), viIdx + 70);
    console.log('vi-track context:', context);
  }
  
  // Check for protocol-relative URLs (starting with //)
  const doubleSlash = c.match(/src="\/\/[^"]*"/g);
  if (doubleSlash) {
    console.log('Protocol-relative URLs found:', doubleSlash);
  } else {
    console.log('No protocol-relative URLs');
  }
  
  // Verify page serves correctly
  console.log('\nPage length:', c.length);
  console.log('Has dz-bnr-inr:', c.includes('class="dz-bnr-inr'));
  console.log('Has map:', c.includes('map-wrapper'));
  console.log('Has gallery:', c.includes('gallery'));
  console.log('Has contact form:', c.includes('id="contactForm"'));
  console.log('Form source:', c.includes('career-website') ? 'career-website' : 'contact-website');
  
  // Check the form fields
  const inputs = c.match(/<input[^>]*name="([^"]*)"[^>]*>/g);
  if (inputs) {
    console.log('\nForm input fields:');
    inputs.forEach(i => {
      const nameMatch = i.match(/name="([^"]*)"/);
      const typeMatch = i.match(/type="([^"]*)"/);
      if (nameMatch) console.log(`  ${typeMatch ? typeMatch[1] : '?'}: ${nameMatch[1]}`);
    });
  }
  
  // Check hero title
  const heroMatch = c.match(/<h1[^>]*class="title[^"]*"[^>]*>([^<]*)<\/h1>/);
  if (heroMatch) console.log('\nHero title:', heroMatch[1]);
  
  // Check section heading
  const headingMatch = c.match(/<h2[^>]*class="title[^"]*"[^>]*>([^<]*)<\/h2>/);
  if (headingMatch) console.log('Section heading:', headingMatch[1]);
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
