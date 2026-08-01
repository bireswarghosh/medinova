import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
const page = await p.page.findUnique({ where: { slug: 'about-us' }, select: { content: true } });
// Find body content between <body> and </body>
const bodyMatch = page.content.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
if (bodyMatch) {
  const body = bodyMatch[1];
  // Show body content without header/footer
  console.log('BODY LENGTH:', body.length);
  // Find all class attributes
  const classes = [...body.matchAll(/class="([^"]*)"/g)].map(m => m[1]);
  console.log('UNIQUE CLASSES:', [...new Set(classes)].join('\n'));
}
await p.$disconnect();
