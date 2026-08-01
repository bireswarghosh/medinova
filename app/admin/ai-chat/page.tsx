'use client'
import { useEffect, useState, useRef } from 'react'

interface ChatConfig {
  id: number; welcomeMessage: string; systemPrompt: string
  maxTokens: number; temperature: number; isActive: boolean
  quickQuestions: string[]
}
interface RagDoc {
  id: number; title: string; content: string; category: string
  tags: string; isActive: boolean; createdAt: string
}
interface ApiKey {
  id: number; provider: string; apiKey: string; model: string
  isActive: boolean; lastUsed: string | null; lastError: string
}
interface ChatMsg { role: 'user' | 'assistant'; content: string }

const PROVIDERS = ['OpenAI', 'Google Gemini', 'Anthropic', 'Groq', 'Together', 'Mistral']
const DEFAULT_MODELS: Record<string, string> = {
  'OpenAI': 'gpt-4o-mini', 'Google Gemini': 'gemini-2.0-flash',
  'Anthropic': 'claude-3-5-sonnet-20241022', 'Groq': 'llama-3.1-70b-versatile',
  'Together': 'meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo', 'Mistral': 'mistral-large-latest',
}
const CATEGORIES = ['general', 'products', 'services', 'company', 'faq', 'pricing']

export default function AIChatPage() {
  const [tab, setTab] = useState<'settings' | 'rag' | 'keys' | 'quick' | 'test'>('settings')
  const [config, setConfig] = useState<ChatConfig | null>(null)
  const [ragDocs, setRagDocs] = useState<RagDoc[]>([])
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    Promise.all([
      fetch('/api/ai-chat/config').then(r => r.json()),
      fetch('/api/ai-chat/rag').then(r => r.json()),
      fetch('/api/ai-chat/api-keys').then(r => r.json()),
    ]).then(([c, r, k]) => { setConfig(c); setRagDocs(r); setApiKeys(k) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: 'var(--primary)' }} /></div>

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--foreground)', fontFamily: 'Outfit' }}>AI Chat Manager</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>Configure your RAG-based AI chatbot with multiple API providers</p>
      </div>

      <div className="flex gap-1 p-1 rounded-xl mb-6" style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
        {([['settings', 'Settings'], ['rag', 'RAG Sources'], ['keys', 'API Keys'], ['quick', 'Quick Questions'], ['test', 'Test Chat']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all"
            style={tab === k ? { backgroundColor: 'var(--primary)', color: '#fff' } : { color: 'var(--muted-foreground)' }}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'settings' && config && <SettingsTab config={config} setConfig={setConfig} setSaving={setSaving} setMsg={setMsg} saving={saving} msg={msg} />}
      {tab === 'rag' && <RagTab docs={ragDocs} setRagDocs={setRagDocs} />}
      {tab === 'keys' && <KeysTab keys={apiKeys} setApiKeys={setApiKeys} />}
      {tab === 'quick' && config && <QuickQuestionsTab config={config} setConfig={setConfig} />}
      {tab === 'test' && <TestTab />}
    </div>
  )
}

function SettingsTab({ config, setConfig, setSaving, setMsg, saving, msg }: { config: ChatConfig; setConfig: (c: ChatConfig) => void; setSaving: (b: boolean) => void; setMsg: (s: string) => void; saving: boolean; msg: string }) {
  const [form, setForm] = useState(config)

  async function handleSave() {
    setSaving(true); setMsg('')
    const res = await fetch('/api/ai-chat/config', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    if (res.ok) { const d = await res.json(); setConfig(d); setForm(d); setMsg('Saved successfully!') }
    else setMsg('Error saving')
    setSaving(false)
  }

  const inputStyle = { borderColor: 'var(--border)', backgroundColor: 'white', color: 'var(--foreground)' }
  return (
    <div style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }} className="p-6">
      <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--foreground)', fontFamily: 'Outfit' }}>Chat Configuration</h2>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Welcome Message</label>
          <textarea value={form.welcomeMessage} onChange={e => setForm({ ...form, welcomeMessage: e.target.value })} rows={2}
            className="w-full px-3 py-2.5 rounded-lg border text-sm outline-none" style={inputStyle} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>System Prompt</label>
          <textarea value={form.systemPrompt} onChange={e => setForm({ ...form, systemPrompt: e.target.value })} rows={6}
            className="w-full px-3 py-2.5 rounded-lg border text-sm outline-none" style={inputStyle} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Max Tokens: {form.maxTokens}</label>
            <input type="range" min={100} max={4096} step={64} value={form.maxTokens}
              onChange={e => setForm({ ...form, maxTokens: Number(e.target.value) })}
              className="w-full" style={{ accentColor: 'var(--primary)' }} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Temperature: {form.temperature}</label>
            <input type="range" min={0} max={2} step={0.1} value={form.temperature}
              onChange={e => setForm({ ...form, temperature: Number(e.target.value) })}
              className="w-full" style={{ accentColor: 'var(--primary)' }} />
          </div>
          <div className="flex items-end">
            <button onClick={() => setForm({ ...form, isActive: !form.isActive })}
              className="px-4 py-2.5 rounded-lg text-sm font-medium border transition-all"
              style={form.isActive ? { backgroundColor: 'color-mix(in srgb, var(--primary), transparent 85%)', color: 'var(--primary)', borderColor: 'var(--primary)' } : { backgroundColor: '#f1f5f9', color: 'var(--muted-foreground)', borderColor: 'var(--border)' }}>
              {form.isActive ? 'Active' : 'Inactive'}
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleSave} disabled={saving}
            className="text-sm font-medium text-white rounded-lg px-5 py-2.5 transition-opacity"
            style={{ backgroundColor: 'var(--primary)', opacity: saving ? 0.6 : 1 }}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
          {msg && <span className="text-sm" style={{ color: msg.includes('Error') ? 'var(--destructive)' : 'var(--primary)' }}>{msg}</span>}
        </div>
      </div>
    </div>
  )
}

function RagTab({ docs, setRagDocs }: { docs: RagDoc[]; setRagDocs: (d: RagDoc[]) => void }) {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)
  const [filter, setFilter] = useState('')
  const [form, setForm] = useState({ title: '', content: '', category: 'general', tags: '' })
  const [saving, setSaving] = useState(false)

  const filtered = filter ? docs.filter(d => d.category === filter) : docs

  function startNew() { setForm({ title: '', content: '', category: 'general', tags: '' }); setEditing(null); setShowForm(true) }
  function startEdit(doc: RagDoc) { setForm({ title: doc.title, content: doc.content, category: doc.category, tags: '' }); setEditing(doc.id); setShowForm(true) }

  async function handleSave() {
    setSaving(true)
    const url = editing ? `/api/ai-chat/rag/${editing}` : '/api/ai-chat/rag'
    const method = editing ? 'PUT' : 'POST'
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    if (res.ok) {
      const doc = await res.json()
      setRagDocs(editing ? docs.map(d => d.id === editing ? doc : d) : [doc, ...docs])
      setShowForm(false); setEditing(null)
    }
    setSaving(false)
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this document?')) return
    const res = await fetch(`/api/ai-chat/rag/${id}`, { method: 'DELETE' })
    if (res.ok) setRagDocs(docs.filter(d => d.id !== id))
  }

  async function handleToggle(id: number, isActive: boolean) {
    const res = await fetch(`/api/ai-chat/rag/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive: !isActive }) })
    if (res.ok) { const d = await res.json(); setRagDocs(docs.map(doc => doc.id === id ? d : doc)) }
  }

  const inputStyle = { borderColor: 'var(--border)', backgroundColor: 'white', color: 'var(--foreground)' }

  return (
    <div style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }} className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-lg font-semibold" style={{ color: 'var(--foreground)', fontFamily: 'Outfit' }}>RAG Knowledge Base ({docs.length})</h2>
        <div className="flex gap-2">
          <select value={filter} onChange={e => setFilter(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" style={inputStyle}>
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <button onClick={startNew} className="text-sm font-medium text-white rounded-lg px-4 py-2" style={{ backgroundColor: 'var(--primary)' }}>+ Add Document</button>
        </div>
      </div>

      {showForm && (
        <div className="mb-6 p-4 rounded-lg border-2" style={{ borderColor: 'var(--primary)', backgroundColor: '#f8faf8' }}>
          <h3 className="text-sm font-semibold mb-3">{editing ? 'Edit Document' : 'New Document'}</h3>
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm outline-none" style={inputStyle} />
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm" style={inputStyle}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <textarea placeholder="Content (paste product info, company details, FAQs, etc.)" value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} rows={8}
              className="w-full px-3 py-2.5 rounded-lg border text-sm outline-none" style={inputStyle} />
            <div className="flex gap-2">
              <button onClick={handleSave} disabled={saving} className="text-sm font-medium text-white rounded-lg px-4 py-2" style={{ backgroundColor: 'var(--primary)', opacity: saving ? 0.6 : 1 }}>
                {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
              </button>
              <button onClick={() => { setShowForm(false); setEditing(null) }} className="text-sm font-medium rounded-lg px-4 py-2 border" style={{ color: 'var(--muted-foreground)', borderColor: 'var(--border)' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              <th className="text-left py-3 px-3 font-medium" style={{ color: 'var(--muted-foreground)' }}>Title</th>
              <th className="text-left py-3 px-3 font-medium" style={{ color: 'var(--muted-foreground)' }}>Category</th>
              <th className="text-left py-3 px-3 font-medium" style={{ color: 'var(--muted-foreground)' }}>Status</th>
              <th className="text-right py-3 px-3 font-medium" style={{ color: 'var(--muted-foreground)' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(doc => (
              <tr key={doc.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td className="py-3 px-3 font-medium" style={{ color: 'var(--foreground)' }}>{doc.title}</td>
                <td className="py-3 px-3"><span className="px-2 py-0.5 rounded text-xs font-medium" style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 90%)', color: 'var(--primary)' }}>{doc.category}</span></td>
                <td className="py-3 px-3">
                  <button onClick={() => handleToggle(doc.id, doc.isActive)} className="px-2 py-0.5 rounded text-xs font-medium"
                    style={doc.isActive ? { backgroundColor: 'color-mix(in srgb, var(--primary), transparent 85%)', color: 'var(--primary)' } : { backgroundColor: '#f1f5f9', color: 'var(--muted-foreground)' }}>
                    {doc.isActive ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="py-3 px-3 text-right">
                  <button onClick={() => startEdit(doc)} className="text-xs font-medium mr-2" style={{ color: 'var(--primary)' }}>Edit</button>
                  <button onClick={() => handleDelete(doc.id)} className="text-xs font-medium" style={{ color: 'var(--destructive)' }}>Delete</button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={4} className="py-8 text-center" style={{ color: 'var(--muted-foreground)' }}>No documents yet. Add your first RAG source.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function KeysTab({ keys, setApiKeys }: { keys: ApiKey[]; setApiKeys: (k: ApiKey[]) => void }) {
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ provider: 'OpenAI', apiKey: '', model: '' })
  const [verifying, setVerifying] = useState<number | null>(null)
  const [verifyResult, setVerifyResult] = useState<{ id: number; ok: boolean; msg: string } | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleAdd() {
    setSaving(true)
    const res = await fetch('/api/ai-chat/api-keys', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    if (res.ok) { const k = await res.json(); setApiKeys([k, ...keys]); setShowForm(false); setForm({ provider: 'OpenAI', apiKey: '', model: '' }) }
    setSaving(false)
  }

  async function handleVerify(id: number) {
    setVerifying(id); setVerifyResult(null)
    const res = await fetch('/api/ai-chat/api-keys/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
    const data = await res.json()
    setVerifyResult({ id, ok: data.valid, msg: data.message })
    if (data.valid) setApiKeys(keys.map(k => k.id === id ? { ...k, lastUsed: new Date().toISOString(), lastError: '' } : k))
    setVerifying(null)
  }

  async function handleToggle(id: number, isActive: boolean) {
    const res = await fetch(`/api/ai-chat/api-keys/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive: !isActive }) })
    if (res.ok) setApiKeys(keys.map(k => k.id === id ? { ...k, isActive: !isActive } : k))
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this API key?')) return
    const res = await fetch(`/api/ai-chat/api-keys/${id}`, { method: 'DELETE' })
    if (res.ok) setApiKeys(keys.filter(k => k.id !== id))
  }

  const inputStyle = { borderColor: 'var(--border)', backgroundColor: 'white', color: 'var(--foreground)' }

  return (
    <div style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }} className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold" style={{ color: 'var(--foreground)', fontFamily: 'Outfit' }}>API Keys ({keys.length})</h2>
        <button onClick={() => setShowForm(!showForm)} className="text-sm font-medium text-white rounded-lg px-4 py-2" style={{ backgroundColor: 'var(--primary)' }}>+ Add Key</button>
      </div>

      {showForm && (
        <div className="mb-6 p-4 rounded-lg border-2" style={{ borderColor: 'var(--primary)', backgroundColor: '#f8faf8' }}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={form.provider} onChange={e => { const p = e.target.value; setForm({ ...form, provider: p, model: DEFAULT_MODELS[p] || '' }) }}
              className="px-3 py-2.5 rounded-lg border text-sm" style={inputStyle}>
              {PROVIDERS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <input type="password" placeholder="API Key" value={form.apiKey} onChange={e => setForm({ ...form, apiKey: e.target.value })}
              className="px-3 py-2.5 rounded-lg border text-sm outline-none" style={inputStyle} />
            <input placeholder="Model (auto-filled)" value={form.model} onChange={e => setForm({ ...form, model: e.target.value })}
              className="px-3 py-2.5 rounded-lg border text-sm outline-none" style={inputStyle} />
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleAdd} disabled={saving || !form.apiKey} className="text-sm font-medium text-white rounded-lg px-4 py-2" style={{ backgroundColor: 'var(--primary)', opacity: saving || !form.apiKey ? 0.6 : 1 }}>
              {saving ? 'Adding...' : 'Add Key'}
            </button>
            <button onClick={() => setShowForm(false)} className="text-sm font-medium rounded-lg px-4 py-2 border" style={{ color: 'var(--muted-foreground)', borderColor: 'var(--border)' }}>Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {keys.map(k => (
          <div key={k.id} className="flex flex-wrap items-center gap-3 p-4 rounded-lg border" style={{ borderColor: 'var(--border)' }}>
            <span className="px-2.5 py-1 rounded text-xs font-semibold" style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 90%)', color: 'var(--primary)' }}>{k.provider}</span>
            <span className="text-sm font-mono" style={{ color: 'var(--foreground)' }}>{k.apiKey}</span>
            <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{k.model}</span>
            {k.lastError && <span className="text-xs" style={{ color: 'var(--destructive)' }}>{k.lastError}</span>}
            {verifyResult?.id === k.id && (
              <span className="text-xs font-medium" style={{ color: verifyResult.ok ? 'var(--primary)' : 'var(--destructive)' }}>{verifyResult.msg}</span>
            )}
            <div className="flex-1" />
            <button onClick={() => handleVerify(k.id)} disabled={verifying === k.id} className="text-xs font-medium px-3 py-1.5 rounded border transition-all"
              style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}>
              {verifying === k.id ? 'Verifying...' : 'Verify'}
            </button>
            <button onClick={() => handleToggle(k.id, k.isActive)} className="px-2 py-1 rounded text-xs font-medium"
              style={k.isActive ? { backgroundColor: 'color-mix(in srgb, var(--primary), transparent 85%)', color: 'var(--primary)' } : { backgroundColor: '#f1f5f9', color: 'var(--muted-foreground)' }}>
              {k.isActive ? 'Active' : 'Off'}
            </button>
            <button onClick={() => handleDelete(k.id)} className="text-xs font-medium px-2 py-1 rounded" style={{ color: 'var(--destructive)' }}>Delete</button>
          </div>
        ))}
        {keys.length === 0 && <p className="text-center py-8 text-sm" style={{ color: 'var(--muted-foreground)' }}>No API keys configured. Add at least one to enable the chatbot.</p>}
      </div>
    </div>
  )
}

function QuickQuestionsTab({ config, setConfig }: { config: ChatConfig; setConfig: (c: ChatConfig) => void }) {
  const [questions, setQuestions] = useState<string[]>(config.quickQuestions || [])
  const [newQ, setNewQ] = useState('')
  const [editing, setEditing] = useState<number | null>(null)
  const [editVal, setEditVal] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  async function handleSave() {
    setSaving(true); setMsg('')
    const res = await fetch('/api/ai-chat/config', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quickQuestions: questions }),
    })
    if (res.ok) { const d = await res.json(); setConfig(d); setMsg('Saved!') }
    else setMsg('Error saving')
    setSaving(false)
  }

  function addQuestion() {
    const q = newQ.trim()
    if (!q || questions.includes(q)) return
    setQuestions([...questions, q]); setNewQ('')
  }

  function removeQuestion(i: number) {
    setQuestions(questions.filter((_, idx) => idx !== i))
  }

  function moveUp(i: number) {
    if (i === 0) return
    const arr = [...questions]; [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; setQuestions(arr)
  }

  function moveDown(i: number) {
    if (i >= questions.length - 1) return
    const arr = [...questions]; [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]]; setQuestions(arr)
  }

  function startEdit(i: number) { setEditing(i); setEditVal(questions[i]) }

  function saveEdit() {
    if (editing === null) return
    const v = editVal.trim()
    if (!v) return
    const arr = [...questions]; arr[editing] = v; setQuestions(arr); setEditing(null); setEditVal('')
  }

  const inputStyle = { borderColor: 'var(--border)', backgroundColor: 'white', color: 'var(--foreground)' }
  const hasChanges = JSON.stringify(questions) !== JSON.stringify(config.quickQuestions || [])

  return (
    <div style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }} className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold" style={{ color: 'var(--foreground)', fontFamily: 'Outfit' }}>Quick Questions ({questions.length})</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>These appear as clickable buttons in the chat widget. Users click to instantly send a message.</p>
        </div>
        <button onClick={handleSave} disabled={saving || !hasChanges}
          className="text-sm font-medium text-white rounded-lg px-5 py-2.5 transition-opacity"
          style={{ backgroundColor: 'var(--primary)', opacity: saving || !hasChanges ? 0.5 : 1 }}>
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      {msg && <p className="text-sm mb-4" style={{ color: msg.includes('Error') ? 'var(--destructive)' : 'var(--primary)' }}>{msg}</p>}

      <div className="flex gap-2 mb-4">
        <input
          placeholder="Type a new quick question..."
          value={newQ}
          onChange={e => setNewQ(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addQuestion()}
          className="flex-1 px-3 py-2.5 rounded-lg border text-sm outline-none"
          style={inputStyle}
        />
        <button onClick={addQuestion} disabled={!newQ.trim()}
          className="text-sm font-medium text-white rounded-lg px-4 py-2"
          style={{ backgroundColor: 'var(--primary)', opacity: !newQ.trim() ? 0.5 : 1 }}>
          + Add
        </button>
      </div>

      <div className="space-y-2">
        {questions.map((q, i) => (
          <div key={i} className="flex items-center gap-2 p-3 rounded-lg border" style={{ borderColor: 'var(--border)' }}>
            <span className="text-xs font-mono w-6 text-center" style={{ color: 'var(--muted-foreground)' }}>{i + 1}</span>
            {editing === i ? (
              <input autoFocus value={editVal} onChange={e => setEditVal(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && saveEdit()}
                className="flex-1 px-3 py-2 rounded-lg border text-sm outline-none"
                style={{ ...inputStyle, borderColor: 'var(--primary)' }} />
            ) : (
              <span className="flex-1 text-sm" style={{ color: 'var(--foreground)' }}>{q}</span>
            )}
            <div className="flex items-center gap-1">
              <button onClick={() => moveUp(i)} disabled={i === 0} title="Move up"
                className="w-7 h-7 rounded flex items-center justify-center text-xs transition-colors"
                style={{ color: i === 0 ? '#ccc' : 'var(--muted-foreground)' }}>↑</button>
              <button onClick={() => moveDown(i)} disabled={i >= questions.length - 1} title="Move down"
                className="w-7 h-7 rounded flex items-center justify-center text-xs transition-colors"
                style={{ color: i >= questions.length - 1 ? '#ccc' : 'var(--muted-foreground)' }}>↓</button>
              {editing === i ? (
                <button onClick={saveEdit} className="text-xs font-medium px-2 py-1 rounded" style={{ color: 'var(--primary)' }}>Save</button>
              ) : (
                <button onClick={() => startEdit(i)} className="text-xs font-medium px-2 py-1 rounded" style={{ color: 'var(--primary)' }}>Edit</button>
              )}
              <button onClick={() => removeQuestion(i)} className="text-xs font-medium px-2 py-1 rounded" style={{ color: 'var(--destructive)' }}>Delete</button>
            </div>
          </div>
        ))}
        {questions.length === 0 && (
          <div className="py-10 text-center" style={{ color: 'var(--muted-foreground)' }}>
            <p className="text-sm">No quick questions yet. Add one above.</p>
          </div>
        )}
      </div>
    </div>
  )
}

function TestTab() {
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/ai-chat/config').then(r => r.json()).then(c => {
      if (c?.welcomeMessage) setMessages([{ role: 'assistant', content: c.welcomeMessage }])
    })
  }, [])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  async function send() {
    if (!input.trim() || sending) return
    const userMsg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setSending(true)

    try {
      const res = await fetch('/api/ai-chat/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          history: messages.slice(-10).map(m => ({ role: m.role, content: m.content })),
        }),
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply || data.error || 'No response' }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Connection error' }])
    }
    setSending(false)
  }

  return (
    <div style={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', height: '600px' }} className="flex flex-col">
      <div className="p-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <h2 className="text-lg font-semibold" style={{ color: 'var(--foreground)', fontFamily: 'Outfit' }}>Test Chat</h2>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className="max-w-[75%] px-4 py-3 rounded-2xl text-sm"
              style={m.role === 'user'
                ? { backgroundColor: 'var(--primary)', color: '#fff', borderBottomRightRadius: '4px' }
                : { backgroundColor: '#f1f5f9', color: 'var(--foreground)', borderBottomLeftRadius: '4px' }}>
              {m.content}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="px-4 py-3 rounded-2xl text-sm" style={{ backgroundColor: '#f1f5f9', color: 'var(--muted-foreground)' }}>
              <span className="animate-pulse">Thinking...</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <div className="p-4 border-t" style={{ borderColor: 'var(--border)' }}>
        <div className="flex gap-2">
          <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
            placeholder="Type a message..." className="flex-1 px-4 py-2.5 rounded-lg border text-sm outline-none"
            style={{ borderColor: 'var(--border)', backgroundColor: 'white', color: 'var(--foreground)' }} />
          <button onClick={send} disabled={sending || !input.trim()}
            className="text-sm font-medium text-white rounded-lg px-5 py-2.5"
            style={{ backgroundColor: 'var(--primary)', opacity: sending || !input.trim() ? 0.6 : 1 }}>
            Send
          </button>
        </div>
      </div>
    </div>
  )
}
