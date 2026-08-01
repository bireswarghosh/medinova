import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

async function exchangeFBCode(code: string, settings: Record<string, string>) {
  const redirectUri = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/auth/facebook/callback`
  const res = await fetch(`https://graph.facebook.com/v19.0/oauth/access_token?client_id=${settings.facebook_app_id}&redirect_uri=${encodeURIComponent(redirectUri)}&client_secret=${settings.facebook_app_secret}&code=${code}`)
  return res.json()
}

async function fetchFBPages(accessToken: string) {
  const res = await fetch(`https://graph.facebook.com/v19.0/me/accounts?access_token=${accessToken}&fields=name,id,username,fan_count,followers_count,category,link,picture,verification_status`)
  return res.json()
}

async function fetchFBPageDetails(pageId: string, pageToken: string) {
  const res = await fetch(`https://graph.facebook.com/v19.0/${pageId}?access_token=${pageToken}&fields=name,id,username,fan_count,followers_count,about,bio,category,link,picture,verification_status,website`)
  return res.json()
}

async function fetchFBPagePosts(pageId: string, pageToken: string) {
  const res = await fetch(`https://graph.facebook.com/v19.0/${pageId}/posts?access_token=${pageToken}&fields=message,created_time,likes.summary(true),comments.summary(true),shares&limit=10`)
  return res.json()
}

async function fetchFBPageInsights(pageId: string, pageToken: string) {
  const res = await fetch(`https://graph.facebook.com/v19.0/${pageId}/insights?access_token=${pageToken}&metric=page_engagement_rate,page_impressions,page_fan_adds&period=day&date_preset=last_30d`)
  return res.json()
}

async function fetchInstagramAccount(fbPageId: string, pageToken: string) {
  const res = await fetch(`https://graph.facebook.com/v19.0/${fbPageId}?access_token=${pageToken}&fields=instagram_business_account`)
  return res.json()
}

async function fetchIGDetails(igId: string, accessToken: string) {
  const res = await fetch(`https://graph.facebook.com/v19.0/${igId}?access_token=${accessToken}&fields=id,username,name,biography,followers_count,follows_count,media_count,profile_picture_url,website`)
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

    if (!settings.facebook_app_id || !settings.facebook_app_secret) {
      return NextResponse.redirect(new URL('/admin/seo?error=Facebook+app+credentials+not+configured', request.url))
    }

    const tokenData = await exchangeFBCode(code, settings)
    if (tokenData.error) {
      return NextResponse.redirect(new URL(`/admin/seo?error=${encodeURIComponent(tokenData.error.message || tokenData.error)}`, request.url))
    }

    const userAccessToken = tokenData.access_token
    const pagesData = await fetchFBPages(userAccessToken)
    const pages = pagesData.data || []

    if (pages.length === 0) {
      return NextResponse.redirect(new URL('/admin/seo?error=No+Facebook+pages+found.+Make+sure+you+are+a+page+admin.', request.url))
    }

    const page = pages[0]
    const pageToken = page.access_token
    const pageId = page.id

    const pageDetails = await fetchFBPageDetails(pageId, pageToken)

    const postsData = await fetchFBPagePosts(pageId, pageToken)
    const posts = (postsData.data || []).map((p: any) => ({
      text: (p.message || '').substring(0, 200),
      likes: p.likes?.summary?.total_count || 0,
      comments: p.comments?.summary?.total_count || 0,
      shares: p.shares?.count || 0,
      date: p.created_time || '',
    }))

    let engagement = 0
    try {
      const insights = await fetchFBPageInsights(pageId, pageToken)
      const engMetric = (insights.data || []).find((m: any) => m.name === 'page_engagement_rate')
      if (engMetric && engMetric.values && engMetric.values[0]) {
        engagement = parseFloat(engMetric.values[0].value) * 100
      }
    } catch {}

    let igData = null
    try {
      const igLink = await fetchInstagramAccount(pageId, pageToken)
      if (igLink.instagram_business_account) {
        const igId = igLink.instagram_business_account.id
        igData = await fetchIGDetails(igId, pageToken)
      }
    } catch {}

    const avgLikes = posts.length > 0 ? Math.round(posts.reduce((s: number, p: any) => s + p.likes, 0) / posts.length) : 0
    const avgComments = posts.length > 0 ? Math.round(posts.reduce((s: number, p: any) => s + p.comments, 0) / posts.length) : 0
    const avgShares = posts.length > 0 ? Math.round(posts.reduce((s: number, p: any) => s + p.shares, 0) / posts.length) : 0

    await prisma.socialAccount.upsert({
      where: { platform: 'facebook' },
      update: {
        url: page.link || `https://facebook.com/${page.username || pageId}`,
        pageId,
        pageName: pageDetails.name || page.name,
        username: pageDetails.username || page.username || '',
        bio: pageDetails.about || pageDetails.bio || '',
        profilePic: pageDetails.picture?.data?.url || '',
        website: pageDetails.website || '',
        followers: pageDetails.fan_count || pageDetails.followers_count || 0,
        following: 0,
        engagement: Math.round(engagement * 100) / 100,
        posts: posts.length,
        avgLikes, avgComments, avgShares,
        recentPosts: JSON.stringify(posts.slice(0, 5)),
        isVerified: pageDetails.verification_status === 'verified',
        accessToken: pageToken,
      },
      create: {
        platform: 'facebook',
        url: page.link || `https://facebook.com/${page.username || pageId}`,
        pageId,
        pageName: pageDetails.name || page.name,
        username: pageDetails.username || page.username || '',
        bio: pageDetails.about || pageDetails.bio || '',
        profilePic: pageDetails.picture?.data?.url || '',
        website: pageDetails.website || '',
        followers: pageDetails.fan_count || pageDetails.followers_count || 0,
        following: 0,
        engagement: Math.round(engagement * 100) / 100,
        posts: posts.length,
        avgLikes, avgComments, avgShares,
        recentPosts: JSON.stringify(posts.slice(0, 5)),
        isVerified: pageDetails.verification_status === 'verified',
        accessToken: pageToken,
      },
    })

    if (igData && igData.username) {
      await prisma.socialAccount.upsert({
        where: { platform: 'instagram' },
        update: {
          url: `https://instagram.com/${igData.username}`,
          pageId: igData.id,
          pageName: igData.name || igData.username,
          username: `@${igData.username}`,
          bio: igData.biography || '',
          profilePic: igData.profile_picture_url || '',
          website: igData.website || '',
          followers: igData.followers_count || 0,
          following: igData.follows_count || 0,
          posts: igData.media_count || 0,
          accessToken: pageToken,
        },
        create: {
          platform: 'instagram',
          url: `https://instagram.com/${igData.username}`,
          pageId: igData.id,
          pageName: igData.name || igData.username,
          username: `@${igData.username}`,
          bio: igData.biography || '',
          profilePic: igData.profile_picture_url || '',
          website: igData.website || '',
          followers: igData.followers_count || 0,
          following: igData.follows_count || 0,
          posts: igData.media_count || 0,
          accessToken: pageToken,
        },
      })
    }

    return NextResponse.redirect(new URL('/admin/seo?connected=facebook', request.url))
  } catch (err: any) {
    return NextResponse.redirect(new URL(`/admin/seo?error=${encodeURIComponent(err.message)}`, request.url))
  }
}
