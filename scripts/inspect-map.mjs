import { PrismaClient } from '@prisma/client';

async function main() {
  const p = new PrismaClient();
  try {
    const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
    const c = career.content;

    const mapIdx = c.indexOf('map-wrapper');
    console.log('First map-wrapper at:', mapIdx);
    
    // Show 2000 chars starting from map-wrapper
    console.log('=== Around map section ===');
    console.log(c.substring(mapIdx - 200, mapIdx + 1800));
    
    // Count occurrences of map-wrapper
    const count = (c.match(/map-wrapper/g) || []).length;
    console.log('\nmap-wrapper occurrences:', count);
    
    // Show what comes right after
    const afterMap = c.indexOf('map-wrapper', mapIdx + 20);
    if (afterMap > 0) {
      console.log('Second map-wrapper at:', afterMap);
    }
    
  } catch(e) {
    console.log('ERROR:', e.message);
  }
  await p.$disconnect();
}

main();
