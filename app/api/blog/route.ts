import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'
import { generateBlogHtml } from '@/lib/generate-blog-html'
import fs from 'fs'
import path from 'path'

export const dynamic = 'force-dynamic'

async function generatePublicBlogData() {
  const posts = await prisma.blogPost.findMany({
    where: { isPublished: true },
    orderBy: { sortOrder: 'asc' },
    take: 8,
    select: {
      id: true, title: true, slug: true, excerpt: true,
      content: true, image: true, author: true, category: true, createdAt: true,
    },
  })
  const cleaned = posts.map((p: any) => ({
    ...p,
    excerpt: p.excerpt || p.content.replace(/<[^>]*>/g, '').substring(0, 150).trim(),
    content: undefined,
  }))
  const json = JSON.stringify(cleaned)
  const targets = [
    path.join(process.cwd(), '..', 'webfront', 'blog-data.json'),
    path.join(process.cwd(), 'public', 'blog-data.json'),
  ]
  for (const p of targets) {
    try { fs.writeFileSync(p, json, 'utf8') } catch {}
  }
}

function imageUrl(url: string) {
  if (!url) return ''
  if (url.startsWith('http')) return url
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'
  return base + url
}

function updateStaticBlogFile(slug: string, image: string, title: string, metaTitle: string, metaDesc: string) {
  if (!slug) return
  const webfrontDir = path.join(process.cwd(), '..', 'webfront')
  const filePath = path.join(webfrontDir, slug)
  try {
    if (!fs.existsSync(filePath)) return
    let html = fs.readFileSync(filePath, 'utf8')
    const fullImageUrl = imageUrl(image)
    if (fullImageUrl) {
      html = html.replace(
        /(<img\s+[^>]*?class="img-fluid"[^>]*?src=")[^"]*?("[^>]*?>)/,
        `$1${fullImageUrl}$2`
      )
    }
    if (title) {
      html = html.replace(
        /<title>\s*[^<]*<\/title>/,
        `<title> ${title}</title>`
      )
    }
    if (metaTitle) {
      html = html.replace(
        /(<meta\s+name="description"\s+content=")[^"]*?(")/,
        `$1${metaTitle}$2`
      )
    }
    if (metaDesc) {
      html = html.replace(
        /(<meta\s+name="description"\s+content=")[^"]*?(")/,
        `$1${metaDesc}$2`
      )
    }
    html = html.replace(
      /(<meta\s+property="og:image"\s+content=")[^"]*?(")/,
      `$1${fullImageUrl}$2`
    )
    html = html.replace(
      /(<meta\s+name="twitter:image"\s+content=")[^"]*?(")/,
      `$1${fullImageUrl}$2`
    )
    fs.writeFileSync(filePath, html, 'utf8')
  } catch {}
}

export async function GET(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'blog:read')
  if (denied) return denied

  const posts = await prisma.blogPost.findMany({
    orderBy: { sortOrder: 'asc' },
  })
  await generatePublicBlogData()
  return NextResponse.json(posts)
}

export async function POST(request: Request) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'blog:write')
    if (denied) return denied

    const json = await request.json()
    const slug = json.slug || json.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const post = await prisma.blogPost.create({
      data: {
        title: json.title, slug, excerpt: json.excerpt || '',
        content: json.content || '', image: json.image || '',
        author: json.author || 'Admin', tags: json.tags || '[]',
        category: json.category || 'general',
        isPublished: json.isPublished || false,
        metaTitle: json.metaTitle || '', metaDesc: json.metaDesc || '',
        sortOrder: json.sortOrder || 0,
      },
    })

    await logAudit(session.userId, 'blog.create', 'blog', String(post.id), 'Created blog post', getClientIp(request))
    await generatePublicBlogData()

    const activeBlogTemplate = await prisma.blogTemplate.findFirst({ where: { isActive: true } })
    if (activeBlogTemplate) {
      try { await generateBlogHtml(post.id) } catch {}
    } else {
      updateStaticBlogFile(slug, json.image || '', json.title || '', json.metaTitle || '', json.metaDesc || '')
    }

    return NextResponse.json(post, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
