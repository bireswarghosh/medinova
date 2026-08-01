# Ethics Medinova - Single App Migration (Pending Tasks)

## Project Status: ~95% Complete

---

## What Was Done

### Phase 1: Merged Two Servers Into One
- **Old setup**: Python proxy (`serve_site.py` port 8000) + Next.js admin (port 3001)
- **New setup**: Single Next.js app serving everything
- Python proxy is NO LONGER NEEDED for serving frontend pages

### Phase 2: All webfront assets copied to `admin-panel/public/`
- `styleat/` (62 files - CSS framework)
- `assets/` (84 files - css/, js/, img/, fonts/ subdirs)
- `Products/` (701 product images)
- `images/` (642 files)
- `fonts/` (15 files), `webfonts/` (8 files)
- `storage/` (6 files)
- Blog data JSON files, favicon, chat-widget.js

### Phase 3: 359 pages imported into DB
- PostgreSQL `Page` model via migration script at `scripts/import-pages.ts`
- All webfront HTML files stored as `slug` + `content` in DB
- 10 initially failed entries fixed with separate insert script

### Phase 4: Route Architecture
- **`app/[[...slug]]/route.ts`** - Catch-all route serving HTML pages from DB
- **`app/sitemap.ts`** - Dynamic sitemap from DB (products, pages, blogs)
- **`app/robots.ts`** - robots.txt with default rules
- **`app/api/files/route.ts`** - Updated to read/write from DB (not filesystem)
- **`app/admin/editor/[slug]/page.tsx`** - Editor updated, no more localhost:8000 refs
- **`app/api/robots/route.ts`** and **`app/api/sitemap/route.ts`** - Existing API routes (behind auth)

### Phase 5: Generators Updated
- `lib/generate-product-html.ts` - Now upserts into `Page` table after writing HTML
- `lib/generate-blog-html.ts` - Now upserts into `Page` table after writing HTML

### Phase 6: Deployment Prep & URL Fixes
- Removed `output: "standalone"` and `serverExternalPackages` from `next.config.ts`
- Added `NEXT_PUBLIC_SITE_URL` to `.env`
- Cleaned up `vercel.json` (removed PRISMA_GENERATE_DATAPRXY)
- Fixed all `localhost:8000` hardcoded references across ~30 files → now use `NEXT_PUBLIC_SITE_URL`
- Fixed `ethicsmedinova.com` hardcoded reference in `app/api/seo/fix/route.ts`
- Created `public/storage/photos/` subdirectory (fixes `/storage/photos/*.webp` 404s)
- Copied `bg6.webp` as `bg6.png` (fixes `/images/bg6.png` 404)
- Verified fontawesome webfonts paths are correct

### Verified Working
- Homepage (/) -> redirects to /index (156KB)
- All pages serve from DB (/about-us 73KB, /tablets 649KB, etc.)
- Static assets serve correctly (/assets/css/app.min.css 234KB, /assets/js/app.min.js 376KB)
- robots.txt returns correct content with sitemap URL
- sitemap.xml returns 117KB XML with all URLs (ethicsmedinova.com base)
- Admin panel loads (/admin, /admin/pages, /admin/products, etc.)
- Live editor works end-to-end (load from DB -> edit -> save to DB -> verify public page)
- All API routes work (/api/products, /api/categories, /api/blog, etc.)

---

## Remaining Tasks

### 1. Prepare Vercel Deployment Config (HIGH)
- [x] Remove `output: "standalone"` from `next.config.ts` (not needed for Vercel)
- [x] Add `NEXT_PUBLIC_SITE_URL` to `.env` (set to `https://ethicsmedinova.com`)
- [x] Update `vercel.json` (removed PRISMA_GENERATE_DATAPRXY, cleaned up)
- [ ] Configure Vercel Postgres (or Neon) as the database
- [ ] Update `.env` with production DATABASE_URL
- [x] Remove `serverExternalPackages: ["better-sqlite3"]` (not needed)

### 2. Verify Full Admin Panel Functionality (HIGH)
- [ ] Test all admin pages load correctly
- [ ] Test product CRUD (create, edit, delete)
- [ ] Test blog CRUD
- [ ] Test category management
- [ ] Test page management
- [ ] Test user management
- [ ] Test settings page
- [ ] Test SEO audit tools
- [ ] Test AI chat configuration
- [ ] Test file upload functionality
- [ ] Test product/blog template generation (generators now upsert to DB)

### 3. Test Product/Blog Generators (MEDIUM)
- [ ] Generate a product HTML and verify it appears in DB `Page` table
- [ ] Generate a blog HTML and verify it appears in DB `Page` table
- [ ] Verify generated pages are accessible at their URLs

### 4. Fix Storage Image 404s (MEDIUM)
- [x] Created `public/storage/photos/` subdirectory with all 6 storage files copied
- HTML references `/storage/photos/*.webp` now resolve correctly
- Only 6 files exist in `public/storage/` - may need more from original server
- These images were originally served by the Python server

### 5. Known Issues
- [x] `/images/bg6.png` - Fixed: copied bg6.webp as bg6.png
- `/product_1765359955.jpg` returns 404 (product image reference - may be in DB content)
- [x] `fonts/fontawesome/webfonts/` paths - Verified working (public/webfonts/ has all 8 files)

---

## Key Files Reference

| File | Purpose |
|------|---------|
| `app/[[...slug]]/route.ts` | Main catch-all: serves HTML from DB, static files from public/ |
| `app/sitemap.ts` | Dynamic sitemap.xml from DB |
| `app/robots.ts` | robots.txt with default rules |
| `app/api/files/route.ts` | GET/PUT page content (used by live editor) |
| `app/admin/editor/[slug]/page.tsx` | Live editor UI |
| `proxy.ts` | Auth middleware for /admin/* and /api/* routes |
| `next.config.ts` | Next.js config (standalone removed for Vercel) |
| `prisma/schema.prisma` | DB schema with Page, Product, BlogPost, etc. |
| `lib/generate-product-html.ts` | Product HTML generator (upserts to Page table) |
| `lib/generate-blog-html.ts` | Blog HTML generator (upserts to Page table) |
| `lib/prisma.ts` | Prisma client singleton |
| `lib/auth.ts` | JWT auth, password verification |
| `scripts/import-pages.ts` | Migration script for importing webfront HTML to DB |

## Environment Variables (.env)
```
DATABASE_URL=postgresql://...
NEXT_PUBLIC_SITE_URL=https://ethicsmedinova.com
```

## Auth
- Admin: `admin@medinova.com` / `admin123`
- JWT secret: `medinova-admin-secret-key-2026`
- Token stored as `token` cookie

## Database
- PostgreSQL: `medinova_admin`
- Backup at: `H:\MEDINOVA PRODUCTS\Website\backups\medinova_admin_2026-07-27_030700.sql` (21MB)
- 359 pages, products with dual category mapping (dosageFormId, therapyWiseId)
