import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  let c = career.content;
  
  // Find map-wrapper and remove entire container
  const mapIdx = c.indexOf('class="map-wrapper style-2"');
  if (mapIdx < 0) {
    console.log('map-wrapper not found');
    const altIdx = c.indexOf('map-wrapper');
    if (altIdx >= 0) console.log('Found map-wrapper at', altIdx, 'context:', c.substring(altIdx - 30, altIdx + 80));
    await p.$disconnect();
    process.exit(0);
  }
  
  // Find the opening <div that contains this class
  const divStart = c.lastIndexOf('<div', mapIdx);
  console.log('Map div starts at', divStart);
  
  // Track nesting to find matching closing div
  let depth = 0;
  let pos = divStart;
  let inTag = false;
  let inScript = false;
  
  while (pos < c.length) {
    if (c[pos] === '<') {
      inTag = true;
      // Check if this is a script tag
      if (c.substr(pos, 7).toLowerCase() === '<script') inScript = true;
      if (c.substr(pos, 8).toLowerCase() === '</script') inScript = false;
      
      if (!inScript) {
        if (c.substr(pos, 4) === '<!--') { pos = c.indexOf('-->', pos + 4); if (pos < 0) break; pos += 3; continue; }
        if (c.substr(pos, 6) === '</div>') {
          if (depth === 0) {
            // This is the closing tag for our map div
            const divEnd = pos + 6;
            console.log('Map section ends at', divEnd);
            console.log('Content after:', c.substring(divEnd, divEnd + 200));
            
            // Remove the map section
            c = c.substring(0, divStart) + c.substring(divEnd);
            console.log('Map section removed successfully');
            console.log('New length:', c.length);
            console.log('Map exists:', c.includes('map-wrapper'));
            break;
          }
          depth--;
        } else if (c.substr(pos, 4) === '<div' && c[pos + 4] !== 'i' && c[pos + 4] !== 'e') {
          depth++;
        }
      }
    } else if (c[pos] === '>') {
      inTag = false;
    }
    pos++;
  }
  
  if (c.includes('map-wrapper')) {
    console.log('Failed to remove map section properly');
  } else {
    await p.page.update({where:{slug:'career'},data:{content: c}});
    console.log('Career page updated');
  }
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
