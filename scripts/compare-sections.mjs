import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const c = career.content;
  
  // Find ALL <section> elements with their class names
  const sectionRegex = /<section[^>]*class="([^"]*)"[^>]*>/g;
  let match;
  const sections = [];
  while ((match = sectionRegex.exec(c)) !== null) {
    sections.push({ pos: match.index, classes: match[1] });
  }
  
  console.log('=== Career page sections ===');
  sections.forEach((s, i) => {
    console.log(`[${i}] pos=${s.pos}: ${s.classes}`);
  });
  
  // Also check contact-us for comparison
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true}});
  const contactMatches = [];
  const contactRegex = /<section[^>]*class="([^"]*)"[^>]*>/g;
  while ((match = contactRegex.exec(contact.content)) !== null) {
    contactMatches.push({ pos: match.index, classes: match[1] });
  }
  
  console.log('\n=== Contact-us page sections ===');
  contactMatches.forEach((s, i) => {
    console.log(`[${i}] pos=${s.pos}: ${s.classes}`);
  });
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
