'use client'
import { useState, useRef, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { usePermissions } from '../../usePermissions'

export default function NewTemplate() {
  const router = useRouter()
  const { can } = usePermissions()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [htmlContent, setHtmlContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  if (!can('settings:write')) {
    return (
      <div className="text-center py-16" style={{ color: 'var(--muted-foreground)' }}>
        <p className="text-lg font-medium" style={{ color: 'var(--foreground)' }}>Access Denied</p>
        <p className="text-sm mt-1">You do not have permission to create templates.</p>
      </div>
    )
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const text = await file.text()
    setHtmlContent(text)
    if (!name) setName(file.name.replace(/\.html?$/i, ''))
    setUploading(false)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    const r = await fetch('/api/homepage-templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), description: description.trim(), htmlContent }),
    })
    if (r.ok) {
      const t = await r.json()
      router.push(`/admin/homepage/${t.id}/edit`)
    } else {
      const err = await r.json()
      alert(err.error || 'Failed to create')
      setSaving(false)
    }
  }

  async function importCurrentHomepage() {
    setUploading(true)
    try {
      const r = await fetch(process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com')
      if (r.ok) {
        const html = await r.text()
        // Extract only the content between markers
        const startMarker = '<!-- HOMEPAGE_CONTENT_START -->'
        const endMarker = '<!-- HOMEPAGE_CONTENT_END -->'
        const startIdx = html.indexOf(startMarker)
        const endIdx = html.indexOf(endMarker)
        if (startIdx !== -1 && endIdx !== -1) {
          const content = html.substring(startIdx + startMarker.length, endIdx).trim()
          setHtmlContent(content)
        } else {
          // No markers - import full page
          setHtmlContent(html)
        }
        if (!name) setName('Current Homepage')
      }
    } catch {
      alert('Could not fetch current homepage')
    }
    setUploading(false)
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>New Homepage Template</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>Create a new homepage template. Only the main content area is replaced — header, footer, floating buttons, and neon sidebars are always preserved.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-xl border p-5 space-y-4" style={{ borderColor: 'var(--border)', backgroundColor: 'white' }}>
          <h2 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-foreground)' }}>Details</h2>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--foreground)' }}>Template Name *</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} required
              placeholder="e.g. Homepage v2 - Festival Theme"
              className="w-full px-3 py-2 text-sm rounded-lg border outline-none transition-colors focus:ring-2"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--background)' }} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--foreground)' }}>Description</label>
            <input type="text" value={description} onChange={e => setDescription(e.target.value)}
              placeholder="Brief description of this template"
              className="w-full px-3 py-2 text-sm rounded-lg border outline-none transition-colors focus:ring-2"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--background)' }} />
          </div>
        </div>

        <div className="rounded-xl border p-5 space-y-4" style={{ borderColor: 'var(--border)', backgroundColor: 'white' }}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--muted-foreground)' }}>HTML Content</h2>
            <div className="flex items-center gap-2">
              <button type="button" onClick={importCurrentHomepage} disabled={uploading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all hover:bg-gray-50"
                style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                {uploading ? 'Importing...' : 'Import Current Homepage'}
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all hover:bg-gray-50"
                style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                Upload HTML
              </button>
              <input ref={fileRef} type="file" accept=".html,.htm" className="hidden" onChange={handleFileUpload} />
            </div>
          </div>

          <textarea value={htmlContent} onChange={e => setHtmlContent(e.target.value)}
            placeholder="Paste the main content HTML here (hero sections, product cards, etc.)...&#10;Header, footer, and floating buttons are added automatically."
            className="w-full h-64 px-3 py-2 text-xs font-mono rounded-lg border outline-none transition-colors focus:ring-2 resize-y"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--background)', tabSize: 2 }} />
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
            {htmlContent ? `${(htmlContent.length / 1024).toFixed(1)} KB` : 'Empty'} &middot; You can edit this visually with the live editor after saving.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" disabled={saving || !name.trim()}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white rounded-lg transition-all hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: 'var(--primary)' }}>
            {saving ? 'Creating...' : 'Create & Open Editor'}
          </button>
          <button type="button" onClick={() => router.push('/admin/homepage')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all hover:bg-gray-50"
            style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
