import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface ChatMessage {
  role: string
  content: string
}

export async function POST(request: Request) {
  const { message, history = [] } = await request.json()

  const config = await prisma.aIChatConfig.findFirst()
  if (!config || !config.isActive) {
    return NextResponse.json({ error: 'AI Chat is not active' }, { status: 503 })
  }

  const ragDocs = await prisma.aIRagDocument.findMany({ where: { isActive: true } })
  let context = ''
  if (ragDocs.length > 0) {
    context = '\n\n--- KNOWLEDGE BASE ---\n' + ragDocs.map(d => `[${d.title}] (${d.category})\n${d.content}`).join('\n\n')
  }

  const keys = await prisma.aIApiKey.findMany({ where: { isActive: true }, orderBy: { createdAt: 'asc' } })
  if (keys.length === 0) {
    return NextResponse.json({ error: 'No active API keys configured' }, { status: 503 })
  }

  const messages: ChatMessage[] = [
    { role: 'system', content: config.systemPrompt + context },
    ...history.slice(-10),
    { role: 'user', content: message },
  ]

  let lastError = 'No API providers available'

  for (const key of keys) {
    try {
      if (key.provider === 'Google Gemini') {
        const contents = messages.filter(m => m.role !== 'system').map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }))
        const systemMsg = messages.find(m => m.role === 'system')
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${key.model || 'gemini-2.0-flash'}:generateContent?key=${key.apiKey}`
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents,
            systemInstruction: systemMsg ? { parts: [{ text: systemMsg.content }] } : undefined,
            generationConfig: {
              maxOutputTokens: config.maxTokens,
              temperature: config.temperature,
            },
          }),
        })
        const data = await res.json()
        if (res.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
          await prisma.aIApiKey.update({ where: { id: key.id }, data: { lastUsed: new Date() } })
          return NextResponse.json({ reply: data.candidates[0].content.parts[0].text })
        }
        lastError = data.error?.message || 'Gemini request failed'
        await prisma.aIApiKey.update({ where: { id: key.id }, data: { lastError } })
        continue
      }

      if (key.provider === 'Anthropic') {
        const systemMsg = messages.find(m => m.role === 'system')
        const apiMessages = messages.filter(m => m.role !== 'system')
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': key.apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: key.model || 'claude-3-5-sonnet-20241022',
            max_tokens: config.maxTokens,
            temperature: config.temperature,
            system: systemMsg?.content || '',
            messages: apiMessages,
          }),
        })
        const data = await res.json()
        if (res.ok && data.content?.[0]?.text) {
          await prisma.aIApiKey.update({ where: { id: key.id }, data: { lastUsed: new Date() } })
          return NextResponse.json({ reply: data.content[0].text })
        }
        lastError = data.error?.message || 'Anthropic request failed'
        await prisma.aIApiKey.update({ where: { id: key.id }, data: { lastError } })
        continue
      }

      const baseUrl = key.provider === 'OpenAI' ? 'https://api.openai.com/v1' :
        key.provider === 'Groq' ? 'https://api.groq.com/openai/v1' :
        key.provider === 'Together' ? 'https://api.together.xyz/v1' :
        key.provider === 'Mistral' ? 'https://api.mistral.ai/v1' : 'https://api.openai.com/v1'

      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key.apiKey}`,
        },
        body: JSON.stringify({
          model: key.model || 'gpt-4o-mini',
          max_tokens: config.maxTokens,
          temperature: config.temperature,
          messages,
        }),
      })
      const data = await res.json()
      if (res.ok && data.choices?.[0]?.message?.content) {
        await prisma.aIApiKey.update({ where: { id: key.id }, data: { lastUsed: new Date() } })
        return NextResponse.json({ reply: data.choices[0].message.content })
      }
      lastError = data.error?.message || `${key.provider} request failed`
      await prisma.aIApiKey.update({ where: { id: key.id }, data: { lastError } })
    } catch (e: unknown) {
      lastError = e instanceof Error ? e.message : `${key.provider} connection failed`
      await prisma.aIApiKey.update({ where: { id: key.id }, data: { lastError } })
    }
  }

  return NextResponse.json({ error: lastError }, { status: 502 })
}
