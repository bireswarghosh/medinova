'use client'
import { useState, useCallback } from 'react'

interface Section {
  id: number
  name: string
  slug: string
  content: string
  settings: string
  boxOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

interface Props {
  section: Section
  onBack: () => void
  onSaved: () => void
}

export default function SectionEditor({ section, onBack, onSaved }: Props) {
  const [html, setHtml] = useState(section.content)
  const [name, setName] = useState(section.name)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)

  const handleSave = useCallback(async () => {
    setSaving(true)
    try {
      const r = await fetch(`/api/homepage-sections/${section.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, content: html }),
      })
      if (!r.ok) throw new Error('Failed to save')
      setDirty(false)
      onSaved()
    } catch (err: any) {
      alert(err.message)
    }
    setSaving(false)
  }, [section.id, name, html, onSaved])

  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border transition-all hover:bg-gray-50"
            style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
            Back
          </button>
          <div>
            <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Edit: {section.name}</h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
              slug: <code>{section.slug}</code> &middot; order: {section.boxOrder} &middot; {dirty ? 'Unsaved changes' : 'Saved'}
            </p>
          </div>
        </div>
        <button onClick={handleSave} disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white rounded-lg transition-all hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: 'var(--primary)' }}>
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      <div className="grid gap-6" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="rounded-xl border p-5 space-y-4" style={{ borderColor: 'var(--border)', backgroundColor: 'white', alignSelf: 'start' }}>
          <h2 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-foreground)' }}>Section Info</h2>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Name</label>
            <input type="text" value={name} onChange={e => { setName(e.target.value); setDirty(true) }}
              className="w-full px-3 py-2 text-sm rounded-lg border outline-none transition-colors focus:ring-2"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--background)' }} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Slug</label>
            <input type="text" value={section.slug} disabled
              className="w-full px-3 py-2 text-sm rounded-lg border outline-none opacity-60 cursor-not-allowed"
              style={{ borderColor: 'var(--border)', backgroundColor: '#f8f9fa' }} />
          </div>
        </div>

        <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)', backgroundColor: 'white' }}>
          <div className="px-5 py-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
            <h2 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-foreground)' }}>HTML Content</h2>
            <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
              {(html.length / 1024).toFixed(1)} KB
            </span>
          </div>
          <textarea
            value={html}
            onChange={e => { setHtml(e.target.value); setDirty(true) }}
            className="w-full resize-y border-none outline-none p-5 font-mono text-sm leading-relaxed"
            style={{ minHeight: '60vh', backgroundColor: '#0a0a12', color: '#e2e8f0', tabSize: 2 }}
            spellCheck={false}
          />
        </div>
      </div>
    </div>
  )
}
