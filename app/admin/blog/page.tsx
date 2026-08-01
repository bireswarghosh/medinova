'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

interface BlogPost { id: number; title: string; slug: string; author: string; category: string; isPublished: boolean; metaTitle: string; views: number; createdAt: string }

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [permissions, setPermissions] = useState<string[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [deleting, setDeleting] = useState(false)

  function can(perm: string) {
    if (permissions.includes('*')) return true
    return permissions.includes(perm)
  }

  async function load() {
    setLoading(true)
    const r = await fetch('/api/blog')
    if (!r.ok) { setPosts([]); setLoading(false); return }
    const d = await r.json()
    setPosts(Array.isArray(d) ? d : [])
    setLoading(false)
  }
  useEffect(() => {
    Promise.all([
      load(),
      fetch('/api/auth/me').then(r => r.ok ? r.json() : null).then(d => { if (d?.permissions) setPermissions(d.permissions) }),
    ])
  }, [])

  async function togglePublish(id: number, current: boolean) {
    await fetch(`/api/blog/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublished: !current }),
    })
    load()
  }

  async function remove(id: number) {
    if (confirm('Delete this blog post?')) {
      await fetch(`/api/blog/${id}`, { method: 'DELETE' })
      load()
    }
  }

  async function duplicate(id: number) {
    const res = await fetch('/api/blog/duplicate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (res.ok) load()
    else alert('Failed to duplicate post')
  }

  function toggleSelect(id: number) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  function toggleSelectAll() {
    if (selectedIds.size === posts.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(posts.map(p => p.id)))
    }
  }

  async function deleteSelected() {
    if (selectedIds.size === 0) return
    if (!confirm(`Delete ${selectedIds.size} post${selectedIds.size > 1 ? 's' : ''}?`)) return
    setDeleting(true)
    const r = await fetch('/api/blog/batch-delete', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: Array.from(selectedIds) }),
    })
    if (r.ok) {
      setSelectedIds(new Set())
      load()
    } else {
      alert('Failed to delete some posts')
    }
    setDeleting(false)
  }

  function formatDate(d: string) {
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Blog Posts</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
            {posts.length} posts total
            {selectedIds.size > 0 && ` — ${selectedIds.size} selected`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && can('blog:delete') && (
            <button onClick={deleteSelected} disabled={deleting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150"
              style={{ borderColor: 'var(--destructive)', color: 'var(--destructive)', backgroundColor: 'color-mix(in srgb, var(--destructive), transparent 92%)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              {deleting ? 'Deleting...' : `Delete (${selectedIds.size})`}
            </button>
          )}
          {can('blog:write') && (
          <Link href="/admin/blog/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg transition-all duration-150 hover:opacity-90"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
            Add Post
          </Link>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>Loading...</div>
      ) : posts.length === 0 ? (
        <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>No blog posts yet</div>
      ) : (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ backgroundColor: 'var(--secondary)', color: 'var(--secondary-foreground)' }}>
                  <th className="text-left p-3 w-10">
                    {can('blog:delete') && (
                    <input type="checkbox"
                      checked={selectedIds.size === posts.length && posts.length > 0}
                      onChange={toggleSelectAll}
                      style={{ accentColor: 'var(--primary)', cursor: 'pointer', width: 16, height: 16 }}
                    />
                    )}
                  </th>
                  <th className="text-left p-3 font-medium">Title</th>
                  <th className="text-left p-3 font-medium">Author</th>
                  <th className="text-left p-3 font-medium">Category</th>
                  <th className="text-center p-3 font-medium">Status</th>
                  <th className="text-left p-3 font-medium">SEO Title</th>
                  <th className="text-right p-3 font-medium">Views</th>
                  <th className="text-left p-3 font-medium">Date</th>
                  <th className="text-right p-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {posts.map(p => (
                  <tr key={p.id} className="border-t transition-colors hover:bg-gray-50/50" style={{ borderColor: 'var(--border)' }}>
                    <td className="p-3">
                      {can('blog:delete') && (
                      <input type="checkbox"
                        checked={selectedIds.has(p.id)}
                        onChange={() => toggleSelect(p.id)}
                        style={{ accentColor: 'var(--primary)', cursor: 'pointer', width: 16, height: 16 }}
                      />
                      )}
                    </td>
                    <td className="p-3 font-medium max-w-[200px] truncate" style={{ color: 'var(--foreground)' }}>{p.title}</td>
                    <td className="p-3" style={{ color: 'var(--muted-foreground)' }}>{p.author}</td>
                    <td className="p-3">
                      <span className="inline-block px-2 py-0.5 rounded text-xs font-medium" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-foreground)' }}>{p.category}</span>
                    </td>
                    <td className="p-3 text-center">
                      <button onClick={() => togglePublish(p.id, p.isPublished)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer"
                        style={{
                          backgroundColor: p.isPublished ? 'color-mix(in srgb, #16a34a, transparent 85%)' : 'color-mix(in srgb, #eab308, transparent 85%)',
                          color: p.isPublished ? '#16a34a' : '#ca8a04',
                        }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.isPublished ? '#16a34a' : '#ca8a04' }} />
                        {p.isPublished ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="p-3 max-w-[160px] truncate" style={{ color: 'var(--muted-foreground)' }}>{p.metaTitle || '—'}</td>
                    <td className="p-3 text-right" style={{ color: 'var(--muted-foreground)' }}>{p.views}</td>
                    <td className="p-3" style={{ color: 'var(--muted-foreground)' }}>{formatDate(p.createdAt)}</td>
                    <td className="p-3 text-right whitespace-nowrap">
                      {can('blog:write') && (
                      <a href={`/admin/editor/${p.slug}?type=blog`} className="text-sm font-medium mr-3 transition-colors hover:underline"
                        style={{ color: '#00d4ff' }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline -mt-0.5 mr-0.5"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                        Live
                      </a>
                      )}
                      <a href={`/${p.slug}`} target="_blank" className="text-sm font-medium mr-3 transition-colors hover:underline"
                        style={{ color: 'var(--muted-foreground)' }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline -mt-0.5 mr-0.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                        Preview
                      </a>
                      {can('blog:write') && (
                      <>
                      <Link href={`/admin/blog/${p.id}`} className="text-sm font-medium mr-3 transition-colors hover:underline"
                        style={{ color: 'var(--primary)' }}>Edit</Link>
                      <button onClick={() => duplicate(p.id)} className="text-sm font-medium mr-3 transition-colors hover:underline"
                        style={{ color: 'var(--primary)' }}>Duplicate</button>
                      </>
                      )}
                      {can('blog:delete') && (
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
      )}
    </div>
  )
}
