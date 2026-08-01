import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  let c = career.content;
  
  // Find the map section - it's after contact-form-section and before gallery/footer
  // Look for map-wrapper style-2
  const mapStart = c.indexOf('map-wrapper style-2');
  if (mapStart >= 0) {
    // Find the opening div that contains this class
    const openDiv = c.lastIndexOf('<div', mapStart);
    // Find the matching closing divs - we need to find where this section ends
    // The map section typically ends with </div></div> before the gallery section
    const galleryStart = c.indexOf('gallery');
    if (galleryStart >= 0 && galleryStart > mapStart) {
      // Remove from openDiv to just before gallery section
      const beforeMap = c.substring(0, openDiv);
      const afterGallery = c.substring(galleryStart);
      c = beforeMap + afterGallery;
      console.log('Map section removed successfully');
    } else {
      // Fallback: try finding the end of the map section
      // Look for the pattern: after map content, before next section
      const sectionStart = c.indexOf('<section', mapStart + 100);
      if (sectionStart >= 0) {
        c = c.substring(0, openDiv) + c.substring(sectionStart);
        console.log('Map section removed (fallback method)');
      }
    }
  } else {
    console.log('No map section found');
  }
  
  await p.page.update({where:{slug:'career'},data:{content: c}});
  console.log('Career page updated');
  console.log('New length:', c.length);
  console.log('Map exists:', c.includes('map-wrapper'));
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
