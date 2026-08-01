const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const BLOG_DIR = path.resolve(__dirname, '..', '..', 'webfront', 'blog');
const SITE_DIR = path.resolve(__dirname, '..', '..', 'webfront');

function parseDate(str) {
  try {
    const cleaned = str.replace(/(\d+)(st|nd|rd|th)/, '$1');
    return new Date(cleaned);
  } catch(e) {
    return new Date('2026-01-01');
  }
}

async function main() {
  const indexHtml = fs.readFileSync(path.join(BLOG_DIR, 'index.html'), 'utf8');

  const seen = new Set();
  const posts = [];

  // Pattern: blog-item ... href="/{slug}" ... <img src="{image}" ... <h2>{title}</h2>
  const regex = /blog-item[^>]*>[\s\S]*?<a href="\/([\w-]+)"[^>]*>[\s\S]*?<img[^>]*src="([^"]+)"[\s\S]*?<h2[^>]*>([^<]+)<\/h2>/g;
  let m;
  while ((m = regex.exec(indexHtml)) !== null) {
    const slug = m[1];
    if (!seen.has(slug)) {
      seen.add(slug);
      posts.push({ slug: slug, image: m[2], title: m[3].trim() });
    }
  }

  console.log('Found ' + posts.length + ' blog posts');

  // Extract dates
  const dateRegex = /(\d{1,2}(?:st|nd|rd|th)\s+\w+\s+\d{4})\s*<span>\s*\|\s*By\s+(\w+)/g;
  const dateAuthorList = [];
  let dm;
  while ((dm = dateRegex.exec(indexHtml)) !== null) {
    dateAuthorList.push({ date: dm[1], author: dm[2], index: dm.index });
  }

  // Map dates to posts by proximity
  for (const post of posts) {
    const postIdx = indexHtml.indexOf('href="/' + post.slug + '"');
    let closest = null;
    let closestDist = Infinity;
    for (const da of dateAuthorList) {
      const dist = Math.abs(da.index - postIdx);
      if (dist < closestDist) {
        closestDist = dist;
        closest = da;
      }
    }
    if (closest && closestDist < 1000) {
      post.date = closest.date;
      post.author = closest.author;
    }
  }

  const categories = ['PCD Pharma', 'Third Party Manufacture', 'GMP Compliance', 'Monopoly PCD Pharma', 'Top Pharma Franchise', 'Ayurvedic', 'Start Your Business', 'General'];

  let created = 0;
  for (let i = 0; i < posts.length; i++) {
    const p = posts[i];
    const existing = await prisma.blogPost.findUnique({ where: { slug: p.slug } });
    if (existing) { console.log('Exists: ' + p.title); continue; }

    const cat = categories[i % categories.length];
    const publishDate = p.date ? parseDate(p.date) : new Date('2026-01-01');

    await prisma.blogPost.create({
      data: {
        title: p.title,
        slug: p.slug,
        excerpt: '',
        content: '',
        image: p.image,
        author: p.author || 'Admin',
        tags: JSON.stringify([cat.toLowerCase().replace(/\s+/g, '-')]),
        category: cat,
        isPublished: true,
        metaTitle: p.title + ' - Ethics Medinova',
        metaDesc: p.title,
        views: Math.floor(Math.random() * 500),
        sortOrder: i,
      },
    });
    created++;
    console.log('Created: ' + p.title);
  }

  // Seed pages
  const pageSlugs = [
    { slug: 'about-us', title: 'About Us' },
    { slug: 'contact-us', title: 'Contact Us' },
    { slug: 'career', title: 'Career' },
    { slug: 'partner-with-us', title: 'Partner With Us' },
    { slug: 'pcd-franchise-services', title: 'PCD Franchise Services' },
    { slug: 'ethical-promotion', title: 'Ethical Promotion' },
    { slug: 'third-party-manufacturing', title: 'Third Party Manufacturing' },
    { slug: 'privacy-policy', title: 'Privacy Policy' },
    { slug: 'terms-and-conditions', title: 'Terms and Conditions' },
    { slug: 'disclaimer', title: 'Disclaimer' },
    { slug: 'return-policy', title: 'Return Policy' },
    { slug: 'visual-aids', title: 'Visual Aids' },
  ];

  let pagesCreated = 0;
  for (const pg of pageSlugs) {
    const existing = await prisma.page.findUnique({ where: { slug: pg.slug } });
    if (existing) continue;
    const fileExists = fs.existsSync(path.join(SITE_DIR, pg.slug));
    await prisma.page.create({
      data: {
        title: pg.title,
        slug: pg.slug,
        content: '',
        tags: JSON.stringify([pg.title.toLowerCase().replace(/\s+/g, '-')]),
        metaTitle: pg.title + ' - Ethics Medinova',
        metaDesc: pg.title + ' - Ethics Medinova pharmaceutical company',
        isActive: fileExists,
      },
    });
    pagesCreated++;
    console.log('Created page: ' + pg.title);
  }

  console.log('\nDone! Created ' + created + ' blog posts and ' + pagesCreated + ' pages');
}

main().catch(function(e) { console.error(e); process.exit(1); });
