'use client'

import { useEffect, useState, useCallback } from 'react'

interface BlogTemplate {
  id: number
  name: string
  description: string
  isActive: boolean
  htmlContent?: string
  createdAt: string
  updatedAt: string
}

export default function BlogTemplatesPage() {
  const [templates, setTemplates] = useState<BlogTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showUpload, setShowUpload] = useState(false)
  const [uploadName, setUploadName] = useState('')
  const [uploadDesc, setUploadDesc] = useState('')
  const [uploadHtml, setUploadHtml] = useState('')
  const [activating, setActivating] = useState<number | null>(null)
  const [editId, setEditId] = useState<number | null>(null)

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await fetch('/api/blog-templates')
      if (!res.ok) throw new Error('Failed to load')
      setTemplates(await res.json())
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchTemplates() }, [fetchTemplates])

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadName.trim()) return
    try {
      const res = await fetch('/api/blog-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: uploadName, description: uploadDesc, htmlContent: uploadHtml }),
      })
      if (!res.ok) throw new Error('Upload failed')
      setShowUpload(false)
      setUploadName('')
      setUploadDesc('')
      setUploadHtml('')
      await fetchTemplates()
    } catch (e: any) {
      setError(e.message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadName.trim() || editId === null) return
    try {
      const res = await fetch(`/api/blog-templates/${editId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: uploadName, description: uploadDesc, htmlContent: uploadHtml }),
      })
      if (!res.ok) throw new Error('Update failed')
      setEditId(null)
      setShowUpload(false)
      setUploadName('')
      setUploadDesc('')
      setUploadHtml('')
      await fetchTemplates()
    } catch (e: any) {
      setError(e.message)
    }
  }

  const handleActivate = async (id: number) => {
    setActivating(id)
    try {
      const res = await fetch(`/api/blog-templates/${id}/activate`, { method: 'POST' })
      if (!res.ok) throw new Error('Activation failed')
      await fetchTemplates()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setActivating(null)
    }
  }

  const handleDelete = async (t: BlogTemplate) => {
    if (t.isActive) { alert('Cannot delete active template'); return }
    if (!confirm(`Delete "${t.name}"?`)) return
    try {
      const res = await fetch(`/api/blog-templates/${t.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Delete failed')
      }
      await fetchTemplates()
    } catch (e: any) {
      setError(e.message)
    }
  }

  const startEdit = async (t: BlogTemplate) => {
    try {
      const res = await fetch(`/api/blog-templates/${t.id}`)
      if (!res.ok) throw new Error('Failed to load template')
      const full = await res.json()
      setEditId(full.id)
      setUploadName(full.name)
      setUploadDesc(full.description || '')
      setUploadHtml(full.htmlContent || '')
      setShowUpload(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e: any) {
      setError(e.message)
    }
  }

  const handleFetchExisting = async () => {
    const url = prompt('Enter blog page URL (e.g. https://ethicsmedinova.com/7-things-every-pharma-business-must-check-before-manufacturing):')
    if (!url) return
    try {
      const res = await fetch('/api/blog-templates/fetch-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Failed to fetch')
      }
      const { html } = await res.json()
      setUploadHtml(html)
      alert('HTML loaded! Fill in the name and save.')
    } catch (e: any) {
      alert('Error: ' + e.message)
    }
  }

  if (loading) return <div className="p-8 text-center" style={{ color: 'var(--muted-foreground)' }}>Loading...</div>

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Blog Templates</h1>
        <button onClick={() => { setShowUpload(!showUpload); if (!showUpload) { setEditId(null); setUploadName(''); setUploadDesc(''); setUploadHtml('') } }}
          className="px-4 py-2 text-sm font-medium rounded-lg transition-all"
          style={{ backgroundColor: 'var(--primary)', color: 'white' }}>
          {showUpload ? 'Cancel' : 'Add Template'}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg text-sm" style={{ backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>
          {error}
          <button onClick={() => setError('')} className="float-right font-bold">&times;</button>
        </div>
      )}

      {showUpload && (
        <form onSubmit={editId !== null ? handleEdit : handleUpload} className="mb-6 p-4 rounded-xl border" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card)' }}>
          <h2 className="text-lg font-semibold mb-3" style={{ color: 'var(--foreground)' }}>
            {editId !== null ? 'Edit Template' : 'New Template'}
          </h2>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--foreground)' }}>Template Name *</label>
            <input value={uploadName} onChange={e => setUploadName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-sm" style={{ borderColor: 'var(--input)' }} required />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--foreground)' }}>Description</label>
            <input value={uploadDesc} onChange={e => setUploadDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-sm" style={{ borderColor: 'var(--input)' }} />
          </div>
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium" style={{ color: 'var(--foreground)' }}>HTML Content *</label>
              <button type="button" onClick={handleFetchExisting}
                className="text-xs px-2 py-1 rounded" style={{ backgroundColor: '#f0f0f0' }}>
                Load from existing page
              </button>
            </div>
            <textarea value={uploadHtml} onChange={e => setUploadHtml(e.target.value)} rows={15}
              className="w-full px-3 py-2 rounded-lg border text-xs font-mono" style={{ borderColor: 'var(--input)' }} required />
            <p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>
              Available markers: __BLOG_TITLE__, __BLOG_IMAGE__, __BLOG_CONTENT__, __BLOG_AUTHOR__, __BLOG_DATE__, __BLOG_EXCERPT__, __BLOG_CATEGORY__, __BLOG_URL__, __CANONICAL_URL__, __META_TITLE__, __META_DESC__, __SHARE_URL__
            </p>
          </div>
          <div className="flex gap-2">
            <button type="submit"
              className="px-4 py-2 text-sm font-medium rounded-lg text-white" style={{ backgroundColor: 'var(--primary)' }}>
              {editId !== null ? 'Update Template' : 'Save Template'}
            </button>
            <button type="button" onClick={() => { setShowUpload(false); setEditId(null); setUploadName(''); setUploadDesc(''); setUploadHtml('') }}
              className="px-4 py-2 text-sm font-medium rounded-lg" style={{ backgroundColor: '#f0f0f0', color: 'var(--foreground)' }}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {templates.length === 0 ? (
        <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>
          <p className="text-lg mb-2">No templates yet</p>
          <p className="text-sm">Create a template to control the design of all blog pages.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map(t => (
            <div key={t.id}
              className="p-4 rounded-xl border flex items-center justify-between transition-all"
              style={{ borderColor: t.isActive ? 'var(--primary)' : 'var(--border)', backgroundColor: 'var(--card)' }}>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold" style={{ color: 'var(--foreground)' }}>{t.name}</h3>
                  {t.isActive && (
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: '#dcfce7', color: '#16a34a' }}>Active</span>
                  )}
                </div>
                {t.description && <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>{t.description}</p>}
                <p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>
                  Created {new Date(t.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => window.open(`/api/blog-templates/${t.id}/preview`, '_blank')}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg transition-all"
                  style={{ backgroundColor: '#f5f3ff', color: '#7c3aed', border: '1px solid #ddd6fe' }}>
                  Preview
                </button>
                <button onClick={() => startEdit(t)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg transition-all"
                  style={{ backgroundColor: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe' }}>
                  Edit
                </button>
                {!t.isActive && (
                  <button onClick={() => handleActivate(t.id)} disabled={activating === t.id}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg transition-all"
                    style={{ backgroundColor: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0' }}>
                    {activating === t.id ? '...' : 'Set Active'}
                  </button>
                )}
                <button onClick={() => handleDelete(t)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg transition-all"
                  style={{ backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
