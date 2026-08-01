import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  let c = career.content;
  
  // Fix title - it has a leading space: <title> Contact Us</title>
  c = c.replace('<title> Contact Us</title>', '<title>Career - Ethics Medinova</title>');
  
  // Fix description
  c = c.replace('name="description" content=" Contact Us"', 'name="description" content="Career - Ethics Medinova"');
  
  // Fix keywords
  c = c.replace('name="keywords" content="Contact Us"', 'name="keywords" content="Career, Jobs, Ethics Medinova"');
  
  // Fix breadcrumb - only the one in the hero section
  c = c.replace(
    '<li class="breadcrumb-item">Contact Us</li>',
    '<li class="breadcrumb-item">Career</li>'
  );
  
  // Verify nav links are preserved
  const navLinks = (c.match(/href="\/contact-us">Contact Us<\/a>/g) || []).length;
  console.log('Navigation links to /contact-us preserved:', navLinks);
  
  // Check for any remaining "Contact Us" that shouldn't be there
  const remaining = (c.match(/>Contact Us</g) || []).length;
  console.log('Remaining Contact Us in text nodes:', remaining);
  
  if (remaining > 0) {
    let idx = -1;
    while ((idx = c.indexOf('>Contact Us<', idx + 1)) >= 0) {
      console.log('  at', idx, ':', c.substring(Math.max(0, idx - 30), idx + 30));
    }
  }
  
  await p.page.update({where:{slug:'career'},data:{content: c}});
  console.log('\nAll remaining fixes applied');
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
