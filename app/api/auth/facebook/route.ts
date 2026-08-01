import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const settingsArr = await prisma.setting.findMany()
  const settings: Record<string, string> = {}
  for (const s of settingsArr) settings[s.key] = s.value

  const appId = settings.facebook_app_id
  if (!appId) return NextResponse.json({ error: 'Facebook App ID not configured. Go to Settings.' }, { status: 400 })

  const redirectUri = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/auth/facebook/callback`
  const scopes = 'pages_show_list,pages_read_engagement,pages_read_user_content,instagram_basic,instagram_manage_insights'

  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    scope: scopes,
    response_type: 'code',
  })

  return NextResponse.redirect(`https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`)
}
