import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

async function refreshGMBToken(profile: any, settings: Record<string, string>) {
  if (!profile.refreshToken || !settings.google_client_id || !settings.google_client_secret) return null
  try {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        refresh_token: profile.refreshToken,
        client_id: settings.google_client_id,
        client_secret: settings.google_client_secret,
        grant_type: 'refresh_token',
      }),
    })
    const data = await res.json()
    if (data.access_token) return { accessToken: data.access_token, expiresIn: data.expires_in || 3600 }
  } catch {}
  return null
}

async function refreshGMBData(profile: any, accessToken: string) {
  const { accountId, locationId } = profile
  if (!accountId || !locationId) return {}

  try {
    const locRes = await fetch(
      `https://mybusinessbusinessinformation.googleapis.com/v1/accounts/${accountId}/locations/${locationId}?readMask=name,title,address,phoneNumbers,websiteUri,categories,profile,metadata`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    )
    const loc = await locRes.json()
    const businessName = loc.title || profile.businessName
    const address = loc.address?.addressLines?.join(', ') || profile.address
    const phone = loc.phoneNumbers?.primaryPhone || profile.phone
    const website = loc.websiteUri || profile.website
    const photosCount = loc.profile?.photoCount || profile.photosCount

    const reviewsRes = await fetch(
      `https://mybusinessbusinessinformation.googleapis.com/v1/accounts/${accountId}/locations/${locationId}/reviews`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    )
    const reviewsData = await reviewsRes.json()
    const reviewList = reviewsData.reviews || []
    const reviews = reviewList.map((r: any) => ({
      author: r.reviewer?.displayName || 'Anonymous',
      stars: r.starRating === 'FIVE' ? 5 : r.starRating === 'FOUR' ? 4 : r.starRating === 'THREE' ? 3 : r.starRating === 'TWO' ? 2 : r.starRating === 'ONE' ? 1 : (r.rating || 0),
      text: r.comment || '',
      date: r.updateTime || '',
    }))

    return {
      businessName, address, phone, website, photosCount,
      rating: reviewsData.averageRating || (reviews.length > 0 ? Math.round(reviews.reduce((s: number, r: any) => s + r.stars, 0) / reviews.length * 10) / 10 : profile.rating),
      reviewCount: reviewsData.totalReviewCount || reviews.length,
      reviews: JSON.stringify(reviews),
    }
  } catch {}
  return {}
}

export async function GET() {
  const profile = await prisma.gMBProfile.findFirst()
  return NextResponse.json(profile || null)
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action } = body

    if (action === 'connect_google') {
      return NextResponse.redirect(new URL('/api/auth/google', request.headers.get('origin') || 'http://localhost:3000'))
    }

    if (action === 'refresh') {
      const profile = await prisma.gMBProfile.findFirst()
      if (!profile || !profile.accessToken) return NextResponse.json({ error: 'No GMB profile connected' }, { status: 400 })

      const settingsArr = await prisma.setting.findMany()
      const settings: Record<string, string> = {}
      for (const s of settingsArr) settings[s.key] = s.value

      let accessToken = profile.accessToken
      if (profile.tokenExpiry && new Date(profile.tokenExpiry) < new Date()) {
        const refreshed = await refreshGMBToken(profile, settings)
        if (refreshed) {
          accessToken = refreshed.accessToken
          await prisma.gMBProfile.update({
            where: { id: profile.id },
            data: { accessToken, tokenExpiry: new Date(Date.now() + refreshed.expiresIn * 1000) },
          })
        }
      }

      const updates = await refreshGMBData(profile, accessToken)
      if (Object.keys(updates).length > 0) {
        const updated = await prisma.gMBProfile.update({
          where: { id: profile.id },
          data: { ...updates, accessToken },
        })
        return NextResponse.json(updated)
      }
      return NextResponse.json(profile)
    }

    return NextResponse.json({ error: 'Use Connect Google button to link GMB' }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    const existing = await prisma.gMBProfile.findFirst()
    if (existing) await prisma.gMBProfile.delete({ where: { id: existing.id } })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
