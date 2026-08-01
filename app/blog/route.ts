import { prisma } from '@/lib/prisma'
import { MENU_SYNC_SCRIPT } from '@/lib/menu-sync'
import { CHAT_WIDGET_SCRIPT } from '@/lib/chat-widget'
import { LETS_TALK_MOBILE_CSS } from '@/lib/lets-talk-css'

export const dynamic = 'force-dynamic'

const POSTS_PER_PAGE = 6

function buildCard(p: any) {
  const img = p.image ? (p.image.startsWith('http') ? p.image : p.image) : '/images/uploads/blog-placeholder.svg'
  const date = p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : ''
  return `
    <div class="col-lg-4 col-md-6 mb-4 blog-card-wrapper" data-category="${p.category || ''}">
      <a href="/${p.slug}" class="blog-card" style="display:block;text-decoration:none;color:inherit;border-radius:12px;overflow:hidden;background:#fff;box-shadow:0 4px 20px rgba(0,0,0,.08);transition:transform .2s,box-shadow .2s;height:100%;">
        <div style="overflow:hidden;height:200px;">
          <img src="${img}" alt="${p.title}" style="width:100%;height:100%;object-fit:cover;transition:transform .3s;" onerror="this.src='/images/uploads/blog-placeholder.svg'" />
        </div>
        <div style="padding:20px;">
          <div style="font-size:12px;color:#888;margin-bottom:8px;">
            ${p.category ? '<span style="background:#f0fdf4;color:#16a34a;padding:2px 10px;border-radius:20px;font-weight:600;margin-right:8px;">' + p.category + '</span>' : ''}
            ${date}
          </div>
          <h3 style="font-size:17px;font-weight:700;margin:0 0 8px;color:#1a1a1a;line-height:1.4;">${p.title}</h3>
          <p style="font-size:13.5px;color:#666;margin:0;line-height:1.6;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">${p.excerpt || ''}</p>
          <span style="display:inline-block;margin-top:12px;font-size:13px;font-weight:600;color:#16a34a;">Read More &rarr;</span>
        </div>
      </a>
    </div>`
}

function buildHtml(
  allPosts: any[],
  initialPosts: any[],
  categories: { category: string; count: number }[],
  menuHtml: string,
  totalPosts: number
) {
  const initialCards = initialPosts.map(buildCard).join('')

  const categoryLinks = categories.map(c => {
    const active = false
    return `
      <li class="nav-item">
        <a class="nav-link mb-2" href="/blog?category=${encodeURIComponent(c.category)}">${c.category} <span style="opacity:.6;font-size:12px;">(${c.count})</span></a>
      </li>`
  }).join('')

  const allPostsJson = JSON.stringify(allPosts.map(p => ({
    title: p.title, slug: p.slug, image: p.image || '/images/uploads/blog-placeholder.svg',
    excerpt: p.excerpt || '', category: p.category || '',
    date: p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : '',
  })))

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Blog | Ethics Medinova</title>
<link rel="stylesheet" href="/assets/css/app.min.css"/>
<link rel="stylesheet" href="/assets/css/fontawesome.min.css"/>
<link rel="stylesheet" href="/assets/css/style.css"/>
<style>
body{margin:0;font-family:'Inter',sans-serif;background:#f9fafb;color:#1a1a1a;}
.blog-card:hover{transform:translateY(-4px);box-shadow:0 8px 30px rgba(0,0,0,.12)!important;}
.blog-card:hover img{transform:scale(1.05);}

.category-section{background:radial-gradient(circle at 0 0,#166534 0,#14532d 42%,#052e16 100%)!important;border:none!important;padding:0;margin-bottom:1rem;border-radius:1rem;overflow:hidden}
.category-title{font-size:18px;font-weight:800;color:#fff;background:linear-gradient(135deg,#16a34a,#22c55e);border-bottom:1px solid rgba(255,255,255,.15);padding:10px 0;margin-bottom:0;text-align:center;text-transform:uppercase;letter-spacing:1px}
.sidebar-inner-ul{padding:6px 0;margin:0!important;list-style:none!important}
.sidebar-inner-ul .nav-link{margin-bottom:0!important;color:#dcfce7!important;font-weight:500!important;padding:10px 18px!important;transition:all .3s ease;display:block;text-decoration:none}
.sidebar-inner-ul .nav-item{border-bottom:1px solid rgba(255,255,255,.1)!important;border-radius:0;transition:all .3s ease;padding:0;list-style:none!important;margin:0!important}
.sidebar-inner-ul .nav-item:hover{background:rgba(34,197,94,.15)!important;border-radius:8px}
.sidebar-inner-ul .nav-item:hover .nav-link{color:#86efac!important}
.sidebar .sidebar-inner-ul{color:inherit!important;font-weight:inherit!important;margin-left:0!important;list-style:none!important}
.sidebar ul{margin:0!important;padding:0!important;list-style:none!important;color:inherit!important}
.sidebar ul li{margin:0!important;padding:0!important;list-style:none!important}
.sidebar ul li a{color:#dcfce7!important;padding:10px 18px!important;display:block;text-decoration:none}
.sidebar{padding:0!important;border-radius:1rem!important}

.enquiry-form{background:#fff;border-radius:1rem;box-shadow:0 4px 20px rgba(0,0,0,.06);overflow:hidden;margin-bottom:1.5rem;padding:20px;}
.form-title{font-size:18px;font-weight:800;color:#fff;background:linear-gradient(135deg,#05105a,#16a34a);padding:12px 16px;margin:-20px -20px 16px;text-align:center;letter-spacing:.5px;border-radius:1rem 1rem 0 0;}
.form-do-not-apply{font-size:12px;color:#888;text-align:center;margin-bottom:12px;}

.load-more-btn{display:inline-block;padding:12px 36px;background:linear-gradient(135deg,#16a34a,#22c55e);color:#fff;font-size:15px;font-weight:600;border:none;border-radius:8px;cursor:pointer;transition:all .3s ease;text-decoration:none;}
.load-more-btn:hover{transform:translateY(-2px);box-shadow:0 6px 20px rgba(22,163,74,.3);background:linear-gradient(135deg,#15803d,#16a34a);}
.load-more-btn:disabled{opacity:.5;cursor:not-allowed;transform:none;box-shadow:none;}

.blog-banner{background:linear-gradient(135deg,#05105a 0%,#16a34a 100%);padding:60px 0 40px;text-align:center;color:#fff}
.blog-banner h1{font-size:32px;font-weight:800;margin:0 0 8px}
.blog-banner p{font-size:15px;margin:0;opacity:.85}

#blogdetails a{color:#f9f9ff!important}
#blogdetails .blog-description a{color:#f9f9ff!important}
</style>
<script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
<script src="/assets/js/app.min.js"></script>
<script src="/assets/js/main.js"></script>
</head>
<body>
${menuHtml}

<section class="blog about-blog py-3" style="background:#e9e9e9; border-bottom: 1px solid #e0e0e0;">
  <div class="container-fluid px-5">
    <div class="blog-bradcrum d-flex flex-wrap align-items-center" style="font-size: 16px; color: #555;">
      <span class="me-2"><a href="/" style="color: #666; text-decoration: none;">Home</a></span>
      <span class="devider mx-2" style="color: #999;">/</span>
      <span><h1 class="m-0 p-0" style="color: #333; text-decoration: none; font-weight: 600; font-size:15px">Blog</h1></span>
    </div>
  </div>
</section>

<section class="container my-5" id="blogdetails">
  <div class="row">

    <div class="col-lg-9 col-md-12 mb-4">
      <div class="p-4">
        <div class="row" id="blog-grid">
          ${initialCards}
        </div>
        <div class="text-center mt-4" id="load-more-area">
          ${totalPosts > POSTS_PER_PAGE
            ? '<button class="load-more-btn" id="loadMoreBtn">Load More</button>'
            : ''
          }
        </div>
      </div>
    </div>

    <div class="col-md-3 col-lg-3" id="two">
      <div class="sidebar">
        <div class="category-section mb-4">
          <h4 class="category-title">Blog Categories</h4>
          <ul class="nav flex-column sidebar-inner-ul" style="margin:0;padding:6px 0;list-style:none;color:#dcfce7;font-weight:500;margin-left:0">
            ${categoryLinks || '<li class="nav-item"><a class="nav-link mb-2" href="/blog">All Posts</a></li>'}
          </ul>
        </div>

        <div class="enquiry-form">
          <h4 class="form-title">Enquire Now</h4>
          <p class="form-do-not-apply">(Do not apply for jobs)</p>
          <form id="enquiryForm">
            <div class="row">
              <div class="col-lg-6 mb-3">
                <input type="text" class="form-control" name="name" placeholder="Name" required />
              </div>
              <div class="col-lg-6 mb-3">
                <input type="email" class="form-control" name="email" placeholder="Email" required />
              </div>
            </div>
            <div class="row">
              <div class="col-lg-6 mb-3">
                <input type="tel" class="form-control" name="phone" placeholder="Phone" required />
              </div>
              <div class="col-lg-6 mb-3">
                <input type="text" class="form-control" name="city" placeholder="City" required />
              </div>
            </div>
            <div class="col-lg-12 mb-3">
              <textarea class="form-control" name="message" rows="3" placeholder="Your Message"></textarea>
            </div>
            <div class="col-lg-12 text-center">
              <button type="submit" class="btn btn-primary" style="background:linear-gradient(135deg,#16a34a,#22c55e);border:none;padding:10px 30px;border-radius:8px;font-weight:600;">Submit Enquiry</button>
            </div>
          </form>
        </div>
      </div>
    </div>

  </div>
</section>

<script>
(function(){
  var ALL_POSTS = ${allPostsJson};
  var INITIAL = ${POSTS_PER_PAGE};
  var loaded = INITIAL;

  function createCard(p) {
    var img = p.image || '/images/uploads/blog-placeholder.svg';
    return '<div class="col-lg-4 col-md-6 mb-4 blog-card-wrapper">' +
      '<a href="/' + p.slug + '" class="blog-card" style="display:block;text-decoration:none;color:inherit;border-radius:12px;overflow:hidden;background:#fff;box-shadow:0 4px 20px rgba(0,0,0,.08);transition:transform .2s,box-shadow .2s;height:100%;">' +
        '<div style="overflow:hidden;height:200px;">' +
          '<img src="' + img + '" alt="' + p.title.replace(/"/g, '&quot;') + '" style="width:100%;height:100%;object-fit:cover;transition:transform .3s;" onerror="this.src=&quot;/images/uploads/blog-placeholder.svg&quot;" />' +
        '</div>' +
        '<div style="padding:20px;">' +
          '<div style="font-size:12px;color:#888;margin-bottom:8px;">' +
            (p.category ? '<span style="background:#f0fdf4;color:#16a34a;padding:2px 10px;border-radius:20px;font-weight:600;margin-right:8px;">' + p.category + '</span>' : '') +
            p.date +
          '</div>' +
          '<h3 style="font-size:17px;font-weight:700;margin:0 0 8px;color:#1a1a1a;line-height:1.4;">' + p.title + '</h3>' +
          '<p style="font-size:13.5px;color:#666;margin:0;line-height:1.6;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">' + (p.excerpt || '') + '</p>' +
          '<span style="display:inline-block;margin-top:12px;font-size:13px;font-weight:600;color:#16a34a;">Read More &rarr;</span>' +
        '</div>' +
      '</a>' +
    '</div>';
  }

  var btn = document.getElementById('loadMoreBtn');
  if (btn) {
    btn.addEventListener('click', function() {
      var grid = document.getElementById('blog-grid');
      var batch = ALL_POSTS.slice(loaded, loaded + ${POSTS_PER_PAGE});
      batch.forEach(function(p) {
        grid.insertAdjacentHTML('beforeend', createCard(p));
      });
      loaded += batch.length;
      if (loaded >= ALL_POSTS.length) {
        btn.style.display = 'none';
      }
    });
  }

  document.querySelectorAll('section.blog.about-blog, section.about-blog, .blog.about-blog, .blog-bradcrum, .breadcrumb-area').forEach(function(el){ el.remove(); });
})();
</script>
</body>
</html>`
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const categoryFilter = url.searchParams.get('category')

  const where: any = { isPublished: true }
  if (categoryFilter) where.category = categoryFilter

  const [allPosts, categories] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      select: {
        id: true, title: true, slug: true, excerpt: true,
        image: true, author: true, category: true, createdAt: true,
      },
    }),
    prisma.blogPost.groupBy({
      by: ['category'],
      where: { isPublished: true },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    }),
  ])

  const catList = categories.map(c => ({ category: c.category || 'Uncategorized', count: c._count.id }))
  const initialPosts = allPosts.slice(0, POSTS_PER_PAGE)

  const menuData = await prisma.menuItem.findMany({
    where: { menu: 'main', isActive: true },
    orderBy: { position: 'asc' },
  })

  const menuJson = buildMenuTree(menuData, null)
  const menuHtml = buildMenuHtml(menuJson)

  let html = buildHtml(allPosts, initialPosts, catList, menuHtml, allPosts.length)
  if (html.includes('</body>') && !html.includes('renderBdThemesMenu')) {
    html = html.replace('</body>', LETS_TALK_MOBILE_CSS + '\n' + MENU_SYNC_SCRIPT + '\n' + CHAT_WIDGET_SCRIPT + '\n</body>')
  }

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  })
}

function buildMenuTree(items: any[], parentId: string | null): any[] {
  return items
    .filter(i => i.parentId === parentId)
    .map(i => ({
      ...i,
      children: buildMenuTree(items, i.id),
    }))
}

function buildMenuList(items: any[]): string {
  return items.map(i => {
    const hasChildren = i.children && i.children.length > 0
    if (hasChildren) {
      return `<li class="menu-item-has-children"><a href="${i.url || '#'}">${i.label}</a><ul class="sub-menu">${buildMenuList(i.children)}</ul></li>`
    }
    return `<li><a href="${i.url || '#'}">${i.label}</a></li>`
  }).join('')
}

function buildMenuHtml(items: any[]): string {
  const lis = buildMenuList(items)
  return `<header class="th-header header-layout1"><div class="sticky-wrapper"><div class="menu-area"><div class="container"><div class="row align-items-center justify-content-between"><div class="col-auto"><div class="header-logo"><a href="/"><img class="site-logo-img" src="/images/uploads/1783929968715-hwnse0.png" alt="Ethics Medinova" style="max-width:161px;" /></a></div></div><div class="col-auto d-none d-lg-inline-block"><nav class="main-menu d-none d-lg-inline-block"><ul>${lis}</ul></nav></div></div></div></div></div></header>`
}
