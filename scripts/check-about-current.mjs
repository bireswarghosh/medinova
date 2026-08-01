import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
(async()=>{
  const a = await p.page.findUnique({ where: { slug: 'about-us' }, select: { content: true } });
  const c = a.content;
  const bs = c.indexOf('<body');
  const be = c.indexOf('</body>');
  const body = c.substring(bs, be);
  
  console.log('Body sections:');
  console.log('Has dz-bnr-inr:', body.includes('dz-bnr-inr'));
  console.log('Has hero with social:', body.includes('dz-social'));
  console.log('Has Company Overview:', body.includes('Company Overview'));
  console.log('Has Our Gallery:', body.includes('Our Gallery'));
  console.log('Has Vision & Mission:', body.includes('Our Vision'));
  console.log('Has footer:', body.includes('footer'));
  
  // Get the head section
  const head = c.substring(0, c.indexOf('</head>') + 7);
  console.log('\nHead length:', head.length);
  console.log('Has neon-fab CSS:', head.includes('.neon-fab'));
  console.log('Has f-btn CSS:', head.includes('.f-btn'));
  console.log('Has custom style tag:', (head.match(/<style>/g) || []).length, 'style tags');

  await p.$disconnect();
})();
