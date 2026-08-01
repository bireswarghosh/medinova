import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateBlogHtml } from '@/lib/generate-blog-html'

export const dynamic = 'force-dynamic'

export async function POST() {
  const posts = await prisma.blogPost.findMany({
    where: { isPublished: true },
    select: { id: true, slug: true, title: true },
  })

  const results: any[] = []
  for (const post of posts) {
    try {
      await generateBlogHtml(post.id)
      results.push({ slug: post.slug, status: 'ok' })
    } catch (e: any) {
      results.push({ slug: post.slug, status: 'error', error: e.message })
    }
  }
  return NextResponse.json({ generated: results.length, results })
}
