import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function POST(request: Request) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await request.json()
  const key = await prisma.aIApiKey.findUnique({ where: { id } })
  if (!key) return NextResponse.json({ error: 'Key not found' }, { status: 404 })

  try {
    let valid = false
    let message = ''

    if (key.provider === 'Google Gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${key.model || 'gemini-2.0-flash'}:generateContent?key=${key.apiKey}`
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: 'Say hello in one word.' }] }] }),
      })
      const data = await res.json()
      if (res.ok && data.candidates) {
        valid = true
        message = 'API key is valid'
      } else {
        message = data.error?.message || 'Invalid API key'
      }
    } else {
      const baseUrl = key.provider === 'OpenAI' ? 'https://api.openai.com/v1' :
        key.provider === 'Anthropic' ? 'https://api.anthropic.com/v1' :
        key.provider === 'Groq' ? 'https://api.groq.com/openai/v1' :
        key.provider === 'Together' ? 'https://api.together.xyz/v1' :
        key.provider === 'Mistral' ? 'https://api.mistral.ai/v1' :
        'https://api.openai.com/v1'

      if (key.provider === 'Anthropic') {
        const res = await fetch(`${baseUrl}/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': key.apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: key.model || 'claude-3-5-sonnet-20241022',
            max_tokens: 10,
            messages: [{ role: 'user', content: 'Say hello in one word.' }],
          }),
        })
        if (res.ok) {
          valid = true
          message = 'API key is valid'
        } else {
          const data = await res.json()
          message = data.error?.message || 'Invalid API key'
        }
      } else {
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${key.apiKey}`,
          },
          body: JSON.stringify({
            model: key.model || 'gpt-4o-mini',
            max_tokens: 10,
            messages: [{ role: 'user', content: 'Say hello in one word.' }],
          }),
        })
        if (res.ok) {
          valid = true
          message = 'API key is valid'
        } else {
          const data = await res.json()
          message = data.error?.message || 'Invalid API key'
        }
      }
    }

    await prisma.aIApiKey.update({
      where: { id },
      data: { lastUsed: new Date(), lastError: valid ? '' : message },
    })

    return NextResponse.json({ valid, message })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Verification failed'
    await prisma.aIApiKey.update({
      where: { id },
      data: { lastError: msg },
    })
    return NextResponse.json({ valid: false, message: msg })
  }
}
