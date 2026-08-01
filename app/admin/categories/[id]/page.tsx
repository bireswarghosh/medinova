'use client'
import { useEffect, useState, FormEvent } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { usePermissions } from '../../usePermissions'

interface Category { id: number; name: string; slug: string; type: string; pageSlug: string }

export default function EditCategory() {
  const router = useRouter()
  const params = useParams()
  const { can } = usePermissions()
  const [form, setForm] = useState({ name: '', slug: '', type: 'dosage_form', pageSlug: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch(`/api/categories/${params.id}`).then(r => r.json()).then((c: Category) => {
      setForm({ name: c.name, slug: c.slug, type: c.type, pageSlug: c.pageSlug || '' }); setLoading(false)
    })
  }, [params.id])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await fetch(`/api/categories/${params.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    if (res.ok) router.push('/admin/categories')
    else { alert('Error saving'); setSaving(false) }
  }

  function inputClass() { return 'w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-all' }

  if (loading) return <p style={{ color: 'var(--muted-foreground)' }}>Loading...</p>

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Edit Category</h1>
      </div>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border shadow-sm p-6 max-w-lg" style={{ borderColor: 'var(--border)' }}>
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Name</label>
          <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
            className={inputClass()} style={{ borderColor: 'var(--input)' }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
          />
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Slug</label>
          <input value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })}
            className={inputClass()} style={{ borderColor: 'var(--input)' }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
          />
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Type</label>
          <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}
            className={inputClass()} style={{ borderColor: 'var(--input)' }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
          >
            <option value="dosage_form">Dosage Form</option>
            <option value="therapy_wise">Therapy Wise</option>
          </select>
        </div>
        <div className="mb-6">
          <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Page Slug <span className="font-normal" style={{ color: 'var(--muted-foreground)' }}>(sidebar link target)</span></label>
          <input value={form.pageSlug} onChange={e => setForm({ ...form, pageSlug: e.target.value })}
            placeholder="e.g. tablets, capsules-softgel-capsules"
            className={inputClass()} style={{ borderColor: 'var(--input)' }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
          />
          <p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>Leave empty to hide from sidebar. This is the webfront page filename.</p>
        </div>
        <div className="flex gap-3">
          {can('categories:write') && (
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
