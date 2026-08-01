import { writeFile } from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/prisma'

const PUBLIC_DIR = path.resolve(process.cwd(), '..', 'webfront')

function plainTextExcerpt(html: string, maxLen = 200): string {
  const text = html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
  return text.length > maxLen ? text.substring(0, maxLen).replace(/\s+\S*$/, '') + '...' : text
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  const day = d.getDate()
  const suffix = day === 1 || day === 21 || day === 31 ? 'st' : day === 2 || day === 22 ? 'nd' : day === 3 || day === 23 ? 'rd' : 'th'
  const month = d.toLocaleString('en-US', { month: 'long' })
  return `${day}${suffix} ${month} ${d.getFullYear()}`
}

export function applyBlogTemplate(html: string, blog: any): string {
  html = html.replace(/https?:\/\/localhost:8000\//g, '/')

  const title = blog.title || ''
  const slug = blog.slug || ''
  const image = blog.image || ''
  const excerpt = blog.excerpt || plainTextExcerpt(blog.content || '')
  const content = blog.content || ''
  const author = blog.author || 'Admin'
  const category = blog.category || 'general'
  const date = blog.createdAt ? formatDate(blog.createdAt) : ''
  const metaTitle = blog.metaTitle || title
  const metaDesc = blog.metaDesc || excerpt

  html = html.replace(/__BLOG_TITLE__/g, title)
  html = html.replace(/__BLOG_SLUG__/g, slug)
  html = html.replace(/__BLOG_IMAGE__/g, image)
  html = html.replace(/__BLOG_EXCERPT__/g, excerpt.replace(/"/g, '&quot;'))
  html = html.replace(/__BLOG_CONTENT__/g, content)
  html = html.replace(/__BLOG_AUTHOR__/g, author)
  html = html.replace(/__BLOG_CATEGORY__/g, category)
  html = html.replace(/__BLOG_DATE__/g, date)
  html = html.replace(/__BLOG_URL__/g, `/${slug}`)
  html = html.replace(/__BLOG_KEYWORDS__/g, `${title}, ${category}`)
  html = html.replace(/__CANONICAL_URL__/g, `/${slug}`)
  html = html.replace(/__META_TITLE__/g, metaTitle)
  html = html.replace(/__META_DESC__/g, metaDesc.replace(/"/g, '&quot;'))

  const encodedUrl = encodeURIComponent(`/${slug}`)
  html = html.replace(/__SHARE_URL__/g, encodedUrl)

  // Fallback replacements for common blog HTML patterns
  if (image) {
    html = html.replace(/(<img\s+[^>]*?class="img-fluid"[^>]*?src=")[^"]*?("[^>]*?>)/, `$1${image}$2`)
  }
  if (title) {
    html = html.replace(/<title>\s*[^<]*<\/title>/, `<title> ${title}</title>`)
    // Replace the hardcoded <h1> in the page header section
    html = html.replace(/<h1>[^<]*<\/h1>/, `<h1>${title}</h1>`)
  }
  if (date) {
    html = html.replace(/(\d{1,2}(?:st|nd|rd|th)\s+\w+\s+\d{4})\s*<span>\s*\|\s*By\s+[^<]*<\/span>/, `${date} <span> | By ${author}</span>`)
  }

  // Replace the blog content area between content markers with actual blog content
  if (content) {
    html = html.replace(
      /(<!--\s*content start\s*-->)[\s\S]*?(<!--\s*content end\s*-->)/,
      `$1\n<div class="blog-content">${content}</div>\n$2`
    )
  }

  return html
}

export async function generateBlogHtml(blogId: number): Promise<string> {
  const blog = await prisma.blogPost.findUnique({ where: { id: blogId } })
  if (!blog) throw new Error('Blog not found')
  if (!blog.slug) throw new Error('Blog has no slug')

  const filePath = path.join(PUBLIC_DIR, blog.slug)
  const activeTemplate = await prisma.blogTemplate.findFirst({ where: { isActive: true } })
  if (!activeTemplate?.htmlContent) throw new Error('No active blog template found')
  let html = activeTemplate.htmlContent

  html = applyBlogTemplate(html, blog)

  html = html.replace(/href="\/blog\//g, 'href="/')
  html = html.replace(/src="\/blog\//g, 'src="/')

  await writeFile(filePath, html, 'utf-8')

  const title = blog.title || blog.slug
  await prisma.page.upsert({
    where: { slug: blog.slug },
    update: { content: html, title, type: 'blog' },
    create: { slug: blog.slug, title, content: html, type: 'blog' },
  })

  return blog.slug
}
