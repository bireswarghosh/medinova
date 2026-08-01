import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
const page = await p.page.findUnique({ where: { slug: 'index' }, select: { id: true, content: true } });
// Search for anything footer related
const terms = ['site-footer', 'footer-section', 'footer-', 'injectFooter', 'insertAdjacentHTML', 'footerHTML'];
for (const term of terms) {
  const idx = page.content.indexOf(term);
  if (idx >= 0) console.log('"' + term + '" found at', idx, ':', page.content.substring(Math.max(0, idx - 50), idx + 80));
  else console.log('"' + term + '" NOT found in content');
}
// Check if there's a script that injects footer after <!-- Footer -->
const afterComment = page.content.substring(page.content.indexOf('<!-- Footer -->'));
const hasFooterInject = afterComment.includes('insertAdjacentHTML') || afterComment.includes('innerHTML') || afterComment.includes('createElement');
console.log('Footer injection script after comment:', hasFooterInject);
await p.$disconnect();
