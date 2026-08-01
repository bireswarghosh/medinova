<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Session History (2026-07-23)

### Project setup
- Renamed directory from `www.ethicsmedinova.com` to `webfront`
- Both frontend (port 8000, Python proxy) and admin panel (port 3001, Next.js) run on port 8000
- Python `serve_site.py` proxies `/admin`, `/api/`, `/_next/`, `/login` paths to Next.js on port 3001
- Editor page at `/admin/editor/[slug]?type=product|blog|page`
- Python server reads `Content-Length` to proxy POST/PUT body

### Export functionality
- Added `app/api/products/export/route.ts` - exports products to Excel with filters
- Added `/admin/products/export` dialog UI in products page

### Editor toolbar removal
- Removed editor format toolbar from parent page toolbar UI

### Editor save button fix
- Root cause: `markDirty()` in `live-editor.js` never sent `editor:change` postMessage to parent, so parent's `dirty` state remained `false` and the Save button was permanently disabled
- Fix: Added `window.parent.postMessage({ type: 'editor:change', html: currentHtml }, '*')` inside `markDirty()` (line 273)
- API: `/api/files` route handles GET (read file by slug) and PUT (write content); protected by `proxy.ts` which checks `token` cookie
- Proxy: `proxy.ts` (Next.js middleware equivalent) protects `/admin/*` and `/api/*` routes

### Multi-select product delete
- Added `app/api/products/batch-delete/route.ts` - POST endpoint accepting `{ ids: number[] }`, deletes products and their slug files
- Added checkbox selection to both table view (with select-all header) and grid view at `/admin/products`
- Added "Delete (N)" button in toolbar that appears when items are selected (requires `products:delete`)

## Session History (2026-07-27)

### Migration: Two servers -> single Next.js app
- Merged Python proxy (port 8000, `serve_site.py` serving `webfront/`) + Next.js admin (port 3001) into single Next.js app
- All webfront HTML pages now stored in PostgreSQL `Page` model (359 pages imported)
- `[[...slug]]/route.ts` catch-all serves HTML from DB for all public pages
- Static assets served from `public/` with filesystem fallback in catch-all
- Live editor (`app/api/files/route.ts`) reads/writes to DB instead of filesystem
- `generate-product-html.ts` and `generate-blog-html.ts` now upsert into `Page` table

### Route architecture
- `app/[[...slug]]/route.ts` - Catch-all: robots/sitemap handled by metadata routes, static files from public/, HTML from DB
- `app/sitemap.ts` - Dynamic sitemap from DB (products + pages + blog posts)
- `app/robots.ts` - robots.txt with default rules
- `proxy.ts` - Auth middleware matching `/admin/*` and `/api/*`

### Static assets
- All webfront assets moved to `admin-panel/public/` (styleat/, assets/, Products/, images/, fonts/, webfonts/, storage/)
- CSS: 234KB, JS: 376KB, both serving correctly

### Known issues
- Some `/storage/photos/*.webp` images return 404 (only 6 files in public/storage/, rest were on old Python server)
- Vercel deployment config not yet prepared

### Credentials
- Admin: `admin@medinova.com` / `admin123`
- JWT secret: `medinova-admin-secret-key-2026`
- Database: PostgreSQL `medinova_admin`
- DB backup: `H:\MEDINOVA PRODUCTS\Website\backups\medinova_admin_2026-07-27_030700.sql`

See `PENDING.md` for detailed task list and file reference.

## Session History (2026-08-01)

### Vercel Deployment & Build Optimization
- Added `"postinstall": "prisma generate"` and `"build": "prisma generate && next build"` in `package.json` to auto-generate Prisma Client during Vercel build phase.
- Removed unused native C++ module `better-sqlite3` from `package.json` `dependencies` to prevent `node-gyp` Linux build failures on Vercel serverless environment.
- Configured `vercel.json` for Next.js framework deployment (`"framework": "nextjs"`, `"buildCommand": "npm run build"`).
- Executed `npm run build` and verified clean compilation: 78/78 static and dynamic routes compiled with 0 errors.

### Database Dump & Restoration Reference
- Latest DB Backup: `backups/medinova_admin_2026-07-31_192618.sql` (11.2 MB).
- Format: PostgreSQL Custom Dump (`PGDMP` / `pg_dump -Fc`).
- Restoration Command for Cloud PostgreSQL (Neon / Supabase / Vercel Postgres):
  `pg_restore -d "<DATABASE_URL>" --clean --no-owner --no-acl backups/medinova_admin_2026-07-31_192618.sql`

- Vercel CLI Status: Authenticated as `bireswarghosh`. Project linked to `bireswarghoshs-projects/medinova`.
- Git Status: Local repository initialized (`git init`) and all 1928 files committed to Git.
- SSH Status: SSH key `id_bireswarghosh770` authenticated to GitHub (`bireswarghosh770`).
- Remote Push: `git remote add origin git@github.com:bireswarghosh770/medinova.git` prepared. Once repo is created on GitHub, run `git push -u origin master`.


