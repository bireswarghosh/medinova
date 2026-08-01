import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

function stripEditorArtifacts(html: string): string {
  html = html.replace(/<script[^>]*>window\.__EDITOR_CONFIG[\s\S]*?<\/script>/gi, '')
  html = html.replace(/<script[^>]*>[\s\S]*?__editor_toolbar[\s\S]*?<\/script>/gi, '')
  html = html.replace(/<script[^>]*>[\s\S]*?__editable[\s\S]*?<\/script>/gi, '')
  html = html.replace(/<style[^>]*id="__editor_styles"[\s\S]*?<\/style>/gi, '')
  html = html.replace(/https?:\/\/localhost:8000\//g, '/')
  return html
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const slug = url.searchParams.get('slug')
    if (!slug) return NextResponse.json({ error: 'slug required' }, { status: 400 })

    const clean = slug.replace(/^\/+/, '').replace(/\.html?$/i, '')

    const page = await prisma.page.findUnique({
      where: { slug: clean },
      select: { content: true, slug: true },
    })

    if (!page) return NextResponse.json({ error: 'File not found' }, { status: 404 })
    return NextResponse.json({ content: page.content, slug: page.slug })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    let { slug, content } = await request.json()
    if (!slug || content === undefined) return NextResponse.json({ error: 'slug and content required' }, { status: 400 })

    const clean = slug.replace(/^\/+/, '').replace(/\.html?$/i, '')
    content = stripEditorArtifacts(content)

    const existing = await prisma.page.findUnique({ where: { slug: clean } })

    if (existing) {
      await prisma.page.update({
        where: { slug: clean },
        data: { content },
      })
    } else {
      await prisma.page.create({
        data: { slug: clean, title: clean, content },
      })
    }

    return NextResponse.json({ success: true, slug: clean })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
