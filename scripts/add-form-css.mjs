import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true}});
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  
  let careerContent = career.content;
  
  // Get the contact-us CSS overrides for form section
  const cssRegex = /(<style id="fa-fix">[\s\S]*?<\/style>)/;
  const cssMatch = contact.content.match(cssRegex);
  
  if (cssMatch) {
    const formCss = cssMatch[1];
    console.log('CSS to add:');
    console.log(formCss.substring(0, 300) + '...');
    
    // Check if career page already has fa-fix style
    if (careerContent.includes('fa-fix')) {
      console.log('\nCareer page already has fa-fix style - will update it');
      // Replace existing fa-fix with version that includes form CSS
      const existing = careerContent.match(/<style id="fa-fix">[\s\S]*?<\/style>/);
      if (existing) {
        careerContent = careerContent.replace(existing[1], formCss);
      }
    } else {
      console.log('\nNo fa-fix found - will add after last style tag');
      // Insert before </head>
      careerContent = careerContent.replace('</head>', formCss + '\n</head>');
    }
    
    await p.page.update({where:{slug:'career'},data:{content:careerContent}});
    console.log('Career page updated with form CSS overrides');
    
    // Verify
    const updated = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
    console.log('Has contact-form-section CSS now:', updated.content.includes('contact-form-section .form-floating'));
    
  } else {
    console.log('CSS not found in contact-us page');
  }
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
