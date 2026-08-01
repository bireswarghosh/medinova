import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  // Find careers with underscore
  const oldCareer = await p.enquiry.findMany({ where: { source: 'career_website' }, select: { id: true } });
  console.log('Enquiries with career_website (underscore):', oldCareer.length);
  
  if (oldCareer.length > 0) {
    await p.enquiry.updateMany({ where: { source: 'career_website' }, data: { source: 'career-website' } });
    console.log('Updated to career-website (hyphen)');
  }
  
  // Also find any with career-website (hyphen)
  const newCareer = await p.enquiry.findMany({ where: { source: 'career-website' }, select: { id: true } });
  console.log('Enquiries with career-website (hyphen):', newCareer.length);
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
