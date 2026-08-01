import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const c = career.content;
  
  // Find the dz-bnr-inr div
  const dzb = c.indexOf('class="dz-bnr-inr');
  if (dzb >= 0) {
    console.log('dz-bnr-inr starts at', dzb);
    // Find what comes after dz-bnr-inr's enclosing div
    // Look for </div> that closes dz-bnr-inr, then find next major element
    let depth = 0;
    let pos = dzb;
    let inTag = false;
    while (pos < c.length) {
      const ch = c[pos];
      if (ch === '<') inTag = true;
      else if (ch === '>') inTag = false;
      else if (!inTag && ch === '<' && c.substr(pos, 6) === '<div c') { depth++; }
      else if (!inTag && ch === '<' && c.substr(pos, 7) === '</div>') {
        depth--;
        if (depth < 0) {
          console.log('dz-bnr-inr closes at', pos);
          const remaining = c.substring(pos + 6).trim();
          console.log('After dz-bnr-inr:', remaining.substring(0, 500));
          break;
        }
      }
      pos++;
    }
  }
  
  // Find the header section
  const headerIdx = c.indexOf('class="header');
  if (headerIdx >= 0) {
    console.log('\nHeader starts at', headerIdx);
    console.log(c.substring(headerIdx, headerIdx + 200));
  } else {
    // Maybe it's in a different format
    const header2 = c.indexOf('id="header"');
    if (header2 >= 0) {
      console.log('Header (id=header) at', header2);
      console.log(c.substring(header2, header2 + 200));
    } else {
      // Check what's between <body> and dz-bnr-inr
      const bodyEnd = c.indexOf('</body>');
      if (bodyEnd < 0) bodyEnd = c.length;
      const bodyContent = c.substring(c.indexOf('<body') + 5, bodyEnd);
      console.log('\nBody content first 500 chars (skipping body tag):');
      // Find first > after <body
      const bodyTagEnd = c.indexOf('>', c.indexOf('<body'));
      console.log('Body tag ends at', bodyTagEnd);
      console.log(c.substring(bodyTagEnd + 1, bodyTagEnd + 1000).trim());
    }
  }
  
  // Find footer
  const footerIdx = c.indexOf('class="footer');
  if (footerIdx >= 0) {
    console.log('\nFooter at', footerIdx);
  } else {
    const footer2 = c.indexOf('id="footer"');
    if (footer2 >= 0) console.log('Footer id=footer at', footer2);
    else console.log('No footer found with class or id');
  }
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
