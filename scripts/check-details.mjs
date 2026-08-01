import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true}});
  
  // Find the actual HTML section with contact-form-section, skipping CSS <style> blocks
  const cCareer = career.content;
  const cContact = contact.content;
  
  // Find all occurrences of "contact-form-section"
  let pos = -1;
  let count = 0;
  while (true) {
    pos = cContact.indexOf('contact-form-section', pos + 1);
    if (pos < 0) break;
    count++;
    console.log('Contact-us occurrence ' + count + ' at', pos, '->', cContact.substring(pos, pos + 80));
    if (count >= 5) break;
  }
  
  // Now find the actual <section> with contact-form-section class in contact-us
  // Look for "<section" containing "contact-form-section"
  const sectionMatch = cContact.match(/<section[^>]*contact-form-section[^>]*>[\s\S]*?<\/section>/);
  if (sectionMatch) {
    console.log('\n=== CONTACT-US actual section HTML (first 2000 chars) ===');
    console.log(sectionMatch[0].substring(0, 2000));
  } else {
    console.log('\nContact-us: No <section> element with contact-form-section found');
    // Try finding it differently
    const htmlTag = cContact.indexOf('<!DOCTYPE html>');
    if (htmlTag >= 0) {
      const fromHtml = cContact.substring(htmlTag);
      const secMatch = fromHtml.match(/<section[^>]*contact-form-section[^>]*>[\s\S]*?<\/section>/);
      if (secMatch) {
        console.log('Found section after DOCTYPE:', secMatch[0].substring(0, 500));
      } else {
        console.log('No section found in HTML body either');
        // Just search for any <section that has contact-form-section in the HTML part
        const bodyMatch = fromHtml.indexOf('<main');
        if (bodyMatch >= 0) {
          console.log('From main tag...');
          const secIdx = fromHtml.indexOf('contact-form-section', bodyMatch);
          if (secIdx >= 0) {
            console.log('Found at', secIdx, 'preceded by:', fromHtml.substring(secIdx - 200, secIdx));
            console.log('Content:', fromHtml.substring(secIdx, secIdx + 500));
          }
        }
      }
    }
  }
  
  // Get the career section similarly
  const secCareer = cCareer.match(/<section[^>]*contact-form-section[^>]*>[\s\S]*?<\/section>/);
  if (secCareer) {
    console.log('\n=== CAREER actual section HTML (first 2000 chars) ===');
    console.log(secCareer[0].substring(0, 2000));
  }
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
