'use client'
import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { usePermissions } from '../usePermissions'

interface Product { id: number; name: string; slug: string; composition: string; packing: string; price: string; isActive: boolean; categoryId: number | null; category: { name: string } | null; dosageFormId: number | null; dosageForm: { name: string } | null; therapyWiseId: number | null; therapyWise: { name: string } | null }
interface Category { id: number; name: string; type: string; _count?: { products: number } }

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState('')
  const [dosageFormFilter, setDosageFormFilter] = useState('')
  const [therapyWiseFilter, setTherapyWiseFilter] = useState('')
  const [showUncategorized, setShowUncategorized] = useState(false)
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'table' | 'grid'>('grid')
  const [savingId, setSavingId] = useState<number | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [deleting, setDeleting] = useState(false)
  const { can } = usePermissions()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const df = params.get('dosageFormId')
    const tw = params.get('therapyWiseId')
    if (df) setDosageFormFilter(df)
    if (tw) setTherapyWiseFilter(tw)
  }, [])

  useEffect(() => { fetch('/api/categories').then(r => r.json()).then(setCategories).catch(() => {}) }, [])

  async function load() {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (dosageFormFilter) params.set('dosageFormId', dosageFormFilter)
    if (therapyWiseFilter) params.set('therapyWiseId', therapyWiseFilter)
    const qs = params.toString()
    const r = await fetch(`/api/products${qs ? '?' + qs : ''}`)
    setProducts(await r.json())
    setLoading(false)
  }
  useEffect(() => { load() }, [search, dosageFormFilter, therapyWiseFilter])

  const displayProducts = showUncategorized
    ? products.filter(p => !p.dosageFormId && !p.therapyWiseId)
    : products

  async function updateProductDosageForm(id: number, newVal: string) {
    setSavingId(id)
    const body = { dosageFormId: newVal ? Number(newVal) : null }
    await fetch(`/api/products/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    setProducts(prev => prev.map(p => {
      if (p.id !== id) return p
      const cat = newVal ? dosageCategories.find(c => c.id === Number(newVal)) : null
      return { ...p, dosageFormId: newVal ? Number(newVal) : null, dosageForm: cat ? { name: cat.name } : null }
    }))
    setSavingId(null)
  }

  async function updateProductTherapyWise(id: number, newVal: string) {
    setSavingId(id)
    const body = { therapyWiseId: newVal ? Number(newVal) : null }
    await fetch(`/api/products/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    setProducts(prev => prev.map(p => {
      if (p.id !== id) return p
      const cat = newVal ? therapyCategories.find(c => c.id === Number(newVal)) : null
      return { ...p, therapyWiseId: newVal ? Number(newVal) : null, therapyWise: cat ? { name: cat.name } : null }
    }))
    setSavingId(null)
  }

  async function remove(id: number) { if (confirm('Delete this product?')) { await fetch(`/api/products/${id}`, { method: 'DELETE' }); load() } }

  function toggleSelect(id: number) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  function toggleSelectAll() {
    if (selectedIds.size === displayProducts.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(displayProducts.map(p => p.id)))
    }
  }

  async function deleteSelected() {
    if (selectedIds.size === 0) return
    if (!confirm(`Delete ${selectedIds.size} product${selectedIds.size > 1 ? 's' : ''}?`)) return
    setDeleting(true)
    const r = await fetch('/api/products/batch-delete', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: Array.from(selectedIds) }),
    })
    if (r.ok) {
      setSelectedIds(new Set())
      load()
    } else {
      alert('Failed to delete some products')
    }
    setDeleting(false)
  }

  const [generating, setGenerating] = useState(false)
  const [generatingSeo, setGeneratingSeo] = useState(false)

  async function generateSeoSelected() {
    const ids = selectedIds.size > 0 ? Array.from(selectedIds) : displayProducts.map(p => p.id)
    const label = selectedIds.size > 0 ? `${selectedIds.size} selected` : `all ${ids.length} products`
    if (!confirm(`Generate SEO for ${label}? Skips products that already have tags, meta title, and meta description filled.`)) return
    setGeneratingSeo(true)
    const r = await fetch('/api/products/generate-seo', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: selectedIds.size > 0 ? ids : undefined }),
    })
    const data = await r.json()
    setGeneratingSeo(false)
    if (r.ok) {
      alert(`Done: ${data.updated} updated, ${data.skipped} skipped (out of ${data.total})`)
      load()
    } else {
      alert('Error: ' + (data.error || 'Failed'))
    }
  }

  async function regenerateAllPages() {
    if (!confirm('Regenerate all product pages from the active template? This will overwrite existing pages.')) return
    setGenerating(true)
    const res = await fetch('/api/products/generate-missing', { method: 'POST' })
    const data = await res.json()
    setGenerating(false)
    if (res.ok) {
      const parts: string[] = []
      if (data.generated > 0) parts.push(`${data.generated} regenerated`)
      if (data.skipped > 0) parts.push(`${data.skipped} skipped`)
      if (data.errors > 0) parts.push(`${data.errors} errors`)
      alert(`Done: ${parts.join(', ')}`)
    } else {
      alert('Error: ' + (data.error || 'Failed'))
    }
  }

async function duplicate(id: number) {
    const res = await fetch('/api/products/duplicate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (res.ok) load()
    else alert('Failed to duplicate product')
  }

  function DosageFormSelect({ productId, currentId }: { productId: number; currentId: number | null }) {
    return (
      <select
        value={currentId ?? ''}
        onChange={e => updateProductDosageForm(productId, e.target.value)}
        className="px-2 py-1 rounded text-xs border outline-none transition-all cursor-pointer"
        style={{
          borderColor: savingId === productId ? 'var(--primary)' : 'var(--input)',
          backgroundColor: 'white',
          color: currentId ? 'var(--foreground)' : 'var(--muted-foreground)',
          minWidth: '120px',
          boxShadow: savingId === productId ? '0 0 0 2px color-mix(in srgb, var(--primary), transparent 70%)' : 'none',
        }}
      >
        <option value="">None</option>
        {dosageCategories.map(c => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
    )
  }

  function TherapyWiseSelect({ productId, currentId }: { productId: number; currentId: number | null }) {
    return (
      <select
        value={currentId ?? ''}
        onChange={e => updateProductTherapyWise(productId, e.target.value)}
        className="px-2 py-1 rounded text-xs border outline-none transition-all cursor-pointer"
        style={{
          borderColor: savingId === productId ? 'var(--primary)' : 'var(--input)',
          backgroundColor: 'white',
          color: currentId ? 'var(--foreground)' : 'var(--muted-foreground)',
          minWidth: '120px',
          boxShadow: savingId === productId ? '0 0 0 2px color-mix(in srgb, var(--primary), transparent 70%)' : 'none',
        }}
      >
        <option value="">None</option>
        {therapyCategories.map(c => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
    )
  }

  const dosageCategories = categories.filter(c => c.type === 'dosage_form')
  const therapyCategories = categories.filter(c => c.type === 'therapy_wise')

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Products</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
            {displayProducts.length} products{search || dosageFormFilter || therapyWiseFilter || showUncategorized ? ' (filtered)' : ''}
            {showUncategorized && ` — ${products.filter(p => !p.dosageFormId && !p.therapyWiseId).length} uncategorized`}
            {selectedIds.size > 0 && ` — ${selectedIds.size} selected`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <button onClick={() => setView('grid')}
              className="p-2 transition-colors"
              style={{ backgroundColor: view === 'grid' ? 'var(--accent)' : 'white', color: view === 'grid' ? 'var(--accent-foreground)' : 'var(--muted-foreground)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/></svg>
            </button>
            <button onClick={() => setView('table')}
              className="p-2 transition-colors"
              style={{ backgroundColor: view === 'table' ? 'var(--accent)' : 'white', color: view === 'table' ? 'var(--accent-foreground)' : 'var(--muted-foreground)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" x2="21" y1="6" y2="6"/><line x1="3" x2="21" y1="12" y2="12"/><line x1="3" x2="21" y1="18" y2="18"/></svg>
            </button>
          </div>
          <div className="flex items-center gap-2">
          {selectedIds.size > 0 && can('products:delete') && (
            <button onClick={deleteSelected} disabled={deleting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150"
              style={{ borderColor: 'var(--destructive)', color: 'var(--destructive)', backgroundColor: 'color-mix(in srgb, var(--destructive), transparent 92%)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              {deleting ? 'Deleting...' : `Delete (${selectedIds.size})`}
            </button>
          )}
          {can('products:write') && (
            <button onClick={generateSeoSelected} disabled={generatingSeo}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150 hover:bg-gray-50"
              style={{ borderColor: '#f59e0b', color: '#b45309', backgroundColor: 'rgba(245,158,11,0.08)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
              {generatingSeo ? 'Generating...' : selectedIds.size > 0 ? `Generate SEO (${selectedIds.size})` : 'Generate SEO'}
            </button>
          )}
          {can('products:write') && (
          <button onClick={regenerateAllPages} disabled={generating}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150 hover:bg-gray-50"
            style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
            {generating ? 'Generating...' : 'Generate All Pages'}
          </button>
          )}
          {can('products:read') && (
          <button onClick={() => {
            const params = new URLSearchParams()
            if (search) params.set('search', search)
            if (dosageFormFilter) params.set('dosageFormId', dosageFormFilter)
            if (therapyWiseFilter) params.set('therapyWiseId', therapyWiseFilter)
            const qs = params.toString()
            window.open(`/api/products/export${qs ? '?' + qs : ''}`, '_blank')
          }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150 hover:bg-gray-50"
            style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
            Export CSV
          </button>
          )}
          {can('products:write') && (
          <Link href="/admin/products/import"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150 hover:bg-gray-50"
            style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
            Import CSV
          </Link>
          )}
          {can('products:write') && (
          <Link href="/admin/products/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg transition-all duration-150 hover:opacity-90"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
            Add Product
          </Link>
          )}
          </div>
        </div>
      </div>

      <div className="mb-5 flex items-center gap-3 flex-wrap">
        <input type="text" placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)}
          className="w-full max-w-md px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-all"
          style={{ borderColor: 'var(--input)', backgroundColor: 'white', color: 'var(--foreground)' }}
          onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
          onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
        />
        <select
          value={dosageFormFilter}
          onChange={e => { setDosageFormFilter(e.target.value); setShowUncategorized(false) }}
          className="px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-all min-w-[180px]"
          style={{ borderColor: 'var(--input)', backgroundColor: 'white', color: dosageFormFilter ? 'var(--foreground)' : 'var(--muted-foreground)' }}
          onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
          onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
        >
          <option value="">All Dosage Forms</option>
          {dosageCategories.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={therapyWiseFilter}
          onChange={e => { setTherapyWiseFilter(e.target.value); setShowUncategorized(false) }}
          className="px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-all min-w-[180px]"
          style={{ borderColor: 'var(--input)', backgroundColor: 'white', color: therapyWiseFilter ? 'var(--foreground)' : 'var(--muted-foreground)' }}
          onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
          onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
        >
          <option value="">All Therapy Wise</option>
          {therapyCategories.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button
          onClick={() => { setShowUncategorized(!showUncategorized); setDosageFormFilter(''); setTherapyWiseFilter('') }}
          className="text-xs font-medium px-3 py-2 rounded-lg border transition-all duration-150"
          style={{
            borderColor: showUncategorized ? 'var(--primary)' : 'var(--input)',
            backgroundColor: showUncategorized ? 'color-mix(in srgb, var(--primary), transparent 90%)' : 'white',
            color: showUncategorized ? 'var(--primary)' : 'var(--muted-foreground)',
          }}
        >
          {showUncategorized ? '✓ ' : ''}Uncategorized ({products.filter(p => !p.dosageFormId && !p.therapyWiseId).length})
        </button>
        {(search || dosageFormFilter || therapyWiseFilter || showUncategorized) && (
          <button
            onClick={() => { setSearch(''); setDosageFormFilter(''); setTherapyWiseFilter(''); setShowUncategorized(false) }}
            className="text-xs font-medium px-2.5 py-1.5 rounded-lg transition-all duration-150 hover:bg-gray-100"
            style={{ color: 'var(--muted-foreground)' }}
          >
            Clear all
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>Loading...</div>
      ) : displayProducts.length === 0 ? (
        <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>No products found</div>
      ) : view === 'table' ? (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ backgroundColor: 'var(--secondary)', color: 'var(--secondary-foreground)' }}>
                  <th className="text-left p-3 w-10">
                    <input type="checkbox"
                      checked={selectedIds.size === displayProducts.length && displayProducts.length > 0}
                      onChange={toggleSelectAll}
                      style={{ accentColor: 'var(--primary)', cursor: 'pointer', width: 16, height: 16 }}
                    />
                  </th>
                  <th className="text-left p-3 font-medium">Name</th>
                  <th className="text-left p-3 font-medium">Dosage Form</th>
                  <th className="text-left p-3 font-medium">Therapy Wise</th>
                  <th className="text-left p-3 font-medium">Composition</th>
                  <th className="text-left p-3 font-medium">Packing</th>
                  <th className="text-left p-3 font-medium">Price</th>
                  <th className="text-right p-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayProducts.map(p => (
                  <tr key={p.id} className="border-t transition-colors hover:bg-gray-50/50" style={{ borderColor: 'var(--border)' }}>
                    <td className="p-3">
                      <input type="checkbox"
                        checked={selectedIds.has(p.id)}
                        onChange={() => toggleSelect(p.id)}
                        style={{ accentColor: 'var(--primary)', cursor: 'pointer', width: 16, height: 16 }}
                      />
                    </td>
                    <td className="p-3 font-medium" style={{ color: 'var(--foreground)' }}>{p.name}</td>
                    <td className="p-3">
                      <DosageFormSelect productId={p.id} currentId={p.dosageFormId} />
                    </td>
                    <td className="p-3">
                      <TherapyWiseSelect productId={p.id} currentId={p.therapyWiseId} />
                    </td>
                    <td className="p-3 max-w-xs truncate" style={{ color: 'var(--muted-foreground)' }}>{p.composition || '—'}</td>
                    <td className="p-3" style={{ color: 'var(--muted-foreground)' }}>{p.packing || '—'}</td>
                    <td className="p-3 font-medium" style={{ color: 'var(--foreground)' }}>{p.price || '—'}</td>
                    <td className="p-3 text-right whitespace-nowrap">
                      {can('products:write') && (
                      <a href={`/admin/editor/${p.slug}?type=product`} className="text-sm font-medium mr-3 transition-colors hover:underline"
                        style={{ color: '#00d4ff' }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline -mt-0.5 mr-0.5"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                        Live
                      </a>
                      )}
                      <a href={`${process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'}/${p.slug}`} target="_blank" className="text-sm font-medium mr-3 transition-colors hover:underline"
                        style={{ color: 'var(--muted-foreground)' }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline -mt-0.5 mr-0.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                      </a>
                      {can('products:write') && (
                      <Link href={`/admin/products/${p.id}`} className="text-sm font-medium mr-3 transition-colors hover:underline"
                        style={{ color: 'var(--primary)' }}>Edit</Link>
                      )}
                      <button onClick={() => duplicate(p.id)} className="text-sm font-medium mr-3 transition-colors hover:underline"
                        style={{ color: 'var(--primary)' }}>Duplicate</button>
                      {can('products:delete') && (
                      <button onClick={() => remove(p.id)} className="text-sm font-medium transition-colors hover:underline"
                        style={{ color: 'var(--destructive)' }}>Delete</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {displayProducts.map(p => (
            <div key={p.id}
              className="bg-white rounded-xl border shadow-sm overflow-hidden group transition-all duration-200 hover:shadow-md hover:-translate-y-0.5"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="h-1" style={{ backgroundColor: 'var(--primary)' }}></div>

              <div className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-semibold text-sm leading-tight line-clamp-2" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>
                    {p.name}
                  </h3>
                  <input type="checkbox"
                    checked={selectedIds.has(p.id)}
                    onChange={() => toggleSelect(p.id)}
                    style={{ accentColor: 'var(--primary)', cursor: 'pointer', width: 16, height: 16, marginLeft: 8, flexShrink: 0 }}
                  />
                </div>

                <div className="mb-3 space-y-1.5">
                  <div>
                    <span className="text-[10px] font-medium uppercase block mb-0.5" style={{ color: 'var(--muted-foreground)' }}>Dosage Form</span>
                    <DosageFormSelect productId={p.id} currentId={p.dosageFormId} />
                  </div>
                  <div>
                    <span className="text-[10px] font-medium uppercase block mb-0.5" style={{ color: 'var(--muted-foreground)' }}>Therapy Wise</span>
                    <TherapyWiseSelect productId={p.id} currentId={p.therapyWiseId} />
                  </div>
                </div>

                <div className="space-y-1.5 mb-4">
                  {p.composition && (
                    <div className="flex items-start gap-2">
                      <span className="text-xs font-medium shrink-0" style={{ color: 'var(--muted-foreground)' }}>Comp:</span>
                      <span className="text-xs line-clamp-2" style={{ color: 'var(--foreground)' }}>{p.composition}</span>
                    </div>
                  )}
                  {p.packing && (
                    <div className="flex items-start gap-2">
                      <span className="text-xs font-medium shrink-0" style={{ color: 'var(--muted-foreground)' }}>Pack:</span>
                      <span className="text-xs" style={{ color: 'var(--foreground)' }}>{p.packing}</span>
                    </div>
                  )}
                  {p.price && (
                    <div className="flex items-start gap-2">
                      <span className="text-xs font-medium shrink-0" style={{ color: 'var(--muted-foreground)' }}>Price:</span>
                      <span className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>{p.price}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
                  {can('products:write') && (
                  <a href={`/admin/editor/${p.slug}?type=product`}
                    className="flex-none px-2 py-1.5 text-xs font-medium rounded-lg transition-all duration-150"
                    style={{ backgroundColor: 'rgba(0,212,255,0.1)', color: '#00d4ff' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(0,212,255,0.2)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(0,212,255,0.1)' }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                  </a>
                  )}
                  <a href={`${process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'}/${p.slug}`} target="_blank"
                    className="flex-none px-2 py-1.5 text-xs font-medium rounded-lg transition-all duration-150"
                    style={{ backgroundColor: 'color-mix(in srgb, var(--muted-foreground), transparent 90%)', color: 'var(--muted-foreground)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--muted-foreground), transparent 80%)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--muted-foreground), transparent 90%)' }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                  </a>
                  {can('products:write') && (
                  <Link href={`/admin/products/${p.id}`}
                    className="flex-1 text-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150"
                    style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 90%)', color: 'var(--primary)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--primary), transparent 80%)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--primary), transparent 90%)' }}
                  >
                    Edit
                  </Link>
                  )}
                  {can('products:write') && (
                  <button onClick={() => duplicate(p.id)}
                    className="flex-1 text-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150"
                    style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 90%)', color: 'var(--primary)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--primary), transparent 80%)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--primary), transparent 90%)' }}
                  >
                    Duplicate
                  </button>
                  )}
                  {can('products:delete') && (
                  <button onClick={() => remove(p.id)}
                    className="flex-1 text-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150"
                    style={{ backgroundColor: 'color-mix(in srgb, var(--destructive), transparent 90%)', color: 'var(--destructive)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--destructive), transparent 80%)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--destructive), transparent 90%)' }}
                  >
                    Delete
                  </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
