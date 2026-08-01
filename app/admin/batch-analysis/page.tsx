'use client'
import { useEffect, useState, useRef } from 'react'
import { usePermissions } from '../usePermissions'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'

interface Product { id: number; name: string; slug: string; image: string; composition: string; packing: string }
interface BatchFile { id: number; fileName: string; originalName: string; fileUrl: string; fileSize: number; createdAt: string }
interface BatchAnalysisItem {
  id: number; productId: number; batchNumber: string; expDate: string; hsn: string; mrp: string; notes: string; isActive: boolean; createdAt: string
  files: BatchFile[]
}
interface ProductRow { product: Product; batches: BatchAnalysisItem[]; totalFiles: number }

export default function BatchAnalysisPage() {
  const [analyses, setAnalyses] = useState<BatchAnalysisItem[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<number | null>(null)
  const { can } = usePermissions()

  const [addFor, setAddFor] = useState<number | null>(null)
  const [newForm, setNewForm] = useState({ batchNumber: '', expDate: '', hsn: '', mrp: '', notes: '' })

  const [editProduct, setEditProduct] = useState<number | null>(null)
  const [pForm, setPForm] = useState({ name: '', composition: '', packing: '', image: '' })
  const [uploadingImg, setUploadingImg] = useState<number | null>(null)

  const [editBatch, setEditBatch] = useState<number | null>(null)
  const [bForm, setBForm] = useState({ batchNumber: '', expDate: '', hsn: '', mrp: '', notes: '' })

  const [expandFiles, setExpandFiles] = useState<Set<number>>(new Set())
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchHighlight, setSearchHighlight] = useState(-1)
  const searchRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const fileRefs = useRef<Map<number, HTMLInputElement>>(new Map())

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    Promise.all([
      fetch('/api/batch-analysis').then(r => r.json()),
      fetch('/api/products').then(r => r.json()),
    ]).then(([a, p]) => { setAnalyses(a); setProducts(p); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  const rows: ProductRow[] = products.map(p => ({
    product: p,
    batches: analyses.filter(a => a.productId === p.id),
    totalFiles: analyses.filter(a => a.productId === p.id).reduce((s, a) => s + a.files.length, 0),
  }))
  const filtered = search ? rows.filter(r => r.product.name.toLowerCase().includes(search.toLowerCase())) : rows
  const searchResults = search ? products.filter(p => p.name.toLowerCase().includes(search.toLowerCase())).slice(0, 20) : products.slice(0, 20)

  function ic() { return 'w-full px-2.5 py-1.5 rounded-lg border text-sm outline-none transition-all bg-white' }
  function is() { return { borderColor: 'var(--input)' } }
  function of(e: React.FocusEvent<HTMLInputElement>) { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }
  function ob(e: React.FocusEvent<HTMLInputElement>) { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }

  function fmtSize(b: number) { if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'; return (b / 1048576).toFixed(1) + ' MB' }

  function toggleFiles(id: number) { setExpandFiles(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n }) }

  async function addBatch(pid: number) {
    if (!newForm.batchNumber.trim()) return
    setSaving(true)
    const res = await fetch('/api/batch-analysis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: pid, ...newForm }) })
    if (res.ok) { const b = await res.json(); setAnalyses(p => [b, ...p]); setNewForm({ batchNumber: '', expDate: '', hsn: '', mrp: '', notes: '' }); setAddFor(null) }
    setSaving(false)
  }

  function startEditBatch(b: BatchAnalysisItem) { setEditBatch(b.id); setBForm({ batchNumber: b.batchNumber, expDate: b.expDate, hsn: b.hsn, mrp: b.mrp, notes: b.notes }) }

  async function saveBatch(id: number) {
    setSaving(true)
    const res = await fetch(`/api/batch-analysis/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(bForm) })
    if (res.ok) { const u = await res.json(); setAnalyses(p => p.map(a => a.id === id ? { ...a, ...u } : a)); setEditBatch(null) }
    setSaving(false)
  }

  async function deleteBatch(id: number) {
    if (!confirm('Delete this batch and all its files?')) return
    const res = await fetch(`/api/batch-analysis/${id}`, { method: 'DELETE' })
    if (res.ok) setAnalyses(p => p.filter(a => a.id !== id))
  }

  async function duplicateBatch(b: BatchAnalysisItem) {
    setSaving(true)
    const res = await fetch('/api/batch-analysis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: b.productId, batchNumber: b.batchNumber + ' (Copy)', expDate: b.expDate, hsn: b.hsn, mrp: b.mrp, notes: b.notes }) })
    if (res.ok) { const n = await res.json(); setAnalyses(p => [n, ...p]) }
    setSaving(false)
  }

  async function uploadFiles(batchId: number, e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files; if (!files?.length) return
    setUploading(batchId)
    const fd = new FormData(); for (let i = 0; i < files.length; i++) fd.append('files', files[i])
    const res = await fetch(`/api/batch-analysis/${batchId}/files`, { method: 'POST', body: fd })
    if (res.ok) { const nf = await res.json(); setAnalyses(p => p.map(a => a.id === batchId ? { ...a, files: [...a.files, ...nf] } : a)); setExpandFiles(prev => new Set(prev).add(batchId)) }
    setUploading(null); e.target.value = ''
  }

  async function deleteFile(batchId: number, fileId: number) {
    if (!confirm('Delete this file?')) return
    const res = await fetch(`/api/batch-analysis/${batchId}/files`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fileId }) })
    if (res.ok) setAnalyses(p => p.map(a => a.id === batchId ? { ...a, files: a.files.filter(f => f.id !== fileId) } : a))
  }

  function startEditProduct(p: Product) { setEditProduct(p.id); setPForm({ name: p.name, composition: p.composition || '', packing: p.packing || '', image: p.image || '' }) }

  async function saveProduct(id: number) {
    setSaving(true)
    const res = await fetch(`/api/products/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pForm) })
    if (res.ok) { const u = await res.json(); setProducts(p => p.map(pr => pr.id === id ? { ...pr, ...u } : pr)); setEditProduct(null) }
    setSaving(false)
  }

  async function uploadProductImage(id: number, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return
    setUploadingImg(id)
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    const data = await res.json()
    if (res.ok) { setPForm(p => ({ ...p, image: data.url })); await fetch(`/api/products/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: data.url }) }); setProducts(p => p.map(pr => pr.id === id ? { ...pr, image: data.url } : pr)) }
    setUploadingImg(null)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Batch Analysis</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
            {products.length} products &middot; {analyses.length} batch{analyses.length !== 1 ? 'es' : ''} &middot; {analyses.reduce((s, a) => s + a.files.length, 0)} PDFs
          </p>
        </div>
      </div>

      <div className="mb-5 relative" ref={searchRef}>
        <div className="flex gap-2">
          <div className="relative flex-1 max-w-md">
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={e => { setSearch(e.target.value); setSearchOpen(true); setSearchHighlight(-1) }}
              onFocus={e => { setSearchOpen(true); e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
              onKeyDown={e => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setSearchHighlight(h => Math.min(h + 1, searchResults.length - 1)) }
                else if (e.key === 'ArrowUp') { e.preventDefault(); setSearchHighlight(h => Math.max(h - 1, -1)) }
                else if (e.key === 'Enter') { e.preventDefault(); if (searchHighlight >= 0 && searchResults[searchHighlight]) { setSearch(searchResults[searchHighlight].name); setSearchOpen(false) } }
                else if (e.key === 'Escape') setSearchOpen(false)
              }}
              className="w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-all pr-8"
              style={{ borderColor: 'var(--input)', backgroundColor: 'white', color: 'var(--foreground)' }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
            />
            {search && (
              <button onClick={() => { setSearch(''); setSearchOpen(false); searchInputRef.current?.focus() }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 rounded-full hover:bg-gray-100"
                title="Clear search">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            )}
            {searchOpen && searchResults.length > 0 && (
              <div className="absolute z-50 mt-1 w-full bg-white border rounded-xl shadow-lg max-h-72 overflow-y-auto" style={{ borderColor: 'var(--border)' }}>
                {searchResults.map((p, i) => {
                  const row = rows.find(r => r.product.id === p.id)
                  const batchCount = row?.batches.length || 0
                  const fileCount = row?.totalFiles || 0
                  return (
                    <button key={p.id}
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => { setSearch(p.name); setSearchOpen(false); setTimeout(() => { const el = document.getElementById('product-' + p.id); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, 100) }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-sm transition-colors ${i === searchHighlight ? 'bg-blue-50 text-blue-900' : 'hover:bg-gray-50'}`}
                    >
                      <div className="w-8 h-8 rounded-md overflow-hidden border shrink-0 bg-gray-100 flex items-center justify-center" style={{ borderColor: 'var(--border)' }}>
                        {p.image ? <img src={p.image.startsWith('http') ? p.image : SITE_URL + p.image} alt="" className="w-full h-full object-cover" />
                          : <span className="text-xs font-bold" style={{ color: '#9ca3af' }}>?</span>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-medium truncate" style={{ color: 'var(--foreground)' }}>{p.name}</div>
                        <div className="text-xs truncate" style={{ color: 'var(--muted-foreground)' }}>{p.composition || p.packing || `#${p.id}`}</div>
                      </div>
                      <div className="text-xs shrink-0" style={{ color: 'var(--muted-foreground)' }}>{batchCount}b &middot; {fileCount}pdf</div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>No products found</div>
      ) : (
        <div className="space-y-3">
          {filtered.map(row => (
            <div id={`product-${row.product.id}`} key={row.product.id} className="bg-white rounded-xl border shadow-sm overflow-hidden scroll-mt-24" style={{ borderColor: 'var(--border)' }}>

              {/* Product Header */}
              <div className="p-4">
                {editProduct === row.product.id ? (
                  <div className="flex gap-4">
                    <div className="shrink-0">
                      <div className="w-16 h-16 rounded-lg overflow-hidden border mb-1" style={{ borderColor: 'var(--border)', backgroundColor: '#f9fafb' }}>
                        {pForm.image ? <img src={pForm.image.startsWith('http') ? pForm.image : SITE_URL + pForm.image} alt="" className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center text-lg font-bold" style={{ color: '#9ca3af' }}>?</div>}
                      </div>
                      <label className="block text-center text-xs cursor-pointer hover:underline" style={{ color: 'var(--primary)' }}>
                        {uploadingImg === row.product.id ? '...' : 'Change'}
                        <input type="file" accept="image/*" className="hidden" onChange={e => uploadProductImage(row.product.id, e)} disabled={uploadingImg === row.product.id} />
                      </label>
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        <input value={pForm.name} onChange={e => setPForm(p => ({ ...p, name: e.target.value }))} placeholder="Product Name"
                          className={ic()} style={is()} onFocus={of} onBlur={ob} />
                        <input value={pForm.composition} onChange={e => setPForm(p => ({ ...p, composition: e.target.value }))} placeholder="Composition"
                          className={ic()} style={is()} onFocus={of} onBlur={ob} />
                        <input value={pForm.packing} onChange={e => setPForm(p => ({ ...p, packing: e.target.value }))} placeholder="Packing"
                          className={ic()} style={is()} onFocus={of} onBlur={ob} />
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => saveProduct(row.product.id)} disabled={saving || !pForm.name.trim()}
                          className="px-3 py-1.5 text-xs font-medium text-white rounded-lg disabled:opacity-50" style={{ backgroundColor: 'var(--primary)' }}>
                          {saving ? 'Saving...' : 'Save'}
                        </button>
                        <button onClick={() => setEditProduct(null)} className="px-3 py-1.5 text-xs font-medium rounded-lg border" style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>Cancel</button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border" style={{ borderColor: 'var(--border)', backgroundColor: '#f9fafb' }}>
                        {row.product.image ? <img src={row.product.image.startsWith('http') ? row.product.image : SITE_URL + row.product.image} alt="" className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center text-sm font-bold" style={{ color: '#9ca3af' }}>{row.product.name.charAt(0)}</div>}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>{row.product.name}</p>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          {row.product.composition && <span className="text-xs truncate max-w-[200px]" style={{ color: 'var(--muted-foreground)' }}>{row.product.composition}</span>}
                          {row.product.packing && <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{row.product.packing}</span>}
                          {row.batches.length > 0 && <span className="text-xs font-medium px-1.5 py-0.5 rounded" style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 85%)', color: 'var(--primary)' }}>{row.batches.length} batch{row.batches.length !== 1 ? 'es' : ''}</span>}
                          {row.totalFiles > 0 && <span className="text-xs font-medium px-1.5 py-0.5 rounded" style={{ backgroundColor: 'color-mix(in srgb, #16a34a, transparent 85%)', color: '#16a34a' }}>{row.totalFiles} PDF{row.totalFiles !== 1 ? 's' : ''}</span>}
                          {row.batches.length === 0 && <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>No batches</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-3">
                      {can('products:write') && (
                        <button onClick={() => startEditProduct(row.product)} title="Edit product"
                          className="p-2 rounded-lg transition-colors hover:bg-gray-100" style={{ color: 'var(--primary)' }}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                        </button>
                      )}
                      {can('products:write') && (
                        <button onClick={() => { setAddFor(addFor === row.product.id ? null : row.product.id); setNewForm({ batchNumber: '', expDate: '', hsn: '', mrp: '', notes: '' }) }} title="Add batch"
                          className="p-2 rounded-lg transition-colors hover:bg-gray-100" style={{ color: '#16a34a' }}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Add Batch Form */}
              {addFor === row.product.id && (
                <div className="border-t p-4" style={{ borderColor: 'var(--border)', backgroundColor: '#fafbfc' }}>
                  <h4 className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--muted-foreground)' }}>Add Batch</h4>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-2">
                    <input value={newForm.batchNumber} onChange={e => setNewForm(p => ({ ...p, batchNumber: e.target.value }))} placeholder="Batch *" autoFocus
                      className={ic()} style={is()} onFocus={of} onBlur={ob} />
                    <input value={newForm.expDate} onChange={e => setNewForm(p => ({ ...p, expDate: e.target.value }))} placeholder="Exp"
                      className={ic()} style={is()} onFocus={of} onBlur={ob} />
                    <input value={newForm.hsn} onChange={e => setNewForm(p => ({ ...p, hsn: e.target.value }))} placeholder="HSN"
                      className={ic()} style={is()} onFocus={of} onBlur={ob} />
                    <input value={newForm.mrp} onChange={e => setNewForm(p => ({ ...p, mrp: e.target.value }))} placeholder="MRP"
                      className={ic()} style={is()} onFocus={of} onBlur={ob} />
                    <input value={newForm.notes} onChange={e => setNewForm(p => ({ ...p, notes: e.target.value }))} placeholder="Notes"
                      className={ic()} style={is()} onFocus={of} onBlur={ob} />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => addBatch(row.product.id)} disabled={saving || !newForm.batchNumber.trim()}
                      className="px-3 py-1.5 text-xs font-medium text-white rounded-lg disabled:opacity-50" style={{ backgroundColor: 'var(--primary)' }}>
                      {saving ? 'Adding...' : 'Add'}
                    </button>
                    <button onClick={() => setAddFor(null)} className="px-3 py-1.5 text-xs font-medium rounded-lg border" style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>Cancel</button>
                  </div>
                </div>
              )}

              {/* Batch Rows */}
              {row.batches.length > 0 && (
                <div className="border-t divide-y" style={{ borderColor: 'var(--border)' }}>
                  {row.batches.map(b => (
                    <div key={b.id}>
                      {editBatch === b.id ? (
                        <div className="px-4 py-3" style={{ backgroundColor: '#fafbfc' }}>
                          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-2">
                            <input value={bForm.batchNumber} onChange={e => setBForm(p => ({ ...p, batchNumber: e.target.value }))} placeholder="Batch"
                              className={ic()} style={is()} onFocus={of} onBlur={ob} />
                            <input value={bForm.expDate} onChange={e => setBForm(p => ({ ...p, expDate: e.target.value }))} placeholder="Exp"
                              className={ic()} style={is()} onFocus={of} onBlur={ob} />
                            <input value={bForm.hsn} onChange={e => setBForm(p => ({ ...p, hsn: e.target.value }))} placeholder="HSN"
                              className={ic()} style={is()} onFocus={of} onBlur={ob} />
                            <input value={bForm.mrp} onChange={e => setBForm(p => ({ ...p, mrp: e.target.value }))} placeholder="MRP"
                              className={ic()} style={is()} onFocus={of} onBlur={ob} />
                            <input value={bForm.notes} onChange={e => setBForm(p => ({ ...p, notes: e.target.value }))} placeholder="Notes"
                              className={ic()} style={is()} onFocus={of} onBlur={ob} />
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => saveBatch(b.id)} disabled={saving} className="px-3 py-1.5 text-xs font-medium text-white rounded-lg disabled:opacity-50" style={{ backgroundColor: 'var(--primary)' }}>
                              {saving ? 'Saving...' : 'Save'}
                            </button>
                            <button onClick={() => setEditBatch(null)} className="px-3 py-1.5 text-xs font-medium rounded-lg border" style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <div className="px-4 py-2.5 flex items-center gap-3 hover:bg-gray-50/50 transition-colors" onClick={() => toggleFiles(b.id)}>
                          <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold shrink-0" style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 85%)', color: 'var(--primary)' }}>{b.batchNumber}</span>
                          <span className="text-xs shrink-0" style={{ color: b.expDate ? 'var(--foreground)' : '#ccc' }}>{b.expDate || '—'}</span>
                          <span className="text-xs shrink-0" style={{ color: b.hsn ? 'var(--foreground)' : '#ccc' }}>{b.hsn || '—'}</span>
                          <span className="text-xs font-medium shrink-0" style={{ color: b.mrp ? 'var(--foreground)' : '#ccc' }}>{b.mrp ? `₹${b.mrp}` : '—'}</span>
                          <span className="text-xs shrink-0" style={{ color: 'var(--muted-foreground)' }}>{b.files.length} PDF{b.files.length !== 1 ? 's' : ''}</span>
                          <span className="flex-1" />
                          <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                            <label className="p-1.5 rounded cursor-pointer transition-colors hover:bg-gray-100" style={{ color: 'var(--primary)' }} title="Upload PDF">
                              {uploading === b.id ? <span className="text-xs">...</span> :
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>}
                              <input type="file" accept=".pdf,application/pdf" multiple className="hidden" onChange={e => uploadFiles(b.id, e)} disabled={uploading === b.id}
                                ref={el => { if (el) fileRefs.current.set(b.id, el) }} />
                            </label>
                            {can('products:write') && (
                              <button onClick={() => startEditBatch(b)} className="p-1.5 rounded transition-colors hover:bg-gray-100" style={{ color: 'var(--primary)' }} title="Edit batch">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                              </button>
                            )}
                            {can('products:write') && (
                              <button onClick={() => duplicateBatch(b)} disabled={saving} className="p-1.5 rounded transition-colors hover:bg-gray-100 disabled:opacity-50" style={{ color: 'var(--primary)' }} title="Duplicate">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                              </button>
                            )}
                            {can('products:delete') && (
                              <button onClick={() => deleteBatch(b.id)} className="p-1.5 rounded transition-colors hover:bg-gray-100" style={{ color: 'var(--destructive)' }} title="Delete">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                              </button>
                            )}
                          </div>
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"
                            style={{ color: '#ccc', transform: expandFiles.has(b.id) ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>
                            <path d="m6 9 6 6 6-6"/>
                          </svg>
                        </div>
                      )}

                      {/* Expanded PDF Files */}
                      {expandFiles.has(b.id) && editBatch !== b.id && b.files.length > 0 && (
                        <div className="px-4 pb-3 pl-10 space-y-1">
                          {b.files.map(f => (
                            <div key={f.id} className="flex items-center gap-2 py-1.5 px-2 rounded hover:bg-gray-50 transition-colors group">
                              <div className="w-7 h-7 rounded flex items-center justify-center shrink-0" style={{ backgroundColor: '#fef2f2' }}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>
                                </svg>
                              </div>
                              <a href={f.fileUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-medium hover:underline truncate min-w-0" style={{ color: 'var(--foreground)' }}>{f.originalName}</a>
                              <span className="text-xs shrink-0" style={{ color: '#ccc' }}>{fmtSize(f.fileSize)}</span>
                              <span className="flex-1" />
                              {can('products:delete') && (
                                <button onClick={() => deleteFile(b.id, f.id)} className="p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gray-100" style={{ color: 'var(--destructive)' }} title="Delete">
                                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
