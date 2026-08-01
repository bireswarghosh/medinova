const Database = require('better-sqlite3')
const { PrismaClient } = require('@prisma/client')
const path = require('path')

const sqlite = new Database(path.resolve(__dirname, '../prisma/medinova.db'))
const pg = new PrismaClient()

function readAll(table) {
  try {
    return sqlite.prepare(`SELECT * FROM "${table}"`).all()
  } catch {
    return []
  }
}

function b(v) { return v === 1 || v === true }

async function main() {
  console.log('Migrating from SQLite to PostgreSQL...\n')

  // 1. Roles
  const roles = readAll('Role')
  for (const r of roles) {
    await pg.role.upsert({
      where: { id: r.id },
      update: { name: r.name, description: String(r.description || ''), permissions: String(r.permissions || '[]'), isDefault: b(r.isDefault) },
      create: { id: r.id, name: r.name, description: String(r.description || ''), permissions: String(r.permissions || '[]'), isDefault: b(r.isDefault) },
    })
  }
  console.log(`Roles: ${roles.length}`)

  // 2. Users
  const users = readAll('User')
  for (const u of users) {
    await pg.user.upsert({
      where: { id: u.id },
      update: {
        email: u.email, name: u.name, password: String(u.password),
        role: String(u.role || 'admin'), roleId: u.roleId || null,
        isActive: b(u.isActive),
        lastLogin: u.lastLogin ? new Date(u.lastLogin) : null,
      },
      create: {
        id: u.id, email: u.email, name: u.name, password: String(u.password),
        role: String(u.role || 'admin'), roleId: u.roleId || null,
        isActive: b(u.isActive),
        lastLogin: u.lastLogin ? new Date(u.lastLogin) : null,
      },
    })
  }
  console.log(`Users: ${users.length}`)

  // 3. Categories
  const categories = readAll('Category')
  for (const c of categories) {
    await pg.category.upsert({
      where: { id: c.id },
      update: { name: c.name, slug: c.slug, type: String(c.type || 'dosage_form'), parentId: c.parentId || null },
      create: { id: c.id, name: c.name, slug: c.slug, type: String(c.type || 'dosage_form'), parentId: c.parentId || null },
    })
  }
  console.log(`Categories: ${categories.length}`)

  // 4. Products
  const products = readAll('Product')
  for (const p of products) {
    await pg.product.upsert({
      where: { id: p.id },
      update: {
        name: p.name, slug: p.slug, composition: String(p.composition || ''),
        packing: String(p.packing || ''), image: String(p.image || ''),
        galleryImages: String(p.galleryImages || '[]'), description: String(p.description || ''),
        categoryId: p.categoryId || null, isActive: b(p.isActive),
        sortOrder: Number(p.sortOrder || 0), tags: String(p.tags || '[]'),
        metaTitle: String(p.metaTitle || ''), metaDesc: String(p.metaDesc || ''),
      },
      create: {
        id: p.id, name: p.name, slug: p.slug, composition: String(p.composition || ''),
        packing: String(p.packing || ''), image: String(p.image || ''),
        galleryImages: String(p.galleryImages || '[]'), description: String(p.description || ''),
        categoryId: p.categoryId || null, isActive: b(p.isActive),
        sortOrder: Number(p.sortOrder || 0), tags: String(p.tags || '[]'),
        metaTitle: String(p.metaTitle || ''), metaDesc: String(p.metaDesc || ''),
      },
    })
  }
  console.log(`Products: ${products.length}`)

  // 5. Pages
  const pages = readAll('Page')
  for (const p of pages) {
    await pg.page.upsert({
      where: { id: p.id },
      update: {
        title: p.title, slug: p.slug, content: String(p.content || ''),
        tags: String(p.tags || '[]'), metaTitle: String(p.metaTitle || ''),
        metaDesc: String(p.metaDesc || ''), isActive: b(p.isActive),
      },
      create: {
        id: p.id, title: p.title, slug: p.slug, content: String(p.content || ''),
        tags: String(p.tags || '[]'), metaTitle: String(p.metaTitle || ''),
        metaDesc: String(p.metaDesc || ''), isActive: b(p.isActive),
      },
    })
  }
  console.log(`Pages: ${pages.length}`)

  // 6. BlogPosts
  const blogs = readAll('BlogPost')
  for (const b2 of blogs) {
    await pg.blogPost.upsert({
      where: { id: b2.id },
      update: {
        title: b2.title, slug: b2.slug, excerpt: String(b2.excerpt || ''),
        content: String(b2.content || ''), image: String(b2.image || ''),
        author: String(b2.author || 'Admin'), tags: String(b2.tags || '[]'),
        category: String(b2.category || 'general'), isPublished: b(b2.isPublished),
        metaTitle: String(b2.metaTitle || ''), metaDesc: String(b2.metaDesc || ''),
        views: Number(b2.views || 0), sortOrder: Number(b2.sortOrder || 0),
      },
      create: {
        id: b2.id, title: b2.title, slug: b2.slug, excerpt: String(b2.excerpt || ''),
        content: String(b2.content || ''), image: String(b2.image || ''),
        author: String(b2.author || 'Admin'), tags: String(b2.tags || '[]'),
        category: String(b2.category || 'general'), isPublished: b(b2.isPublished),
        metaTitle: String(b2.metaTitle || ''), metaDesc: String(b2.metaDesc || ''),
        views: Number(b2.views || 0), sortOrder: Number(b2.sortOrder || 0),
      },
    })
  }
  console.log(`BlogPosts: ${blogs.length}`)

  // 7. Enquiries
  const enquiries = readAll('Enquiry')
  for (const e of enquiries) {
    await pg.enquiry.upsert({
      where: { id: e.id },
      update: {
        name: e.name, email: e.email, phone: String(e.phone || ''),
        city: String(e.city || ''), message: String(e.message || ''), read: b(e.read),
      },
      create: {
        id: e.id, name: e.name, email: e.email, phone: String(e.phone || ''),
        city: String(e.city || ''), message: String(e.message || ''), read: b(e.read),
        createdAt: e.createdAt ? new Date(e.createdAt) : new Date(),
      },
    })
  }
  console.log(`Enquiries: ${enquiries.length}`)

  // 8. VisualAids
  const va = readAll('VisualAid')
  for (const v of va) {
    await pg.visualAid.upsert({
      where: { id: v.id },
      update: {
        title: v.title, slug: v.slug, description: String(v.description || ''),
        image: String(v.image || ''), pdfUrl: String(v.pdfUrl || ''),
        flipbookUrl: String(v.flipbookUrl || ''), sortOrder: Number(v.sortOrder || 0),
        isActive: b(v.isActive), metaTitle: String(v.metaTitle || ''),
        metaDesc: String(v.metaDesc || ''), tags: String(v.tags || '[]'),
      },
      create: {
        id: v.id, title: v.title, slug: v.slug, description: String(v.description || ''),
        image: String(v.image || ''), pdfUrl: String(v.pdfUrl || ''),
        flipbookUrl: String(v.flipbookUrl || ''), sortOrder: Number(v.sortOrder || 0),
        isActive: b(v.isActive), metaTitle: String(v.metaTitle || ''),
        metaDesc: String(v.metaDesc || ''), tags: String(v.tags || '[]'),
      },
    })
  }
  console.log(`VisualAids: ${va.length}`)

  // 9. MenuItems
  const menus = readAll('MenuItem')
  for (const m of menus) {
    await pg.menuItem.upsert({
      where: { id: m.id },
      update: {
        label: m.label, url: String(m.url || '/'), target: String(m.target || ''),
        parentId: m.parentId || null, position: Number(m.position || 0),
        menu: String(m.menu || 'main'), isActive: b(m.isActive),
      },
      create: {
        id: m.id, label: m.label, url: String(m.url || '/'), target: String(m.target || ''),
        parentId: m.parentId || null, position: Number(m.position || 0),
        menu: String(m.menu || 'main'), isActive: b(m.isActive),
      },
    })
  }
  console.log(`MenuItems: ${menus.length}`)

  // 10. Settings
  const settings = readAll('Setting')
  for (const s of settings) {
    await pg.setting.upsert({
      where: { key: s.key },
      update: { value: String(s.value || '') },
      create: { key: s.key, value: String(s.value || '') },
    })
  }
  console.log(`Settings: ${settings.length}`)

  // 11. SiteSettings
  const siteSettings = readAll('SiteSetting')
  for (const s of siteSettings) {
    await pg.siteSetting.upsert({
      where: { key: s.key },
      update: { value: String(s.value || '') },
      create: { key: s.key, value: String(s.value || '') },
    })
  }
  console.log(`SiteSettings: ${siteSettings.length}`)

  // 12. HomePageTemplates
  const templates = readAll('HomePageTemplate')
  for (const t of templates) {
    await pg.homePageTemplate.upsert({
      where: { id: t.id },
      update: { name: t.name, description: String(t.description || ''), htmlContent: String(t.htmlContent || ''), isActive: b(t.isActive) },
      create: { id: t.id, name: t.name, description: String(t.description || ''), htmlContent: String(t.htmlContent || ''), isActive: b(t.isActive) },
    })
  }
  console.log(`HomePageTemplates: ${templates.length}`)

  // 13. SocialAccounts
  const socials = readAll('SocialAccount')
  for (const s of socials) {
    try {
      await pg.socialAccount.create({
        data: {
          id: s.id, platform: String(s.platform || ''), url: String(s.url || ''),
          pageId: String(s.pageId || ''), pageName: String(s.pageName || ''),
          username: String(s.username || ''), bio: String(s.bio || ''),
          profilePic: String(s.profilePic || ''), website: String(s.website || ''),
          followers: Number(s.followers || 0), following: Number(s.following || 0),
          engagement: Number(s.engagement || 0), posts: Number(s.posts || 0),
          avgLikes: Number(s.avgLikes || 0), avgComments: Number(s.avgComments || 0),
          avgShares: Number(s.avgShares || 0), growth: String(s.growth || '[]'),
          recentPosts: String(s.recentPosts || '[]'), isVerified: b(s.isVerified),
          accessToken: String(s.accessToken || ''), refreshToken: String(s.refreshToken || ''),
          tokenExpiry: s.tokenExpiry ? new Date(s.tokenExpiry) : null,
        },
      })
    } catch (e) { console.log(`  SocialAccount skip: ${e.message?.slice(0, 60)}`) }
  }
  console.log(`SocialAccounts: ${socials.length}`)

  // 14. GMBProfiles
  const gmbs = readAll('GMBProfile')
  for (const g of gmbs) {
    try {
      await pg.gMBProfile.create({
        data: {
          id: g.id, url: String(g.url || ''), accountId: String(g.accountId || ''),
          locationId: String(g.locationId || ''), businessName: String(g.businessName || ''),
          address: String(g.address || ''), phone: String(g.phone || ''),
          website: String(g.website || ''), category: String(g.category || ''),
          rating: Number(g.rating || 0), reviewCount: Number(g.reviewCount || 0),
          reviews: String(g.reviews || '[]'), photosCount: Number(g.photosCount || 0),
          postsCount: Number(g.postsCount || 0), qAndA: Number(g.qAndA || 0),
          verified: b(g.verified), hours: String(g.hours || ''),
          accessToken: String(g.accessToken || ''), refreshToken: String(g.refreshToken || ''),
          tokenExpiry: g.tokenExpiry ? new Date(g.tokenExpiry) : null,
        },
      })
    } catch (e) { console.log(`  GMBProfile skip: ${e.message?.slice(0, 60)}`) }
  }
  console.log(`GMBProfiles: ${gmbs.length}`)

  // 15. Competitors
  const comps = readAll('Competitor')
  for (const c of comps) {
    await pg.competitor.create({
      data: {
        id: c.id, name: c.name, url: String(c.url || ''),
        domain: String(c.domain || ''), traffic: Number(c.traffic || 0),
        keywordCount: Number(c.keywordCount || 0), backlinks: Number(c.backlinks || 0),
        da: Number(c.da || 0), socialFollowers: Number(c.socialFollowers || 0),
        rating: Number(c.rating || 0), sortOrder: Number(c.sortOrder || 0),
      },
    })
  }
  console.log(`Competitors: ${comps.length}`)

  // 16. SEOKeywords
  const keywords = readAll('SEOKeyword')
  for (const k of keywords) {
    await pg.sEOKeyword.create({
      data: {
        id: k.id, keyword: k.keyword, position: Number(k.position || 0),
        previousPosition: Number(k.previousPosition || 0),
        searchVolume: Number(k.searchVolume || 0), url: String(k.url || '/'),
        traffic: Number(k.traffic || 0), difficulty: Number(k.difficulty || 0),
        trend: String(k.trend || '[]'), sortOrder: Number(k.sortOrder || 0),
      },
    })
  }
  console.log(`SEOKeywords: ${keywords.length}`)

  // 17. GuideSteps
  const guides = readAll('GuideStep')
  for (const g of guides) {
    await pg.guideStep.upsert({
      where: { id: g.id },
      update: { title: String(g.title || ''), desc: String(g.desc || ''), difficulty: String(g.difficulty || ''), time: String(g.time || ''), status: String(g.status || 'pending') },
      create: { id: g.id, step: Number(g.step), title: String(g.title || ''), desc: String(g.desc || ''), difficulty: String(g.difficulty || ''), time: String(g.time || ''), status: String(g.status || 'pending') },
    })
  }
  console.log(`GuideSteps: ${guides.length}`)

  // 18. AuditLogs
  const audits = readAll('AuditLog')
  let auditCount = 0
  for (const a of audits) {
    try {
      await pg.auditLog.create({
        data: {
          userId: a.userId, action: String(a.action || ''),
          entity: String(a.entity || ''), entityId: String(a.entityId || ''),
          details: String(a.details || ''), ip: String(a.ip || ''),
          createdAt: a.createdAt ? new Date(a.createdAt) : new Date(),
        },
      })
      auditCount++
    } catch (e) { /* skip */ }
  }
  console.log(`AuditLogs: ${auditCount}/${audits.length}`)

  // 19. VisitorSessions (skip if large - these are analytics, not critical)
  const sessions = readAll('VisitorSession')
  const pageViews = readAll('PageView')
  const clickEvents = readAll('ClickEvent')
  console.log(`VisitorSessions: ${sessions.length}, PageViews: ${pageViews.length}, ClickEvents: ${clickEvents.length} (skipping - analytics data)`)

  console.log('\nMigration complete!')
  sqlite.close()
  await pg.$disconnect()
}

main().catch(e => { console.error(e); process.exit(1) })
