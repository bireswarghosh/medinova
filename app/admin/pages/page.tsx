'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePermissions } from '../usePermissions'

interface Page { id: number; title: string; slug: string; metaTitle: string; metaDesc: string; isActive: boolean }

export default function PagesPage() {
  const [pages, setPages] = useState<Page[]>([])
  const [loading, setLoading] = useState(true)
  const { can } = usePermissions()

  async function load() {
    setLoading(true)
    const r = await fetch('/api/pages')
    if (!r.ok) { setPages([]); setLoading(false); return }
    const d = await r.json()
    setPages(Array.isArray(d) ? d : [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function remove(id: number) {
    if (confirm('Delete this page?')) {
      await fetch(`/api/pages/${id}`, { method: 'DELETE' })
      load()
    }
  }

  async function duplicate(id: number) {
    const res = await fetch('/api/pages/duplicate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (res.ok) load()
    else alert('Failed to duplicate page')
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Pages</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>{pages.length} static pages</p>
        </div>
        {can('pages:write') && (
          <Link href="/admin/pages/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg transition-all duration-150 hover:opacity-90"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
            Add Page
          </Link>
        )}
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: 'var(--secondary)', color: 'var(--secondary-foreground)' }}>
                <th className="text-left p-3 font-medium">Title</th>
                <th className="text-left p-3 font-medium">Slug</th>
                <th className="text-left p-3 font-medium">SEO Title</th>
                <th className="text-center p-3 font-medium">Active</th>
                <th className="text-right p-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center" style={{ color: 'var(--muted-foreground)' }}>Loading...</td></tr>
              ) : pages.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center" style={{ color: 'var(--muted-foreground)' }}>No pages yet</td></tr>
              ) : pages.map(p => (
                <tr key={p.id} className="border-t transition-colors hover:bg-gray-50/50" style={{ borderColor: 'var(--border)' }}>
                  <td className="p-3 font-medium" style={{ color: 'var(--foreground)' }}>{p.title}</td>
                  <td className="p-3" style={{ color: 'var(--muted-foreground)' }}>{p.slug}</td>
                  <td className="p-3 max-w-[200px] truncate" style={{ color: 'var(--muted-foreground)' }}>{p.metaTitle || '—'}</td>
                  <td className="p-3 text-center">
                    {p.isActive
                      ? <span className="inline-block px-2 py-0.5 rounded text-xs font-medium" style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 85%)', color: 'var(--primary)' }}>Active</span>
                      : <span className="inline-block px-2 py-0.5 rounded text-xs" style={{ backgroundColor: 'var(--secondary)', color: 'var(--muted-foreground)' }}>Inactive</span>
                    }
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    {can('pages:write') && (
                    <a href={`/admin/editor/${p.slug}?type=page`} className="text-sm font-medium mr-3 transition-colors hover:underline"
                      style={{ color: '#00d4ff' }}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline -mt-0.5 mr-0.5"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                      Live
                    </a>
                    )}
                    <a href={`${process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'}/${p.slug}`} target="_blank" className="text-sm font-medium mr-3 transition-colors hover:underline"
                      style={{ color: 'var(--muted-foreground)' }}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline -mt-0.5 mr-0.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                    </a>
                    {can('pages:write') && (
                      <Link href={`/admin/pages/${p.id}`} className="text-sm font-medium mr-3 transition-colors hover:underline"
                        style={{ color: 'var(--primary)' }}>Edit</Link>
                    )}
                    {can('pages:write') && (
                      <button onClick={() => duplicate(p.id)} className="text-sm font-medium mr-3 transition-colors hover:underline"
                        style={{ color: 'var(--primary)' }}>Duplicate</button>
                    )}
                    {can('pages:delete') && (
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
    </div>
  )
}
