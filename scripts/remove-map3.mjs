import { PrismaClient } from '@prisma/client';

async function main() {
  const p = new PrismaClient();
  try {
    const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
    let c = career.content;

    const mapIdx = c.indexOf('class="map-wrapper style-2"');
    if (mapIdx < 0) {
      console.log('map-wrapper not found');
      return;
    }

    const divStart = c.lastIndexOf('<div', mapIdx);
    console.log('Map div starts at', divStart);

    let depth = 0;
    let pos = divStart;
    let inTag = false;
    let inScript = false;

    while (pos < c.length) {
      if (c[pos] === '<') {
        inTag = true;
        if (c.substr(pos, 7).toLowerCase() === '<script') inScript = true;
        if (c.substr(pos, 8).toLowerCase() === '</script') inScript = false;

        if (!inScript) {
          if (c.substr(pos, 4) === '<!--') { pos = c.indexOf('-->', pos + 4); if (pos < 0) break; pos += 3; continue; }
          if (c.substr(pos, 6) === '</div>') {
            if (depth === 0) {
              const divEnd = pos + 6;
              console.log('Map section ends at', divEnd);
              console.log('After map:', c.substring(divEnd, divEnd + 200).trim().substring(0, 100));
              c = c.substring(0, divStart) + c.substring(divEnd);
              console.log('Map section removed');
              console.log('New length:', c.length);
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

    if (!c.includes('map-wrapper style-2')) {
      await p.page.update({where:{slug:'career'},data:{content: c}});
      console.log('Career page updated - map section removed');
    } else {
      console.log('Failed to remove map section - still has map-wrapper style-2');
    }
  } catch(e) {
    console.log('ERROR:', e.message);
  }
  await p.$disconnect();
}

main();
