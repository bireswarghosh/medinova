'use client'
import { useEffect, useState, FormEvent, useRef, KeyboardEvent } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { usePermissions } from '../../usePermissions'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'

function imageUrl(url: string) {
  if (!url) return ''
  return url.startsWith('http') ? url : SITE_URL + url
}

interface Post { id: number; title: string; slug: string; excerpt: string; content: string; image: string; author: string; tags: string; category: string; isPublished: boolean; metaTitle: string; metaDesc: string }

export default function EditBlogPost() {
  const router = useRouter()
  const params = useParams()
  const { can } = usePermissions()
  const [form, setForm] = useState({
    title: '', slug: '', excerpt: '', content: '', image: '', author: 'Admin',
    category: 'general', isPublished: false, metaTitle: '', metaDesc: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const tagInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch(`/api/blog/${params.id}`).then(async r => {
      if (!r.ok) { setLoading(false); return }
      const p: Post = await r.json()
      setForm({
        title: p.title, slug: p.slug, excerpt: p.excerpt || '',
        content: p.content || '', image: p.image || '',
        author: p.author || 'Admin',
        category: p.category || 'general', isPublished: p.isPublished,
        metaTitle: p.metaTitle || '', metaDesc: p.metaDesc || '',
      })
      try { setTags(JSON.parse(p.tags || '[]')) } catch { setTags([]) }
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [params.id])

  function updateForm(key: string, value: string | boolean) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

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

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('type', 'blog')
    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    if (res.ok) {
      const data = await res.json()
      updateForm('image', data.url)
    }
    setUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    const tagsJson = JSON.stringify(tags)
    const res = await fetch(`/api/blog/${params.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, tags: tagsJson }),
    })
    if (!res.ok) { alert('Error saving post'); setSaving(false); return }
    router.push('/admin/blog')
  }

  function inputClass() { return 'w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-all' }

  const focusHandlers = {
    onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' },
    onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' },
  }

  if (loading) return <p style={{ color: 'var(--muted-foreground)' }}>Loading...</p>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Edit Blog Post</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>Update blog post content and settings</p>
        </div>
        <a href={`/${form.slug}`} target="_blank" className="text-sm font-medium transition-colors hover:underline" style={{ color: 'var(--primary)' }}>View post →</a>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border shadow-sm p-6 max-w-3xl" style={{ borderColor: 'var(--border)' }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Title *</label>
            <input required value={form.title} onChange={e => updateForm('title', e.target.value)} className={inputClass()}
              style={{ borderColor: 'var(--input)' }} {...focusHandlers} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Slug</label>
            <input value={form.slug} onChange={e => updateForm('slug', e.target.value)} className={inputClass()}
              style={{ borderColor: 'var(--input)' }} {...focusHandlers} />
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Excerpt</label>
          <input value={form.excerpt} onChange={e => updateForm('excerpt', e.target.value)} className={inputClass()}
            style={{ borderColor: 'var(--input)' }} {...focusHandlers} />
        </div>

        <div className="mb-4 rounded-xl p-5" style={{ backgroundColor: 'var(--secondary)', border: '1px solid var(--border)' }}>
          <label className="block text-sm font-medium mb-3" style={{ color: 'var(--foreground)' }}>Featured Image</label>
          {form.image ? (
            <div className="relative inline-block rounded-lg overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
              <img src={imageUrl(form.image)} alt="Preview" className="w-40 h-28 object-cover" />
              <div className="absolute top-2 right-2 flex gap-1.5">
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 text-xs font-medium text-white rounded-md transition-colors"
                  style={{ backgroundColor: 'var(--primary)' }}>
                  Replace
                </button>
                <button type="button" onClick={() => updateForm('image', '')}
                  className="px-2.5 py-1 text-xs font-medium text-white rounded-md transition-colors"
                  style={{ backgroundColor: 'var(--destructive)' }}>
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150 hover:bg-gray-50"
                style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}
                disabled={uploading}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                {uploading ? 'Uploading...' : 'Upload Image'}
              </button>
              <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>or</span>
              <input type="text" value={form.image} onChange={e => updateForm('image', e.target.value)}
                placeholder="Paste image URL" className={`flex-1 ${inputClass()}`}
                style={{ borderColor: 'var(--input)' }} {...focusHandlers} />
            </div>
          )}
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Author</label>
            <input value={form.author} onChange={e => updateForm('author', e.target.value)} className={inputClass()}
              style={{ borderColor: 'var(--input)' }} {...focusHandlers} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Category</label>
            <select value={form.category} onChange={e => updateForm('category', e.target.value)} className={inputClass()}
              style={{ borderColor: 'var(--input)' }} {...focusHandlers}>
              <option value="general">General</option>
              <option value="news">News</option>
              <option value="health-tips">Health Tips</option>
              <option value="industry">Industry</option>
              <option value="company">Company</option>
            </select>
          </div>
        </div>

        <div className="mb-4">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input type="checkbox" checked={form.isPublished} onChange={e => updateForm('isPublished', e.target.checked)}
              className="w-4 h-4 rounded" style={{ accentColor: 'var(--primary)' }} />
            <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>Published</span>
          </label>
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
              <input value={form.metaTitle} onChange={e => updateForm('metaTitle', e.target.value)}
                placeholder="SEO title for search engines"
                className={inputClass()} style={{ borderColor: 'var(--input)' }} {...focusHandlers} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Meta Description</label>
              <textarea rows={2} value={form.metaDesc} onChange={e => updateForm('metaDesc', e.target.value)}
                placeholder="SEO description for search engines"
                className={inputClass()} style={{ borderColor: 'var(--input)' }} {...focusHandlers} />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          {can('blog:write') && (
          <button type="submit" disabled={saving}
            className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg transition-all duration-150 disabled:opacity-50"
            style={{ backgroundColor: 'var(--primary)' }}
            onMouseEnter={e => { if (!saving) (e.currentTarget as HTMLElement).style.opacity = '0.9' }}
            onMouseLeave={e => { if (!saving) (e.currentTarget as HTMLElement).style.opacity = '1' }}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          )}
          <button type="button" onClick={() => router.back()}
            className="px-5 py-2.5 text-sm font-medium rounded-lg border transition-all duration-150"
            style={{ borderColor: 'var(--border)', color: 'var(--secondary-foreground)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--secondary)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent' }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
