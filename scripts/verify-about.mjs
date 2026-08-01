import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
(async()=>{
  const a = await p.page.findUnique({ where: { slug: 'about-us' }, select: { content: true } });
  const c = a.content;

  // Count open/close divs in body
  const bodyStart = c.indexOf('<body');
  const bodyEnd = c.indexOf('</body>');
  const body = c.substring(bodyStart, bodyEnd);
  
  const openDivs = (body.match(/<div[\s>]/g) || []).length;
  const closeDivs = (body.match(/<\/div>/g) || []).length;
  console.log('Body div balance: open=' + openDivs + ', close=' + closeDivs + ' (' + (openDivs === closeDivs ? 'OK' : 'MISMATCH') + ')');
  
  // Check main structural elements
  console.log('Has <head>:', c.includes('<head>'));
  console.log('Has </head>:', c.includes('</head>'));
  console.log('Has <body>:', c.includes('<body'));
  console.log('Has </body>:', c.includes('</body>'));
  console.log('Has <header>:', c.includes('<header'));
  console.log('Has </header>:', c.includes('</header>'));
  console.log('Has html open:', c.includes('<html'));
  console.log('Has html close:', c.includes('</html>'));
  
  // Check for external ClinicMaster image URLs
  const clinicMasterUrls = c.match(/next-clinicmaster-medical\.vercel\.app/g);
  console.log('ClinicMaster Vercel URLs:', clinicMasterUrls ? clinicMasterUrls.length : 0);
  
  // Check for any broken divs
  const orphanDivs = body.match(/<div[^>]*>\s*$/gm);
  if (orphanDivs && orphanDivs.length > 0) {
    console.log('Possible unclosed divs at line end:', orphanDivs.length);
  }

  // Show the last 500 chars to check for clean ending
  console.log('\n=== LAST 500 CHARS ===');
  console.log(c.substring(Math.max(0, c.length - 500)));

  await p.$disconnect();
})();
