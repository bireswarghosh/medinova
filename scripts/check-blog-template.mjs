import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

try {
  const t = await prisma.blogTemplate.findFirst({ where: { id: 1 } });
  const html = t.htmlContent;
  
  // Search for content end marker
  const ceIdx = html.indexOf('content end');
  console.log('=== "content end" INDEX:', ceIdx);
  if (ceIdx !== -1) {
    console.log(html.substring(Math.max(0, ceIdx - 800), Math.min(html.length, ceIdx + 100)));
  }
  
  // Search for content start marker
  const csIdx = html.indexOf('content start');
  console.log('\n=== "content start" INDEX:', csIdx);
  if (csIdx !== -1) {
    const start = Math.max(0, csIdx - 200);
    // Show from just before content start through to content end or a good chunk after
    let end = Math.min(html.length, csIdx + 5000);
    // Try to find content end to go further
    if (ceIdx !== -1 && ceIdx > csIdx) {
      end = Math.min(html.length, ceIdx + 100);
    }
    console.log(html.substring(start, end));
  }
  
  // Show the complete <div class="mt-4 blog-description"> section
  const descClass = 'blog-description';
  const bdIdx = html.indexOf(descClass);
  if (bdIdx !== -1) {
    // Find the opening div tag
    const divStart = html.lastIndexOf('<div', bdIdx);
    // Find the closing of this section - look for next </div> that closes blog-description
    const sectionStart = Math.max(0, divStart);
    // Instead of trying to parse, show a generous portion
    const sectionEnd = Math.min(html.length, bdIdx + 8000);
    console.log('\n\n=== COMPLETE blog-description SECTION ===');
    console.log(html.substring(sectionStart, sectionEnd));
  }

  // Find all images in the blog detail section
  console.log('\n\n=== IMG TAGS IN BLOG DETAIL SECTION ===');
  const detailStart = html.indexOf('about-blog');
  const detailEnd = html.indexOf('recent-blog');
  if (detailStart !== -1 && detailEnd !== -1) {
    const detailSection = html.substring(detailStart, detailEnd);
    const imgRegex = /<img[^>]+>/gi;
    let imgMatch;
    while ((imgMatch = imgRegex.exec(detailSection)) !== null) {
      console.log(imgMatch[0]);
    }
  }
  
} catch(e) { console.error('ERROR:', e.message); }
await prisma.$disconnect();
