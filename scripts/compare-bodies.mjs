import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true}});
  
  const car = career.content;
  const con = contact.content;
  
  // Extract body content
  const carBody = car.substring(car.indexOf('<body'), car.indexOf('</body>') + 7);
  const conBody = con.substring(con.indexOf('<body'), con.indexOf('</body>') + 7);
  
  // Print ALL section/div classes in order (first 50)
  const classRegex = /<(?:section|div)[^>]*class="([^"]*)"[^>]*>/g;
  
  console.log('=== CAREER body structure ===');
  let m;
  let idx = 0;
  while ((m = classRegex.exec(carBody)) !== null && idx < 60) {
    const cls = m[1];
    if (cls.includes('content') || cls.includes('section') || cls.includes('hero') || cls.includes('banner') || cls.includes('contact') || cls.includes('why') || cls.includes('counter') || cls.includes('brand') || cls.includes('testi') || cls.includes('team') || cls.includes('process') || cls.includes('service') || cls.includes('gallery') || cls.includes('about') || cls.includes('feature') || cls.includes('funfact') || cls.includes('partner') || cls.includes('social') || cls.includes('map') || cls.includes('info') || cls.includes('form') || cls.includes('footer') || cls.includes('header') || cls.includes('nav') || cls.includes('menu') || cls.includes('mobile') || cls.includes('popup') || cls.includes('search') || cls.includes('dz-bnr') || cls.includes('dz-social')) {
      console.log('  ', cls);
      idx++;
    }
  }
  
  console.log('\n=== CONTACT-US body structure ===');
  classRegex.lastIndex = 0;
  idx = 0;
  while ((m = classRegex.exec(conBody)) !== null && idx < 60) {
    const cls = m[1];
    if (cls.includes('content') || cls.includes('section') || cls.includes('hero') || cls.includes('banner') || cls.includes('contact') || cls.includes('why') || cls.includes('counter') || cls.includes('brand') || cls.includes('testi') || cls.includes('team') || cls.includes('process') || cls.includes('service') || cls.includes('gallery') || cls.includes('about') || cls.includes('feature') || cls.includes('funfact') || cls.includes('partner') || cls.includes('social') || cls.includes('map') || cls.includes('info') || cls.includes('form') || cls.includes('footer') || cls.includes('header') || cls.includes('nav') || cls.includes('menu') || cls.includes('mobile') || cls.includes('popup') || cls.includes('search') || cls.includes('dz-bnr') || cls.includes('dz-social')) {
      console.log('  ', cls);
      idx++;
    }
  }
  
  // Check what extra content the contact-us page has in its body
  // Look for things career doesn't have
  console.log('\n\n=== Contact-us specific content analysis ===');
  
  // Find the content-bx section
  const cbxStart = con.indexOf('content-bx style-5');
  if (cbxStart >= 0) {
    console.log('content-bx style-5 found at', cbxStart);
    console.log(con.substring(cbxStart - 100, cbxStart + 500));
  }
  
  // Check for extra sections (brand, counter, why, etc.)
  const patternChecks = ['brand-section', 'counter-section', 'why-choose', 'funfact', 'partner-section', 'testimonial', 'service-section', 'process', 'gallery', 'map'];
  for (const ptn of patternChecks) {
    const carHas = car.includes(ptn);
    const conHas = con.includes(ptn);
    if (carHas !== conHas) {
      console.log(`${ptn}: career=${carHas}, contact=${conHas}`);
    }
  }
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
