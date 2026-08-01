import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

async function refreshFacebookToken(account: any, settings: Record<string, string>) {
  if (!settings.facebook_app_id || !settings.facebook_app_secret) return null
  try {
    const res = await fetch(`https://graph.facebook.com/v19.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${settings.facebook_app_id}&client_secret=${settings.facebook_app_secret}&fb_exchange_token=${account.accessToken}`)
    const data = await res.json()
    if (data.access_token) return data.access_token
  } catch {}
  return null
}

async function refreshFacebookData(pageId: string, pageToken: string) {
  const pageRes = await fetch(`https://graph.facebook.com/v19.0/${pageId}?access_token=${pageToken}&fields=name,id,username,fan_count,followers_count,about,bio,category,link,picture,verification_status,website`)
  const pageDetails = await pageRes.json()

  const postsRes = await fetch(`https://graph.facebook.com/v19.0/${pageId}/posts?access_token=${pageToken}&fields=message,created_time,likes.summary(true),comments.summary(true),shares&limit=10`)
  const postsData = await postsRes.json()
  const posts = (postsData.data || []).map((p: any) => ({
    text: (p.message || '').substring(0, 200),
    likes: p.likes?.summary?.total_count || 0,
    comments: p.comments?.summary?.total_count || 0,
    shares: p.shares?.count || 0,
    date: p.created_time || '',
  }))

  const avgLikes = posts.length > 0 ? Math.round(posts.reduce((s: number, p: any) => s + p.likes, 0) / posts.length) : 0
  const avgComments = posts.length > 0 ? Math.round(posts.reduce((s: number, p: any) => s + p.comments, 0) / posts.length) : 0

  return {
    pageName: pageDetails.name || '',
    username: pageDetails.username || '',
    bio: pageDetails.about || pageDetails.bio || '',
    profilePic: pageDetails.picture?.data?.url || '',
    website: pageDetails.website || '',
    followers: pageDetails.fan_count || pageDetails.followers_count || 0,
    posts: posts.length,
    avgLikes, avgComments,
    recentPosts: JSON.stringify(posts.slice(0, 5)),
    isVerified: pageDetails.verification_status === 'verified',
  }
}

async function refreshInstagramData(igId: string, accessToken: string) {
  const res = await fetch(`https://graph.facebook.com/v19.0/${igId}?access_token=${accessToken}&fields=id,username,name,biography,followers_count,follows_count,media_count,profile_picture_url,website`)
  const data = await res.json()
  return {
    pageName: data.name || data.username || '',
    username: `@${data.username || ''}`,
    bio: data.biography || '',
    profilePic: data.profile_picture_url || '',
    followers: data.followers_count || 0,
    following: data.follows_count || 0,
    posts: data.media_count || 0,
  }
}

export async function GET() {
  const accounts = await prisma.socialAccount.findMany({ orderBy: { platform: 'asc' } })
  return NextResponse.json(accounts)
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { platform, action } = body

    if (action === 'connect_google') {
      return NextResponse.redirect(new URL('/api/auth/google', request.headers.get('origin') || 'http://localhost:3000'))
    }
    if (action === 'connect_facebook') {
      return NextResponse.redirect(new URL('/api/auth/facebook', request.headers.get('origin') || 'http://localhost:3000'))
    }

    if (action === 'refresh') {
      const account = await prisma.socialAccount.findUnique({ where: { platform } })
      if (!account || !account.accessToken) return NextResponse.json({ error: 'No connected account' }, { status: 400 })

      const settingsArr = await prisma.setting.findMany()
      const settings: Record<string, string> = {}
      for (const s of settingsArr) settings[s.key] = s.value

      if (platform === 'facebook' && account.pageId) {
        const newToken = await refreshFacebookToken(account, settings) || account.accessToken
        const data = await refreshFacebookData(account.pageId, newToken)
        const updated = await prisma.socialAccount.update({
          where: { platform },
          data: { ...data, accessToken: newToken },
        })
        return NextResponse.json(updated)
      }

      if (platform === 'instagram' && account.accessToken) {
        try {
          const igLinkRes = await fetch(`https://graph.facebook.com/v19.0/me?fields=instagram_business_account&access_token=${account.accessToken}`)
          const igLink = await igLinkRes.json()
          if (igLink.instagram_business_account) {
            const data = await refreshInstagramData(igLink.instagram_business_account.id, account.accessToken)
            const updated = await prisma.socialAccount.update({
              where: { platform },
              data,
            })
            return NextResponse.json(updated)
          }
        } catch {}
      }

      return NextResponse.json(account)
    }

    return NextResponse.json({ error: 'Use OAuth buttons to connect accounts' }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const platform = searchParams.get('platform')
    if (!platform) return NextResponse.json({ error: 'platform required' }, { status: 400 })
    await prisma.socialAccount.delete({ where: { platform } })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
