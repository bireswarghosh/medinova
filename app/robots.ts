import type { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export default async function robots(): Promise<MetadataRoute.Robots> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'

  try {
    const setting = await prisma.siteSetting.findUnique({ where: { key: 'robots.txt' } })
    if (setting?.value) {
      return {
        rules: { userAgent: '*', allow: '/', disallow: '/admin/' },
        sitemap: `${baseUrl}/sitemap.xml`,
      }
    }
  } catch {}

  return {
    rules: { userAgent: '*', allow: '/', disallow: '/admin/' },
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
