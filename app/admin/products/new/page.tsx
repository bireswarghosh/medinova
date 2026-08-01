'use client'
import { useEffect, useState, FormEvent, useRef, KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'
import { usePermissions } from '../../usePermissions'

interface Category { id: number; name: string; type: string }

export default function NewProduct() {
  const router = useRouter()
  const { can } = usePermissions()
  const [categories, setCategories] = useState<Category[]>([])
  const [form, setForm] = useState({ name: '', slug: '', composition: '', packing: '', image: '', description: '', categoryId: '', dosageFormId: '', therapyWiseId: '', sortOrder: '0', metaTitle: '', metaDesc: '' })
  const [saving, setSaving] = useState(false)
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [companyName, setCompanyName] = useState('Ethics Medinova')
  const tagInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(setCategories)
    fetch('/api/settings').then(r => r.json()).then(s => { if (s.company_name) setCompanyName(s.company_name) }).catch(() => {})
  }, [])

  const dosageFormName = categories.find(c => c.type === 'dosage_form' && c.id === Number(form.dosageFormId))?.name || ''
  const therapyWiseName = categories.find(c => c.type === 'therapy_wise' && c.id === Number(form.therapyWiseId))?.name || ''

  function generateSeoTags(name: string, dosageForm: string, therapyWise: string): string[] {
    const words = name.replace(/[^a-zA-Z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)
    const base = words.join(' ')
    const nameNoNum = words.filter(w => !/^\d+$/.test(w)).join(' ')
    const tags: string[] = []
    const add = (t: string) => { const v = t.trim(); if (v && !tags.includes(v)) tags.push(v) }
    add(base)
    if (nameNoNum !== base) add(nameNoNum)
    add(`${base} PCD Pharma`)
    add(`${base} Franchise`)
    add(`${base} Manufacturer`)
    add(`${base} Supplier`)
    add(`${base} Price`)
    if (dosageForm) add(dosageForm)
    if (therapyWise) add(therapyWise)
    if (words.length >= 2) add(`${words[0]} ${words[1]}`)
    return tags.slice(0, 10)
  }

  function generateMetaTitle(name: string, dosageForm: string): string {
    const parts = [name]
    if (dosageForm) parts.push(dosageForm)
    parts.push('PCD Pharma Franchise')
    return parts.join(' | ')
  }

  function generateMetaDesc(name: string, dosageForm: string, therapyWise: string): string {
    let desc = `${name} is a pharmaceutical product`
    if (dosageForm) desc += ` available in ${dosageForm} form`
    if (therapyWise) desc += ` for ${therapyWise} treatments`
    desc += `. Get the best PCD Pharma Franchise and Third Party Manufacturing services from ${companyName}.`
    return desc
  }

  function autoFillSeo(name: string, dosageForm: string, therapyWise: string) {
    setTags(generateSeoTags(name, dosageForm, therapyWise))
    setForm(f => ({ ...f, metaTitle: generateMetaTitle(name, dosageForm) }))
    setForm(f => ({ ...f, metaDesc: generateMetaDesc(name, dosageForm, therapyWise) }))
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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    const tagsJson = JSON.stringify(tags)
    const res = await fetch('/api/products', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, tags: tagsJson, categoryId: form.categoryId ? Number(form.categoryId) : null, dosageFormId: form.dosageFormId ? Number(form.dosageFormId) : null, therapyWiseId: form.therapyWiseId ? Number(form.therapyWiseId) : null }),
    })
    if (res.ok) router.push('/admin/products')
    else { alert('Error saving product'); setSaving(false) }
  }

  function inputClass() {
    return 'w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-all'
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>New Product</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>Add a new product to your catalog</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border shadow-sm p-6 max-w-2xl" style={{ borderColor: 'var(--border)' }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Name *</label>
            <input required value={form.name} onChange={e => {
              const v = e.target.value
              setForm(f => {
                const next = { ...f, name: v, slug: f.slug || v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }
                if (!f.metaTitle && !f.metaDesc && tags.length === 0 && v.trim()) {
                  const df = categories.find(c => c.type === 'dosage_form' && c.id === Number(f.dosageFormId))?.name || ''
                  const tw = categories.find(c => c.type === 'therapy_wise' && c.id === Number(f.therapyWiseId))?.name || ''
                  const newTags = generateSeoTags(v, df, tw)
                  setTags(newTags)
                  next.metaTitle = generateMetaTitle(v, df)
                  next.metaDesc = generateMetaDesc(v, df, tw)
                }
                return next
              })
            }} className={inputClass()}
              style={{ borderColor: 'var(--input)' }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Slug</label>
            <input value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} className={inputClass()}
              style={{ borderColor: 'var(--input)' }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Dosage Form</label>
            <select value={form.dosageFormId} onChange={e => {
              setForm({ ...form, dosageFormId: e.target.value })
              const catName = categories.find(c => c.type === 'dosage_form' && c.id === Number(e.target.value))?.name
              if (catName) setTags(prev => prev.includes(catName) ? prev : [...prev, catName])
            }} className={inputClass()}
              style={{ borderColor: 'var(--input)' }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
            >
              <option value="">None</option>
              {categories.filter(c => c.type === 'dosage_form').map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Therapy Wise</label>
            <select value={form.therapyWiseId} onChange={e => {
              setForm({ ...form, therapyWiseId: e.target.value })
              const catName = categories.find(c => c.type === 'therapy_wise' && c.id === Number(e.target.value))?.name
              if (catName) setTags(prev => prev.includes(catName) ? prev : [...prev, catName])
            }} className={inputClass()}
              style={{ borderColor: 'var(--input)' }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
            >
              <option value="">None</option>
              {categories.filter(c => c.type === 'therapy_wise').map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Sort Order</label>
            <input type="number" value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: e.target.value })} className={inputClass()}
              style={{ borderColor: 'var(--input)' }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Composition</label>
          <input value={form.composition} onChange={e => setForm({ ...form, composition: e.target.value })} className={inputClass()}
            style={{ borderColor: 'var(--input)' }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
          />
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Packing</label>
          <input value={form.packing} onChange={e => setForm({ ...form, packing: e.target.value })} className={inputClass()}
            style={{ borderColor: 'var(--input)' }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
          />
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Image URL</label>
          <input value={form.image} onChange={e => setForm({ ...form, image: e.target.value })} className={inputClass()}
            style={{ borderColor: 'var(--input)' }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
          />
        </div>

        <div className="mb-6 rounded-xl p-5" style={{ backgroundColor: 'var(--secondary)', border: '1px solid var(--border)' }}>
          <label className="block text-sm font-medium mb-3" style={{ color: 'var(--foreground)' }}>SEO Settings</label>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Keyword Tags</label>
              <div className="flex flex-wrap gap-1.5 p-2 rounded-lg border min-h-[38px] cursor-text" style={{ borderColor: 'var(--input)', backgroundColor: 'white' }}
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
              <input value={form.metaTitle} onChange={e => setForm({ ...form, metaTitle: e.target.value })} placeholder="SEO title for search engines"
                className={inputClass()} style={{ borderColor: 'var(--input)' }}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
                onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Meta Description</label>
              <textarea rows={2} value={form.metaDesc} onChange={e => setForm({ ...form, metaDesc: e.target.value })} placeholder="SEO description for search engines"
                className={inputClass()} style={{ borderColor: 'var(--input)' }}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
                onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
              />
            </div>
          </div>

          <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--muted-foreground)' }}>SEO Preview</label>
            <div className="rounded-lg p-3 text-xs font-mono leading-relaxed" style={{ backgroundColor: 'white', border: '1px solid var(--input)' }}>
              <div className="mb-1">&lt;title&gt;{form.metaTitle || form.name || 'Product Name'}&lt;/title&gt;</div>
              <div className="mb-1" style={{ color: '#0d6efd' }}>&lt;meta property="og:title" content="{form.metaTitle || form.name || 'Product Name'}"&gt;</div>
              <div className="mb-1" style={{ color: '#0d6efd' }}>&lt;meta property="og:description" content="{form.metaDesc || 'Product description...'}"&gt;</div>
              <div className="mb-1" style={{ color: '#0d6efd' }}>&lt;meta property="og:image" content="{form.image || '/Products/image.jpg'}"&gt;</div>
              <div className="mb-1" style={{ color: '#0d6efd' }}>&lt;meta property="og:url" content="/{form.slug || 'product-slug'}"&gt;</div>
              <div className="mb-1" style={{ color: '#0d6efd' }}>&lt;meta property="og:site_name" content="{companyName}"&gt;</div>
              <div className="mb-1" style={{ color: '#0d6efd' }}>&lt;meta property="og:type" content="website"&gt;</div>
              <div className="mb-1" style={{ color: '#198754' }}>&lt;meta name="description" content="{form.metaDesc || 'Product description...'}"&gt;</div>
              <div className="mb-1" style={{ color: '#198754' }}>&lt;meta name="keywords" content="{tags.join(', ') || 'tag1, tag2, ...'}"&gt;</div>
              <div style={{ color: '#6f42c1' }}>&lt;link rel="canonical" href="/{form.slug || 'product-slug'}"&gt;</div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          {can('products:write') && (
          <button type="submit" disabled={saving}
            className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg transition-all duration-150 disabled:opacity-50"
            style={{ backgroundColor: 'var(--primary)' }}
            onMouseEnter={e => { if (!saving) (e.currentTarget as HTMLElement).style.opacity = '0.9' }}
            onMouseLeave={e => { if (!saving) (e.currentTarget as HTMLElement).style.opacity = '1' }}
          >
            {saving ? 'Saving...' : 'Save Product'}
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
