import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'
import fs from 'fs'
import path from 'path'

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

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'blog:delete')
  if (denied) return denied

  try {
    const { ids } = await request.json()
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'ids array required' }, { status: 400 })
    }

    const posts = await prisma.blogPost.findMany({ where: { id: { in: ids } } })
    await prisma.blogPost.deleteMany({ where: { id: { in: ids } } })

    for (const post of posts) {
      await logAudit(session.userId, 'blog.delete', 'blog', String(post.id), `Deleted: ${post.title}`, getClientIp(request))
    }

    await generatePublicBlogData()

    return NextResponse.json({ success: true, deleted: posts.length })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
