'use client'
import { useEffect, useState, FormEvent, useRef, KeyboardEvent } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { usePermissions } from '../../usePermissions'

interface Page { id: number; title: string; slug: string; content: string; tags: string; metaTitle: string; metaDesc: string; isActive: boolean }

export default function EditPage() {
  const router = useRouter()
  const params = useParams()
  const { can } = usePermissions()
  const [form, setForm] = useState({ title: '', slug: '', content: '', metaTitle: '', metaDesc: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const tagInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch(`/api/pages/${params.id}`).then(async r => {
      if (!r.ok) { setLoading(false); return }
      const p: Page = await r.json()
      setForm({ title: p.title, slug: p.slug, content: p.content, metaTitle: p.metaTitle || '', metaDesc: p.metaDesc || '' })
      try { setTags(JSON.parse(p.tags || '[]')) } catch { setTags([]) }
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [params.id])

  function addTag() {
    const val = tagInput.trim()
    if (val && !tags.includes(val)) setTags(prev => [...prev, val])
    setTagInput('')
  }

  function removeTag(tag: string) { setTags(prev => prev.filter(t => t !== tag)) }

  function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') { e.preventDefault(); addTag() }
    else if (e.key === 'Backspace' && !tagInput && tags.length > 0) setTags(prev => prev.slice(0, -1))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    const tagsJson = JSON.stringify(tags)
    const res = await fetch(`/api/pages/${params.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, tags: tagsJson }),
    })
    if (res.ok) router.push('/admin/pages')
    else { alert('Error saving'); setSaving(false) }
  }

  function inputClass() { return 'w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-all' }

  const focusHandlers = {
    onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' },
    onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' },
  }

  if (loading) return <p style={{ color: 'var(--muted-foreground)' }}>Loading...</p>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Edit Page</h1>
        </div>
        <a href={`{process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'}/{form.slug}`} target="_blank" className="text-sm font-medium transition-colors hover:underline" style={{ color: 'var(--primary)' }}>View page →</a>
      </div>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border shadow-sm p-6 max-w-3xl" style={{ borderColor: 'var(--border)' }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Title *</label>
            <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
              className={inputClass()} style={{ borderColor: 'var(--input)' }} {...focusHandlers} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Slug</label>
            <input value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })}
              className={inputClass()} style={{ borderColor: 'var(--input)' }} {...focusHandlers} />
          </div>
        </div>

        <div className="mb-6 rounded-xl p-5" style={{ backgroundColor: 'var(--secondary)', border: '1px solid var(--border)' }}>
          <label className="block text-sm font-medium mb-3" style={{ color: 'var(--foreground)' }}>SEO Settings</label>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Keyword Tags</label>
              <div className="flex flex-wrap gap-1.5 p-2 rounded-lg border min-h-[38px] cursor-text bg-white"
                style={{ borderColor: 'var(--input)' }}
                onClick={() => tagInputRef.current?.focus()}>
                {tags.map((tag, i) => (
                  <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium"
                    style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 85%)', color: 'var(--primary)' }}>
                    {tag}
                    <button type="button" onClick={(e) => { e.stopPropagation(); removeTag(tag) }}
                      className="ml-0.5 hover:opacity-70">&times;</button>
                  </span>
                ))}
                <input ref={tagInputRef} value={tagInput} onChange={e => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown} onBlur={addTag}
                  placeholder={tags.length === 0 ? 'Type a tag and press Enter...' : ''}
                  className="flex-1 min-w-[120px] outline-none text-sm bg-transparent" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Meta Title</label>
              <input value={form.metaTitle} onChange={e => setForm({ ...form, metaTitle: e.target.value })}
                placeholder="SEO title for search engines"
                className={inputClass()} style={{ borderColor: 'var(--input)' }} {...focusHandlers} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Meta Description</label>
              <textarea rows={2} value={form.metaDesc} onChange={e => setForm({ ...form, metaDesc: e.target.value })}
                placeholder="SEO description for search engines"
                className={inputClass()} style={{ borderColor: 'var(--input)' }} {...focusHandlers} />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          {can('pages:write') && (
            <button type="submit" disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg transition-all duration-150 disabled:opacity-50"
              style={{ backgroundColor: 'var(--primary)' }}
              onMouseEnter={e => { if (!saving) (e.currentTarget as HTMLElement).style.opacity = '0.9' }}
              onMouseLeave={e => { if (!saving) (e.currentTarget as HTMLElement).style.opacity = '1' }}
            >{saving ? 'Saving...' : 'Save Changes'}</button>
          )}
          <button type="button" onClick={() => router.back()}
            className="px-5 py-2.5 text-sm font-medium rounded-lg border transition-all duration-150"
            style={{ borderColor: 'var(--border)', color: 'var(--secondary-foreground)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--secondary)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent' }}
          >Cancel</button>
        </div>
      </form>
    </div>
  )
}
