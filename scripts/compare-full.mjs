import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true}});
  
  const car = career.content;
  const con = contact.content;
  
  // Compare lengths
  console.log('Career HTML length:', car.length);
  console.log('Contact-us HTML length:', con.length);
  
  // Extract body content (between <body and </body>)
  const carBodyStart = car.indexOf('<body');
  const carBodyEnd = car.indexOf('</body>');
  const conBodyStart = con.indexOf('<body');
  const conBodyEnd = con.indexOf('</body>');
  
  const carBody = car.substring(carBodyStart, carBodyEnd + 7);
  const conBody = con.substring(conBodyStart, conBodyEnd + 7);
  
  console.log('\nCareer body length:', carBody.length);
  console.log('Contact-us body length:', conBody.length);
  
  // Compare main content structure
  console.log('\n=== Career page main sections ===');
  const carMain = carBody.match(/<main[\s\S]*?<\/main>/);
  if (carMain) {
    console.log('Main section length:', carMain[0].length);
    // Count sections/divs
    const sections = carMain[0].match(/<section[^>]*class="([^"]*)"[^>]*>/g);
    if (sections) sections.forEach(s => console.log('  Section:', s));
    const divs = carMain[0].match(/<div[^>]*class="([^"]*)"[^>]*>/g);
    if (divs) {
      const mainDivs = divs.filter(d => d.includes('content') || d.includes('section') || d.includes('bg-') || d.includes('hero') || d.includes('brand') || d.includes('contact') || d.includes('why') || d.includes('counter') || d.includes('team') || d.includes('testi'));
      mainDivs.forEach(d => console.log('  Div:', d));
    }
  }
  
  console.log('\n=== Contact-us page main sections ===');
  const conMain = conBody.match(/<main[\s\S]*?<\/main>/);
  if (conMain) {
    console.log('Main section length:', conMain[0].length);
    const sections = conMain[0].match(/<section[^>]*class="([^"]*)"[^>]*>/g);
    if (sections) sections.forEach(s => console.log('  Section:', s));
    const divs = conMain[0].match(/<div[^>]*class="([^"]*)"[^>]*>/g);
    if (divs) {
      const mainDivs = divs.filter(d => d.includes('content') || d.includes('section') || d.includes('bg-') || d.includes('hero') || d.includes('brand') || d.includes('contact') || d.includes('why') || d.includes('counter') || d.includes('team') || d.includes('testi') || d.includes('process') || d.includes('feature'));
      mainDivs.forEach(d => console.log('  Div:', d));
    }
  }
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
