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

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'blog:read')
  if (denied) return denied

  const { id } = await params
  const post = await prisma.blogPost.findUnique({ where: { id: Number(id) } })
  if (!post) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(post)
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const denied = await requirePermission(session.userId, 'blog:write')
    if (denied) return denied

    const { id } = await params
    const json = await request.json()
    const data: any = {
      title: json.title, excerpt: json.excerpt || '',
      content: json.content || '', image: json.image || '',
      author: json.author || 'Admin', tags: json.tags || '[]',
      category: json.category || 'general',
      isPublished: json.isPublished ?? false,
      metaTitle: json.metaTitle || '', metaDesc: json.metaDesc || '',
      sortOrder: Number(json.sortOrder) || 0,
    }
    if (json.slug) data.slug = json.slug
    const post = await prisma.blogPost.update({ where: { id: Number(id) }, data })

    await logAudit(session.userId, 'blog.update', 'blog', String(id), 'Updated blog post', getClientIp(request))
    await generatePublicBlogData()

    const activeBlogTemplate = await prisma.blogTemplate.findFirst({ where: { isActive: true } })
    if (activeBlogTemplate) {
      try { await generateBlogHtml(Number(id)) } catch {}
    } else {
      updateStaticBlogFile(
        data.slug || post.slug,
        data.image || post.image || '',
        data.title || post.title || '',
        data.metaTitle || post.metaTitle || '',
        data.metaDesc || post.metaDesc || ''
      )
    }

    return NextResponse.json(post)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'blog:delete')
  if (denied) return denied

  const { id } = await params
  await prisma.blogPost.delete({ where: { id: Number(id) } })

  await logAudit(session.userId, 'blog.delete', 'blog', String(id), 'Deleted blog post', getClientIp(request))
  await generatePublicBlogData()

  return NextResponse.json({ success: true })
}
