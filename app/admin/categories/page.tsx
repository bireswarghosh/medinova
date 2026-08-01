'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePermissions } from '../usePermissions'

interface Category { id: number; name: string; slug: string; type: string; _count: { products: number } }

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [deleting, setDeleting] = useState(false)
  const { can } = usePermissions()

  async function load() { setLoading(true); const r = await fetch('/api/categories'); setCategories(await r.json()); setLoading(false) }
  useEffect(() => { load() }, [])

  async function remove(id: number) { if (confirm('Delete this category?')) { await fetch(`/api/categories/${id}`, { method: 'DELETE' }); load() } }

  function toggleSelect(id: number) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  function toggleSelectAll() {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filtered.map(c => c.id)))
    }
  }

  async function deleteSelected() {
    if (selectedIds.size === 0) return
    if (!confirm(`Delete ${selectedIds.size} categor${selectedIds.size > 1 ? 'ies' : 'y'}?`)) return
    setDeleting(true)
    const r = await fetch('/api/categories/batch-delete', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: Array.from(selectedIds) }),
    })
    if (r.ok) {
      setSelectedIds(new Set())
      load()
    } else {
      alert('Failed to delete some categories')
    }
    setDeleting(false)
  }

  const filtered = filter === 'all' ? categories : categories.filter(c => c.type === filter)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Categories</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
            {categories.length} categories{selectedIds.size > 0 && ` — ${selectedIds.size} selected`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && can('categories:delete') && (
            <button onClick={deleteSelected} disabled={deleting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150"
              style={{ borderColor: 'var(--destructive)', color: 'var(--destructive)', backgroundColor: 'color-mix(in srgb, var(--destructive), transparent 92%)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              {deleting ? 'Deleting...' : `Delete (${selectedIds.size})`}
            </button>
          )}
          {can('categories:read') && (
            <button onClick={() => window.open(`/api/categories/export?type=${filter}`, '_blank')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150 hover:bg-gray-50"
              style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
              Export CSV
            </button>
          )}
          {can('categories:write') && (
            <Link href="/admin/categories/import"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150 hover:bg-gray-50"
              style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
              Import CSV
            </Link>
          )}
          {can('categories:write') && (
            <Link href="/admin/categories/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg transition-all duration-150 hover:opacity-90"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
              Add Category
            </Link>
          )}
        </div>
      </div>
      <div className="mb-4 flex items-center gap-3 flex-wrap">
        {['all', 'dosage_form', 'therapy_wise'].map(t => (
          <button key={t} onClick={() => setFilter(t)}
            className="px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150"
            style={{
              backgroundColor: filter === t ? 'var(--primary)' : 'white',
              color: filter === t ? 'white' : 'var(--secondary-foreground)',
              border: filter === t ? 'none' : '1px solid var(--border)',
            }}
          >
            {t.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
              <thead>
                <tr style={{ backgroundColor: 'var(--secondary)', color: 'var(--secondary-foreground)' }}>
                  <th className="text-left p-3 w-10">
                    <input type="checkbox"
                      checked={selectedIds.size === filtered.length && filtered.length > 0}
                      onChange={toggleSelectAll}
                      style={{ accentColor: 'var(--primary)', cursor: 'pointer', width: 16, height: 16 }}
                    />
                  </th>
                  <th className="text-left p-3 font-medium">Name</th>
                  <th className="text-left p-3 font-medium">Type</th>
                  <th className="text-left p-3 font-medium">Slug</th>
                  <th className="text-center p-3 font-medium">Products</th>
                  <th className="text-right p-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="p-8 text-center" style={{ color: 'var(--muted-foreground)' }}>Loading...</td></tr>
                ) : filtered.map(c => (
                  <tr key={c.id} className="border-t transition-colors hover:bg-gray-50/50" style={{ borderColor: 'var(--border)' }}>
                    <td className="p-3">
                      <input type="checkbox"
                        checked={selectedIds.has(c.id)}
                        onChange={() => toggleSelect(c.id)}
                        style={{ accentColor: 'var(--primary)', cursor: 'pointer', width: 16, height: 16 }}
                      />
                    </td>
                    <td className="p-3 font-medium" style={{ color: 'var(--foreground)' }}>
                      <Link href={c.type === 'dosage_form' ? `/admin/products?dosageFormId=${c.id}` : `/admin/products?therapyWiseId=${c.id}`} className="hover:underline" style={{ color: 'inherit', textDecoration: 'none' }}>
                        {c.name}
                      </Link>
                    </td>
                    <td className="p-3">
                      <span className="inline-block px-2 py-0.5 rounded text-xs font-medium" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-foreground)' }}>
                        {c.type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-3" style={{ color: 'var(--muted-foreground)' }}>{c.slug}</td>
                    <td className="p-3 text-center">
                      <Link href={c.type === 'dosage_form' ? `/admin/products?dosageFormId=${c.id}` : `/admin/products?therapyWiseId=${c.id}`} className="inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-medium hover:ring-2 hover:ring-offset-1 transition-all" style={{ backgroundColor: c._count.products > 0 ? 'color-mix(in srgb, var(--primary), transparent 85%)' : 'var(--accent)', color: c._count.products > 0 ? 'var(--primary)' : 'var(--accent-foreground)', textDecoration: 'none' }}>
                        {c._count.products}
                      </Link>
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      {can('categories:write') && (
                        <Link href={`/admin/categories/${c.id}`} className="text-sm font-medium mr-3 transition-colors hover:underline"
                          style={{ color: 'var(--primary)' }}>Edit</Link>
                      )}
                      {can('categories:delete') && (
                        <button onClick={() => remove(c.id)} className="text-sm font-medium transition-colors hover:underline"
                          style={{ color: 'var(--destructive)' }}>Delete</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }
