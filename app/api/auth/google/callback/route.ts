import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

async function exchangeCode(code: string, settings: Record<string, string>) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: settings.google_client_id || '',
      client_secret: settings.google_client_secret || '',
      redirect_uri: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/auth/google/callback`,
      grant_type: 'authorization_code',
    }),
  })
  return res.json()
}

async function fetchGoogleUserInfo(accessToken: string) {
  const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  return res.json()
}

async function fetchGBusinessAccounts(accessToken: string) {
  const res = await fetch('https://mybusinessbusinessinformation.googleapis.com/v1/accounts', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) return { accounts: [] }
  return res.json()
}

async function fetchGBusinessLocations(accessToken: string, accountId: string) {
  const res = await fetch(`https://mybusinessbusinessinformation.googleapis.com/v1/accounts/${accountId}/locations?readMask=name,title,address,phoneNumbers,websiteUri,regularHours,categories,profile,labels,metadata`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) return { locations: [] }
  return res.json()
}

async function fetchGMBReviews(accessToken: string, accountId: string, locationId: string) {
  const res = await fetch(`https://mybusinessbusinessinformation.googleapis.com/v1/accounts/${accountId}/locations/${locationId}/reviews`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) return { reviews: [] }
  return res.json()
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')
    const error = searchParams.get('error')

    if (error) {
      return NextResponse.redirect(new URL(`/admin/seo?error=${encodeURIComponent(error)}`, request.url))
    }
    if (!code) {
      return NextResponse.redirect(new URL('/admin/seo?error=No+authorization+code', request.url))
    }

    const settingsArr = await prisma.setting.findMany()
    const settings: Record<string, string> = {}
    for (const s of settingsArr) settings[s.key] = s.value

    const tokenData = await exchangeCode(code, settings)
    if (tokenData.error) {
      return NextResponse.redirect(new URL(`/admin/seo?error=${encodeURIComponent(tokenData.error_description || tokenData.error)}`, request.url))
    }

    const accessToken = tokenData.access_token
    const refreshToken = tokenData.refresh_token || ''
    const expiresIn = tokenData.expires_in || 3600
    const tokenExpiry = new Date(Date.now() + expiresIn * 1000)

    const userInfo = await fetchGoogleUserInfo(accessToken)

    const accountsData = await fetchGBusinessAccounts(accessToken)
    const accounts = accountsData.accounts || accountsData.data || []

    let accountName = userInfo.name || 'Google Business'
    let accountId = ''
    let locationId = ''
    let businessName = ''
    let address = ''
    let phone = ''
    let website = ''
    let rating = 0
    let reviewCount = 0
    let verified = false
    let photosCount = 0
    let reviews: any[] = []

    if (accounts.length > 0) {
      const account = accounts[0]
      accountId = account.name || account.accountId || ''

      const locationsData = await fetchGBusinessLocations(accessToken, accountId)
      const locations = locationsData.locations || []

      if (locations.length > 0) {
        const loc = locations[0]
        locationId = loc.name?.split('/').pop() || loc.locationId || ''
        businessName = loc.title || loc.businessName || accountName
        address = loc.address?.addressLines?.join(', ') || ''
        phone = loc.phoneNumbers?.primaryPhone || ''
        website = loc.websiteUri || ''
        verified = loc.metadata?.canClaim || false
        photosCount = loc.profile?.photoCount || 0
        accountName = businessName

        if (accountId && locationId) {
          const reviewsData = await fetchGMBReviews(accessToken, accountId, locationId)
          const reviewList = reviewsData.reviews || reviewsData.results || []
          reviews = reviewList.map((r: any) => ({
            author: r.reviewer?.displayName || 'Anonymous',
            stars: r.starRating === 'FIVE' ? 5 : r.starRating === 'FOUR' ? 4 : r.starRating === 'THREE' ? 3 : r.starRating === 'TWO' ? 2 : r.starRating === 'ONE' ? 1 : (r.rating || 0),
            text: r.comment || '',
            date: r.updateTime || '',
          }))
          reviewCount = reviewsData.totalReviewCount || reviews.length
          rating = reviewsData.averageRating || reviews.reduce((s: number, r: any) => s + r.stars, 0) / (reviews.length || 1)
        }
      }
    }

    const existing = await prisma.gMBProfile.findFirst()
    if (existing) {
      await prisma.gMBProfile.update({
        where: { id: existing.id },
        data: {
          url: `https://business.google.com`,
          accountId, locationId,
          businessName: businessName || accountName,
          address, phone, website,
          category: 'Google Business Profile',
          rating: Math.round(rating * 10) / 10,
          reviewCount, photosCount,
          verified,
          reviews: JSON.stringify(reviews),
          accessToken, refreshToken, tokenExpiry,
        },
      })
    } else {
      await prisma.gMBProfile.create({
        data: {
          url: `https://business.google.com`,
          accountId, locationId,
          businessName: businessName || accountName,
          address, phone, website,
          category: 'Google Business Profile',
          rating: Math.round(rating * 10) / 10,
          reviewCount, photosCount,
          verified,
          reviews: JSON.stringify(reviews),
          accessToken, refreshToken, tokenExpiry,
        },
      })
    }

    return NextResponse.redirect(new URL('/admin/seo?connected=gmb', request.url))
  } catch (err: any) {
    return NextResponse.redirect(new URL(`/admin/seo?error=${encodeURIComponent(err.message)}`, request.url))
  }
}
