import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { applyBlogTemplate } from '@/lib/generate-blog-html'

export const dynamic = 'force-dynamic'

const FRONTEND_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'

const ASSET_EXTENSIONS = ['.css', '.js', '.png', '.jpg', '.jpeg', '.svg', '.gif', '.webp', '.woff', '.woff2', '.ttf', '.ico', '.eot']

function isAssetPath(path: string): boolean {
  return ASSET_EXTENSIONS.some(ext => path.includes(ext))
}

function rewriteAssetUrls(html: string): string {
  return html.replace(/(src|href)=("|')(\/[^"']+)("|')/g, (match, attr, quote, path, endQuote) => {
    if (path.startsWith('//') || path.startsWith('http')) return match
    if (isAssetPath(path) || path.startsWith('/assets/') || path.startsWith('/storage/') || path.startsWith('/images/') || path.startsWith('/Products/')) {
      return `${attr}=${quote}${FRONTEND_URL}${path}${endQuote}`
    }
    return match
  })
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const template = await prisma.blogTemplate.findUnique({ where: { id: Number(id) } })
    if (!template) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const url = new URL(request.url)
    const blogId = url.searchParams.get('blogId')

    let blog
    if (blogId) {
      blog = await prisma.blogPost.findUnique({ where: { id: Number(blogId) } })
    }
    if (!blog) {
      blog = await prisma.blogPost.findFirst({ orderBy: { id: 'asc' } })
    }
    if (!blog) return NextResponse.json({ error: 'No blog posts found' }, { status: 404 })

    const html = applyBlogTemplate(template.htmlContent, blog)
    const fixed = rewriteAssetUrls(html)

    return new NextResponse(fixed, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
