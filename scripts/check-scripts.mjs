import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  const c = career.content;
  
  // Find all script src references
  const scriptRegex = /<script[^>]*src=["']([^"']*)["'][^>]*>/g;
  let match;
  console.log('=== Script sources ===');
  while ((match = scriptRegex.exec(c)) !== null) {
    console.log(match[1]);
  }
  
  // Find all CSS link references
  const cssRegex = /<link[^>]*href=["']([^"']*\.css[^"']*)["'][^>]*>/g;
  console.log('\n=== CSS links ===');
  while ((match = cssRegex.exec(c)) !== null) {
    console.log(match[1]);
  }
  
  // Check for vi-track.js specifically
  console.log('\n=== vi-track.js reference ===');
  const viTrackIdx = c.indexOf('vi-track');
  if (viTrackIdx >= 0) {
    const surrounding = c.substring(Math.max(0, viTrackIdx - 50), viTrackIdx + 100);
    console.log(surrounding);
  }
  
  // Check main.js
  console.log('\n=== main.js reference ===');
  const mainJsIdx = c.indexOf('main.js');
  if (mainJsIdx >= 0) {
    const surrounding = c.substring(Math.max(0, mainJsIdx - 50), mainJsIdx + 100);
    console.log(surrounding);
  }
  
} catch(e) { console.log('ERROR', e.message); }
await p.$disconnect();
