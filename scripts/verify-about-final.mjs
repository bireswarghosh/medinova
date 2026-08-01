import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const r = await p.page.findUnique({ where: { slug: 'about-us' }, select: { content: true } });
  const c = r.content;

  // Check overall structure
  console.log('Length:', c.length);
  console.log('\nKey elements:');
  console.log('- Hero (dz-bnr-inr):', c.includes('dz-bnr-inr'));
  console.log('- Company Overview:', c.includes('Company Overview'));
  console.log('- Gallery:', c.includes('Our Gallery'));
  console.log('- Vision & Mission:', c.includes('Our Vision'));
  console.log('- Footer:', c.includes('footer'));
  console.log('- Copyright:', c.includes('All Rights Reserved'));
  console.log('- Product popup:', c.includes('productListPopup'));
  console.log('- mb-lightbox-overlay:', c.includes('mb-lightbox-overlay'));
  console.log('- Neon FABs:', c.includes('neon-fabs-right'));
  console.log('- Scroll top:', c.includes('scroll-top'));

  // Show sections count
  const sections = (c.match(/<section/g) || []).length;
  console.log('\nNumber of <section> elements:', sections);

  // Show first 2000 chars (start)
  console.log('\nFirst 2000 chars:');
  console.log(c.substring(0, 2000));

  // Show last 2000 chars (end)
  console.log('\nLast 2000 chars:');
  console.log(c.substring(c.length - 2000));

} catch (e) { console.log('ERROR:', e.message); }
await p.$disconnect();
