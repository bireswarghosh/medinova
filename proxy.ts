import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const publicPaths = ['/login', '/api/login', '/api/auth', '/api/editor-auth', '/api/vi/track', '/api/products/search', '/api/products/public', '/api/visual-aids', '/api/site-settings', '/api/enquiries', '/api/public', '/api/ai-chat', '/api/categories/public']

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get('token')?.value

  if (pathname.startsWith('/admin') || (pathname.startsWith('/api') && !publicPaths.some(p => pathname.startsWith(p)))) {
    if (!token) {
      if (pathname.startsWith('/api')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/api/:path*'],
}
