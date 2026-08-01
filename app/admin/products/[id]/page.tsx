'use client'
import { useEffect, useState, FormEvent, useRef, KeyboardEvent } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { usePermissions } from '../../usePermissions'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'

interface Category { id: number; name: string; type: string }
interface Product { id: number; name: string; slug: string; composition: string; packing: string; price: string; image: string; galleryImages: string; description: string; categoryId: number | null; dosageFormId: number | null; therapyWiseId: number | null; sortOrder: number; tags: string; metaTitle: string; metaDesc: string }

export default function EditProduct() {
  const router = useRouter()
  const params = useParams()
  const { can } = usePermissions()
  const [categories, setCategories] = useState<Category[]>([])
  const [form, setForm] = useState({ name: '', slug: '', composition: '', packing: '', price: '', image: '', galleryImages: '[]', description: '', categoryId: '', dosageFormId: '', therapyWiseId: '', sortOrder: '0', metaTitle: '', metaDesc: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [galleryUrls, setGalleryUrls] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [companyName, setCompanyName] = useState('Ethics Medinova')
  const tagInputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef(form)
  formRef.current = form

  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(setCategories).catch(() => {})
    fetch('/api/settings').then(r => r.json()).then(s => { if (s.company_name) setCompanyName(s.company_name) }).catch(() => {})
    fetch(`/api/products/${params.id}`).then(async r => {
      if (!r.ok) { setLoading(false); return }
      const p: Product = await r.json()
      setForm({
        name: p.name, slug: p.slug, composition: p.composition, packing: p.packing, price: p.price || '',
        image: p.image, galleryImages: p.galleryImages || '[]',
        description: p.description, categoryId: p.categoryId?.toString() || '',
        dosageFormId: p.dosageFormId?.toString() || '',
        therapyWiseId: p.therapyWiseId?.toString() || '',
        sortOrder: p.sortOrder.toString(), metaTitle: p.metaTitle || '', metaDesc: p.metaDesc || '',
      })
      try { setTags(JSON.parse(p.tags || '[]')) } catch { setTags([]) }
      try { setGalleryUrls(JSON.parse(p.galleryImages || '[]')) } catch { setGalleryUrls([]) }
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [params.id])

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

  function updateForm(key: string, value: string) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  function addTag() {
    const val = tagInput.trim()
    if (val && !tags.includes(val)) {
      setTags(prev => [...prev, val])
    }
    setTagInput('')
  }

  function removeTag(tag: string) {
    setTags(prev => prev.filter(t => t !== tag))
  }

  function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      addTag()
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags(prev => prev.slice(0, -1))
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    const tagsJson = JSON.stringify(tags)
    const body = { ...formRef.current, price: formRef.current.price || '', tags: tagsJson, galleryImages: JSON.stringify(galleryUrls), categoryId: formRef.current.categoryId ? Number(formRef.current.categoryId) : null, dosageFormId: formRef.current.dosageFormId ? Number(formRef.current.dosageFormId) : null, therapyWiseId: formRef.current.therapyWiseId ? Number(formRef.current.therapyWiseId) : null }
    const res = await fetch(`/api/products/${params.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) { const err = await res.text(); alert('Error saving: ' + err); setSaving(false); return }
    router.push('/admin/products')
  }

  async function uploadMainImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('type', 'product')
    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    const data = await res.json()
    if (res.ok) { updateForm('image', data.url) }
    else { alert('Upload failed: ' + (data.error || 'Unknown')) }
    setUploading(false)
  }

  async function uploadGalleryImages(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(true)
    for (let i = 0; i < files.length; i++) {
      const fd = new FormData()
      fd.append('file', files[i])
      fd.append('type', 'gallery')
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok) { setGalleryUrls(prev => [...prev, data.url]) }
      else { alert('Upload failed for ' + files[i].name + ': ' + (data.error || 'Unknown')) }
    }
    if (e.target) e.target.value = ''
    setUploading(false)
  }

  async function removeGalleryImage(url: string) {
    setGalleryUrls(prev => prev.filter(u => u !== url))
    await fetch('/api/upload', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) }).catch(() => {})
  }

  if (loading) return <p className="text-gray-500">Loading...</p>

  function inputClass() { return 'w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-all' }

  const dosageCategories = categories.filter(c => c.type === 'dosage_form')
  const therapyCategories = categories.filter(c => c.type === 'therapy_wise')

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Edit Product</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>Update product details and content</p>
        </div>
        <a href={`${SITE_URL}/${form.slug}`} target="_blank" className="text-sm font-medium transition-colors hover:underline" style={{ color: 'var(--primary)' }}>View page →</a>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border shadow-sm p-6 max-w-4xl" style={{ borderColor: 'var(--border)' }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Name *</label>
            <input required value={form.name} onChange={e => {
              const v = e.target.value
              setForm(f => {
                const next = { ...f, name: v }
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
            }}
              className={inputClass()} style={{ borderColor: 'var(--input)' }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Slug</label>
            <input value={form.slug} onChange={e => updateForm('slug', e.target.value)}
              className={inputClass()} style={{ borderColor: 'var(--input)' }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Dosage Form</label>
            <select value={form.dosageFormId} onChange={e => {
              updateForm('dosageFormId', e.target.value)
              const catName = categories.find(c => c.type === 'dosage_form' && c.id === Number(e.target.value))?.name
              if (catName) setTags(prev => prev.includes(catName) ? prev : [...prev, catName])
            }}
              className={inputClass()} style={{ borderColor: 'var(--input)' }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
            >
              <option value="">None</option>
              {dosageCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Therapy Wise</label>
            <select value={form.therapyWiseId} onChange={e => {
              updateForm('therapyWiseId', e.target.value)
              const catName = categories.find(c => c.type === 'therapy_wise' && c.id === Number(e.target.value))?.name
              if (catName) setTags(prev => prev.includes(catName) ? prev : [...prev, catName])
            }}
              className={inputClass()} style={{ borderColor: 'var(--input)' }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
            >
              <option value="">None</option>
              {therapyCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Sort Order</label>
            <input type="number" value={form.sortOrder} onChange={e => updateForm('sortOrder', e.target.value)}
              className={inputClass()} style={{ borderColor: 'var(--input)' }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Composition</label>
          <input value={form.composition} onChange={e => updateForm('composition', e.target.value)}
            className={inputClass()} style={{ borderColor: 'var(--input)' }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
          />
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Packing</label>
          <input value={form.packing} onChange={e => updateForm('packing', e.target.value)}
            className={inputClass()} style={{ borderColor: 'var(--input)' }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Price</label>
          <input value={form.price} onChange={e => updateForm('price', e.target.value)} placeholder="e.g. ₹150.00"
            className={inputClass()} style={{ borderColor: 'var(--input)' }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
          />
        </div>

        <div className="mb-6 rounded-xl p-5" style={{ backgroundColor: 'var(--secondary)', border: '1px solid var(--border)' }}>
          <label className="block text-sm font-medium mb-3" style={{ color: 'var(--foreground)' }}>Product Images</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--muted-foreground)' }}>Main Image</h4>
              {form.image && (
                <div className="mb-2">
                  <img src={form.image.startsWith('http') ? form.image : form.image} alt="Main" className="w-32 h-32 object-cover rounded-lg border" style={{ borderColor: 'var(--border)' }} />
                </div>
              )}
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white rounded-lg cursor-pointer transition-all duration-150 hover:opacity-90"
                style={{ backgroundColor: 'var(--primary)' }}>
                {uploading ? 'Uploading...' : 'Choose Image'}
                <input type="file" accept="image/*" className="hidden" onChange={uploadMainImage} disabled={uploading} />
              </label>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--muted-foreground)' }}>Gallery Images</h4>
              <div className="flex flex-wrap gap-2 mb-2">
                {galleryUrls.map((url, i) => (
                  <div key={i} className="relative group">
                    <img src={url?.startsWith('http') ? url : url} alt="" className="w-20 h-20 object-cover rounded-lg border" style={{ borderColor: 'var(--border)' }} />
                    <button type="button" onClick={() => removeGalleryImage(url)} className="absolute -top-1.5 -right-1.5 w-5 h-5 text-white text-xs rounded-full opacity-0 group-hover:opacity-100 transition flex items-center justify-center" style={{ backgroundColor: 'var(--destructive)' }}>x</button>
                  </div>
                ))}
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white rounded-lg cursor-pointer transition-all duration-150 hover:opacity-90"
                style={{ backgroundColor: 'var(--primary)' }}>
                {uploading ? 'Uploading...' : 'Add Image'}
                <input type="file" accept="image/*" multiple className="hidden" onChange={uploadGalleryImages} disabled={uploading} />
              </label>
            </div>
          </div>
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
              <input value={form.metaTitle} onChange={e => updateForm('metaTitle', e.target.value)} placeholder="SEO title for search engines"
                className={inputClass()} style={{ borderColor: 'var(--input)' }}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
                onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Meta Description</label>
              <textarea rows={2} value={form.metaDesc} onChange={e => updateForm('metaDesc', e.target.value)} placeholder="SEO description for search engines"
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
            {saving ? 'Saving...' : 'Save to Database'}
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
