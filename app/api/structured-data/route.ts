import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')
  const slug = searchParams.get('slug')
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'

  if (type === 'organization') {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'PharmaceuticalCompany',
      name: 'Ethics Medinova',
      url: baseUrl,
      logo: `${baseUrl}/logo.png`,
      description: 'Leading pharmaceutical company specializing in high-quality healthcare products and medicines.',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Ethics Medinova',
        addressLocality: 'Ahmedabad',
        addressRegion: 'Gujarat',
        postalCode: '380001',
        addressCountry: 'IN',
      },
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+91-9999999999',
        contactType: 'customer service',
        availableLanguage: ['English', 'Hindi'],
      },
      sameAs: [
        'https://www.facebook.com/ethicsmedinova',
        'https://www.instagram.com/ethicsmedinova',
        'https://www.linkedin.com/company/ethicsmedinova',
      ],
    }
    return NextResponse.json(jsonLd, { headers: { 'Content-Type': 'application/ld+json' } })
  }

  if (type === 'product' && slug) {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: { category: true },
    })
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      url: `${baseUrl}/products/${product.slug}`,
      description: product.description || product.name,
      image: product.image || `${baseUrl}/placeholder.png`,
      brand: {
        '@type': 'Brand',
        name: 'Ethics Medinova',
      },
      category: product.category?.name || '',
      manufacturer: {
        '@type': 'Organization',
        name: 'Ethics Medinova',
      },
    }
    return NextResponse.json(jsonLd, { headers: { 'Content-Type': 'application/ld+json' } })
  }

  if (type === 'breadcrumb') {
    const path = searchParams.get('path') || '/'
    const segments = path.split('/').filter(Boolean)
    const itemListElement = segments.map((seg, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: seg.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      item: `${baseUrl}/${segments.slice(0, i + 1).join('/')}`,
    }))

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: baseUrl,
        },
        ...itemListElement,
      ],
    }
    return NextResponse.json(jsonLd, { headers: { 'Content-Type': 'application/ld+json' } })
  }

  return NextResponse.json({ error: 'Invalid type parameter. Use: organization, product, or breadcrumb' }, { status: 400 })
}
