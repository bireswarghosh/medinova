import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const c = career.content;
  
  // Find the map-wrapper section
  const mapIdx = c.indexOf('map-wrapper style-2');
  console.log('map-wrapper at:', mapIdx);
  
  // Show what's around it
  const contextStart = c.lastIndexOf('<div', mapIdx - 50);
  console.log('Context from div open at', contextStart);
  console.log(c.substring(contextStart, contextStart + 2000));
  
  // Find what comes after the map section
  const afterMap = c.indexOf('map-wrapper', mapIdx + 20);
  const afterMapEnd = afterMap > 0 ? afterMap + 100 : c.indexOf('</div>', mapIdx + 100);
  console.log('\nAfter map section (next 500 chars):');
  // Find the next major section after map-wrapper
  // Look for the closing of the map container and what follows
  let pos = mapIdx;
  let depth = 0;
  let inTag = false;
  let foundEnd = false;
  while (pos < c.length) {
    const ch = c[pos];
    if (ch === '<') inTag = true;
    else if (ch === '>') inTag = false;
    
    if (!inTag) {
      if (c.substr(pos, 6) === '<div c' || c.substr(pos, 5) === '<div ') depth++;
      if (c.substr(pos, 6) === '</div>') {
        depth--;
        if (depth < 0) {
          foundEnd = true;
          console.log('Map section ends at', pos + 6);
          console.log('After map:', c.substring(pos + 6, pos + 500));
          break;
        }
      }
    }
    pos++;
  }
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
