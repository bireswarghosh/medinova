import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  let c = career.content;
  
  // Fix hero title: "Contact Us" → "Career"
  // The h1 in dz-bnr-inr is: <h1 class="wow fadeInUp" ...>Contact Us</h1>
  c = c.replace('<h1 class="wow fadeInUp" data-wow-delay="0.2s" data-wow-duration="0.8s">Contact Us</h1>',
                 '<h1 class="wow fadeInUp" data-wow-delay="0.2s" data-wow-duration="0.8s">Career</h1>');
  
  console.log('Hero title fixed:', c.includes('>Career</h1>') && !c.includes('>Contact Us</h1>'));
  
  // Also fix any remaining "Contact Us" in OG/description/title
  // But be careful not to break form labels or other content
  
  // Check for any remaining "Contact Us" text
  const remainingContactUs = c.match(/>Contact Us</g);
  if (remainingContactUs) {
    console.log('Remaining "Contact Us" in text nodes:', remainingContactUs.length);
  }
  
  await p.page.update({where:{slug:'career'},data:{content: c}});
  console.log('Hero title updated');
  
  // Verify
  const updated = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const heroMatch = updated.content.match(/<h1[^>]*class="[^"]*fadeInUp[^"]*"[^>]*>([^<]*)<\/h1>/);
  if (heroMatch) console.log('Hero title is:', heroMatch[1]);
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
