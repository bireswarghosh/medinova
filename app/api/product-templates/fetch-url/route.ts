import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { url } = await request.json()
    if (!url) return NextResponse.json({ error: 'URL required' }, { status: 400 })

    const res = await fetch(url)
    if (!res.ok) return NextResponse.json({ error: 'Failed to fetch: ' + res.status }, { status: 502 })

    const html = await res.text()
    return NextResponse.json({ html })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
