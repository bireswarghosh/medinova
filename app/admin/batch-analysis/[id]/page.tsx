'use client'
import { useEffect, useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { usePermissions } from '../../usePermissions'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'

interface Product { id: number; name: string; slug: string; image: string; composition: string; packing: string; description: string }
interface BatchFile { id: number; fileName: string; originalName: string; fileUrl: string; fileSize: number; mimeType: string; createdAt: string }
interface BatchAnalysis { id: number; productId: number; batchNumber: string; expDate: string; hsn: string; mrp: string; notes: string; isActive: boolean; createdAt: string; files: BatchFile[] }

export default function BatchAnalysisEdit() {
  const router = useRouter()
  const params = useParams()
  const { can } = usePermissions()

  const [product, setProduct] = useState<Product | null>(null)
  const [productForm, setProductForm] = useState({ name: '', composition: '', packing: '', image: '' })
  const [editProduct, setEditProduct] = useState(false)
  const [savingProduct, setSavingProduct] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)

  const [batches, setBatches] = useState<BatchAnalysis[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<number | null>(null)
  const [showAddBatch, setShowAddBatch] = useState(false)
  const [expandedBatches, setExpandedBatches] = useState<Set<number>>(new Set())
  const [editingBatch, setEditingBatch] = useState<number | null>(null)
  const [editForm, setEditForm] = useState({ batchNumber: '', expDate: '', hsn: '', mrp: '', notes: '' })
  const fileInputRefs = useRef<Map<number, HTMLInputElement>>(new Map())
  const [newBatch, setNewBatch] = useState({ batchNumber: '', expDate: '', hsn: '', mrp: '', notes: '' })

  useEffect(() => {
    Promise.all([
      fetch(`/api/products/${params.id}`).then(r => r.json()),
      fetch('/api/batch-analysis').then(r => r.json()),
    ]).then(([p, allAnalyses]) => {
      setProduct(p)
      setProductForm({ name: p.name, composition: p.composition || '', packing: p.packing || '', image: p.image || '' })
      const productBatches = allAnalyses.filter((a: BatchAnalysis) => a.productId === Number(params.id))
      setBatches(productBatches)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [params.id])

  async function saveProduct() {
    setSavingProduct(true)
    const res = await fetch(`/api/products/${params.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productForm),
    })
    if (res.ok) {
      const updated = await res.json()
      setProduct(updated)
      setEditProduct(false)
    }
    setSavingProduct(false)
  }

  async function uploadProductImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingImage(true)
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    const data = await res.json()
    if (res.ok) {
      setProductForm(p => ({ ...p, image: data.url }))
      await fetch(`/api/products/${params.id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: data.url }),
      })
      setProduct(p => p ? { ...p, image: data.url } : p)
    }
    setUploadingImage(false)
  }

  function toggleExpand(id: number) {
    setExpandedBatches(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n })
  }

  async function addBatch() {
    if (!newBatch.batchNumber.trim()) return
    setSaving(true)
    const res = await fetch('/api/batch-analysis', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: params.id, ...newBatch }),
    })
    if (res.ok) {
      const batch = await res.json()
      setBatches(prev => [batch, ...prev])
      setNewBatch({ batchNumber: '', expDate: '', hsn: '', mrp: '', notes: '' })
      setShowAddBatch(false)
    }
    setSaving(false)
  }

  function startEdit(batch: BatchAnalysis) {
    setEditingBatch(batch.id)
    setEditForm({ batchNumber: batch.batchNumber, expDate: batch.expDate, hsn: batch.hsn, mrp: batch.mrp, notes: batch.notes })
  }

  async function saveEdit(id: number) {
    setSaving(true)
    const res = await fetch(`/api/batch-analysis/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editForm),
    })
    if (res.ok) {
      const updated = await res.json()
      setBatches(prev => prev.map(b => b.id === id ? { ...b, ...updated } : b))
      setEditingBatch(null)
    }
    setSaving(false)
  }

  async function deleteBatch(id: number) {
    if (!confirm('Delete this batch and all its files?')) return
    const res = await fetch(`/api/batch-analysis/${id}`, { method: 'DELETE' })
    if (res.ok) setBatches(prev => prev.filter(b => b.id !== id))
  }

  async function duplicateBatch(batch: BatchAnalysis) {
    setSaving(true)
    const res = await fetch('/api/batch-analysis', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: params.id, batchNumber: batch.batchNumber + ' (Copy)', expDate: batch.expDate, hsn: batch.hsn, mrp: batch.mrp, notes: batch.notes }),
    })
    if (res.ok) { const n = await res.json(); setBatches(prev => [n, ...prev]) }
    setSaving(false)
  }

  async function uploadFiles(batchId: number, e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(batchId)
    const fd = new FormData()
    for (let i = 0; i < files.length; i++) fd.append('files', files[i])
    const res = await fetch(`/api/batch-analysis/${batchId}/files`, { method: 'POST', body: fd })
    if (res.ok) {
      const newFiles = await res.json()
      setBatches(prev => prev.map(b => b.id === batchId ? { ...b, files: [...b.files, ...newFiles] } : b))
    }
    setUploading(null)
    e.target.value = ''
  }

  async function deleteFile(batchId: number, fileId: number) {
    if (!confirm('Delete this file?')) return
    const res = await fetch(`/api/batch-analysis/${batchId}/files`, {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fileId }),
    })
    if (res.ok) setBatches(prev => prev.map(b => b.id === batchId ? { ...b, files: b.files.filter(f => f.id !== fileId) } : b))
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  function ic() { return 'w-full px-3 py-2 rounded-lg border text-sm outline-none transition-all' }
  function is() { return { borderColor: 'var(--input)' } }
  function of(e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }
  function ob(e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }

  if (loading) return <p className="text-gray-500">Loading...</p>
  if (!product) return <p className="text-gray-500">Product not found</p>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/admin/batch-analysis" className="text-sm hover:underline" style={{ color: 'var(--muted-foreground)' }}>Batch Analysis</Link>
            <span style={{ color: 'var(--muted-foreground)' }}>/</span>
            <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>{product.name}</span>
          </div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Batch Analysis</h1>
        </div>
        {can('products:write') && (
          <button onClick={() => setShowAddBatch(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg transition-all duration-150 hover:opacity-90"
            style={{ backgroundColor: 'var(--primary)' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
            Add Batch
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-5 mb-5" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>Product Information</h3>
          {can('products:write') && !editProduct && (
            <button onClick={() => setEditProduct(true)} className="text-sm font-medium transition-colors hover:underline" style={{ color: 'var(--primary)' }}>
              Edit Product
            </button>
          )}
        </div>

        <div className="flex items-start gap-5">
          <div className="shrink-0">
            <div className="w-20 h-20 rounded-xl overflow-hidden border mb-2" style={{ borderColor: 'var(--border)', backgroundColor: '#f9fafb' }}>
              {(editProduct ? productForm.image : product.image) ? (
                <img src={(editProduct ? productForm.image : product.image).startsWith('http') ? (editProduct ? productForm.image : product.image) : SITE_URL + (editProduct ? productForm.image : product.image)}
                  alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xl font-bold" style={{ color: 'var(--muted-foreground)' }}>
                  {product.name.charAt(0)}
                </div>
              )}
            </div>
            {editProduct && (
              <label className="block text-center text-xs font-medium cursor-pointer transition-colors hover:underline"
                style={{ color: 'var(--primary)' }}>
                {uploadingImage ? 'Uploading...' : 'Change Image'}
                <input type="file" accept="image/*" className="hidden" onChange={uploadProductImage} disabled={uploadingImage} />
              </label>
            )}
          </div>

          <div className="flex-1 min-w-0">
            {editProduct ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Product Name *</label>
                    <input value={productForm.name} onChange={e => setProductForm(p => ({ ...p, name: e.target.value }))}
                      className={ic()} style={is()} onFocus={of} onBlur={ob} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Packing</label>
                    <input value={productForm.packing} onChange={e => setProductForm(p => ({ ...p, packing: e.target.value }))}
                      className={ic()} style={is()} onFocus={of} onBlur={ob} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Composition</label>
                  <input value={productForm.composition} onChange={e => setProductForm(p => ({ ...p, composition: e.target.value }))}
                    className={ic()} style={is()} onFocus={of} onBlur={ob} />
                </div>
                <div className="flex gap-2">
                  <button onClick={saveProduct} disabled={savingProduct || !productForm.name.trim()}
                    className="px-4 py-2 text-sm font-medium text-white rounded-lg transition-all disabled:opacity-50"
                    style={{ backgroundColor: 'var(--primary)' }}>
                    {savingProduct ? 'Saving...' : 'Save Product'}
                  </button>
                  <button onClick={() => { setEditProduct(false); setProductForm({ name: product.name, composition: product.composition || '', packing: product.packing || '', image: product.image || '' }) }}
                    className="px-4 py-2 text-sm font-medium rounded-lg border transition-all"
                    style={{ borderColor: 'var(--border)', color: 'var(--secondary-foreground)' }}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <h2 className="text-lg font-semibold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>{product.name}</h2>
                <div className="flex items-center gap-4 mt-1 flex-wrap">
                  {product.composition && <span className="text-sm" style={{ color: 'var(--muted-foreground)' }}>{product.composition}</span>}
                  {product.packing && <span className="text-sm" style={{ color: 'var(--muted-foreground)' }}>{product.packing}</span>}
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 85%)', color: 'var(--primary)' }}>
                    {batches.length} batch{batches.length !== 1 ? 'es' : ''} &middot; {batches.reduce((s, b) => s + b.files.length, 0)} PDFs
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showAddBatch && (
        <div className="bg-white rounded-xl border shadow-sm p-5 mb-5" style={{ borderColor: 'var(--border)' }}>
          <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--foreground)' }}>New Batch</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Batch Number *</label>
              <input value={newBatch.batchNumber} onChange={e => setNewBatch(p => ({ ...p, batchNumber: e.target.value }))} placeholder="e.g. BN-2024-001"
                className={ic()} style={is()} onFocus={of} onBlur={ob} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Exp Date</label>
              <input value={newBatch.expDate} onChange={e => setNewBatch(p => ({ ...p, expDate: e.target.value }))} placeholder="e.g. 12/2025"
                className={ic()} style={is()} onFocus={of} onBlur={ob} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>HSN Code</label>
              <input value={newBatch.hsn} onChange={e => setNewBatch(p => ({ ...p, hsn: e.target.value }))} placeholder="e.g. 3004"
                className={ic()} style={is()} onFocus={of} onBlur={ob} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>M.R.P (₹)</label>
              <input value={newBatch.mrp} onChange={e => setNewBatch(p => ({ ...p, mrp: e.target.value }))} placeholder="e.g. 125.00"
                className={ic()} style={is()} onFocus={of} onBlur={ob} />
            </div>
            <div className="md:col-span-2 lg:col-span-1">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Notes</label>
              <input value={newBatch.notes} onChange={e => setNewBatch(p => ({ ...p, notes: e.target.value }))} placeholder="Optional notes"
                className={ic()} style={is()} onFocus={of} onBlur={ob} />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={addBatch} disabled={saving || !newBatch.batchNumber.trim()}
              className="px-4 py-2 text-sm font-medium text-white rounded-lg transition-all disabled:opacity-50"
              style={{ backgroundColor: 'var(--primary)' }}>
              {saving ? 'Adding...' : 'Add Batch'}
            </button>
            <button onClick={() => { setShowAddBatch(false); setNewBatch({ batchNumber: '', expDate: '', hsn: '', mrp: '', notes: '' }) }}
              className="px-4 py-2 text-sm font-medium rounded-lg border transition-all"
              style={{ borderColor: 'var(--border)', color: 'var(--secondary-foreground)' }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {batches.length === 0 ? (
        <div className="bg-white rounded-xl border shadow-sm p-12 text-center" style={{ borderColor: 'var(--border)' }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--muted-foreground)', margin: '0 auto 16px' }}>
            <path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/>
            <path d="M8.5 2h7"/><path d="M7 16.5h10"/>
          </svg>
          <h3 className="text-lg font-semibold mb-1" style={{ color: 'var(--foreground)' }}>No Batches Yet</h3>
          <p className="text-sm mb-4" style={{ color: 'var(--muted-foreground)' }}>Add a batch to start uploading analysis PDFs</p>
          {can('products:write') && (
            <button onClick={() => setShowAddBatch(true)} className="px-4 py-2 text-sm font-medium text-white rounded-lg" style={{ backgroundColor: 'var(--primary)' }}>
              Add First Batch
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {batches.map(batch => (
            <div key={batch.id} className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center justify-between p-4 cursor-pointer select-none hover:bg-gray-50/50 transition-colors"
                onClick={() => editingBatch !== batch.id && toggleExpand(batch.id)}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                    style={{ backgroundColor: batch.files.length > 0 ? 'var(--primary)' : '#d1d5db' }}>
                    {batch.files.length}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>{batch.batchNumber}</h3>
                    <div className="flex items-center gap-3 mt-0.5">
                      {batch.expDate && <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Exp: {batch.expDate}</span>}
                      {batch.hsn && <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>HSN: {batch.hsn}</span>}
                      {batch.mrp && <span className="text-xs font-medium" style={{ color: 'var(--foreground)' }}>MRP: ₹{batch.mrp}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {can('products:write') && (
                    <button onClick={e => { e.stopPropagation(); startEdit(batch) }}
                      className="px-2 py-1 text-xs font-medium rounded transition-colors hover:bg-gray-100"
                      style={{ color: 'var(--primary)' }}>
                      Edit
                    </button>
                  )}
                  <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
                    {batch.files.length} PDF{batch.files.length !== 1 ? 's' : ''}
                  </span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                    style={{ color: 'var(--muted-foreground)', transform: expandedBatches.has(batch.id) ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>
                    <path d="m6 9 6 6 6-6"/>
                  </svg>
                </div>
              </div>

              {editingBatch === batch.id && (
                <div className="border-t p-4" style={{ borderColor: 'var(--border)', backgroundColor: '#fafbfc' }}>
                  <h4 className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--muted-foreground)' }}>Edit Batch</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-3">
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Batch Number</label>
                      <input value={editForm.batchNumber} onChange={e => setEditForm(p => ({ ...p, batchNumber: e.target.value }))}
                        className={ic()} style={is()} onFocus={of} onBlur={ob} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Exp Date</label>
                      <input value={editForm.expDate} onChange={e => setEditForm(p => ({ ...p, expDate: e.target.value }))}
                        className={ic()} style={is()} onFocus={of} onBlur={ob} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>HSN Code</label>
                      <input value={editForm.hsn} onChange={e => setEditForm(p => ({ ...p, hsn: e.target.value }))}
                        className={ic()} style={is()} onFocus={of} onBlur={ob} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>M.R.P (₹)</label>
                      <input value={editForm.mrp} onChange={e => setEditForm(p => ({ ...p, mrp: e.target.value }))}
                        className={ic()} style={is()} onFocus={of} onBlur={ob} />
                    </div>
                    <div className="md:col-span-2 lg:col-span-1">
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Notes</label>
                      <input value={editForm.notes} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))}
                        className={ic()} style={is()} onFocus={of} onBlur={ob} />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => saveEdit(batch.id)} disabled={saving}
                      className="px-4 py-2 text-sm font-medium text-white rounded-lg transition-all disabled:opacity-50"
                      style={{ backgroundColor: 'var(--primary)' }}>
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button onClick={() => setEditingBatch(null)}
                      className="px-4 py-2 text-sm font-medium rounded-lg border transition-all"
                      style={{ borderColor: 'var(--border)', color: 'var(--secondary-foreground)' }}>
                      Cancel
                    </button>
                    {can('products:delete') && (
                      <button onClick={() => { deleteBatch(batch.id); setEditingBatch(null) }}
                        className="px-4 py-2 text-sm font-medium rounded-lg transition-all ml-auto"
                        style={{ color: 'var(--destructive)' }}>
                        Delete Batch
                      </button>
                    )}
                  </div>
                </div>
              )}

              {expandedBatches.has(batch.id) && editingBatch !== batch.id && (
                <div className="border-t p-4" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-2 mb-3">
                    {can('products:write') && (
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white rounded-lg cursor-pointer transition-all duration-150 hover:opacity-90"
                        style={{ backgroundColor: 'var(--primary)' }}>
                        {uploading === batch.id ? 'Uploading...' : 'Upload PDF'}
                        <input type="file" accept=".pdf,application/pdf" multiple className="hidden"
                          onChange={e => uploadFiles(batch.id, e)} disabled={uploading === batch.id}
                          ref={el => { if (el) fileInputRefs.current.set(batch.id, el) }} />
                      </label>
                    )}
                    {can('products:write') && (
                      <button onClick={() => duplicateBatch(batch)}
                        className="px-3 py-1.5 text-sm font-medium rounded-lg transition-all hover:bg-gray-100"
                        style={{ color: 'var(--primary)' }}>
                        Duplicate
                      </button>
                    )}
                    {can('products:delete') && (
                      <button onClick={() => deleteBatch(batch.id)}
                        className="px-3 py-1.5 text-sm font-medium rounded-lg transition-all"
                        style={{ color: 'var(--destructive)' }}>
                        Delete Batch
                      </button>
                    )}
                  </div>

                  {batch.files.length === 0 ? (
                    <p className="text-sm py-4 text-center" style={{ color: 'var(--muted-foreground)' }}>No PDF files uploaded yet</p>
                  ) : (
                    <div className="space-y-2">
                      {batch.files.map(file => (
                        <div key={file.id} className="flex items-center justify-between p-3 rounded-lg border transition-colors hover:bg-gray-50/50"
                          style={{ borderColor: 'var(--border)' }}>
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: '#fef2f2' }}>
                              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/>
                                <path d="M14 2v4a2 2 0 0 0 2 2h4"/>
                              </svg>
                            </div>
                            <div className="min-w-0">
                              <a href={file.fileUrl} target="_blank" rel="noopener noreferrer"
                                className="text-sm font-medium hover:underline truncate block" style={{ color: 'var(--foreground)' }}>
                                {file.originalName}
                              </a>
                              <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
                                {formatFileSize(file.fileSize)} &middot; {new Date(file.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 ml-3">
                            <a href={file.fileUrl} target="_blank" rel="noopener noreferrer"
                              className="p-1.5 rounded-lg transition-colors hover:bg-gray-100" style={{ color: 'var(--muted-foreground)' }} title="View PDF">
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>
                              </svg>
                            </a>
                            {can('products:delete') && (
                              <button onClick={() => deleteFile(batch.id, file.id)}
                                className="p-1.5 rounded-lg transition-colors hover:bg-gray-100" style={{ color: 'var(--destructive)' }} title="Delete file">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                                </svg>
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
