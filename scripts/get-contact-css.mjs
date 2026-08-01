import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true}});
  const c = contact.content;
  
  // Find style tags, look for contact-form-section styles
  const styleRegex = /<style>[\s\S]*?contact-form-section[\s\S]*?<\/style>/g;
  let match;
  while ((match = styleRegex.exec(c)) !== null) {
    console.log(match[0]);
  }
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
