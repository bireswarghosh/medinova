'use client'
import { useEffect, useState, useCallback } from 'react'

interface AuditUser { id: number; name: string; email: string }
interface AuditLog { id: number; userId: number; user: AuditUser; action: string; entity: string; entityId: string; details: string; ip: string; createdAt: string }
interface AuditResponse { logs: AuditLog[]; total: number; page: number; limit: number; totalPages: number }

const ACTION_COLORS: Record<string, { bg: string; fg: string }> = {
  'user.create': { bg: 'rgba(34,197,94,0.1)', fg: '#16a34a' },
  'user.update': { bg: 'rgba(59,130,246,0.1)', fg: '#3b82f6' },
  'user.delete': { bg: 'rgba(239,68,68,0.1)', fg: '#ef4444' },
  'role.create': { bg: 'rgba(124,58,237,0.1)', fg: '#7c3aed' },
  'role.update': { bg: 'rgba(124,58,237,0.1)', fg: '#7c3aed' },
  'role.delete': { bg: 'rgba(239,68,68,0.1)', fg: '#ef4444' },
  'login': { bg: 'rgba(16,185,129,0.1)', fg: '#10b981' },
}

function getActionColor(action: string) {
  if (ACTION_COLORS[action]) return ACTION_COLORS[action]
  if (action.includes('create')) return { bg: 'rgba(34,197,94,0.08)', fg: '#16a34a' }
  if (action.includes('update')) return { bg: 'rgba(59,130,246,0.08)', fg: '#3b82f6' }
  if (action.includes('delete')) return { bg: 'rgba(239,68,68,0.08)', fg: '#ef4444' }
  return { bg: 'var(--muted)', fg: 'var(--muted-foreground)' }
}

export default function AuditPage() {
  const [data, setData] = useState<AuditResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({ action: '', entity: '', from: '', to: '' })

  const load = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '50' })
    if (filters.action) params.set('action', filters.action)
    if (filters.entity) params.set('entity', filters.entity)
    if (filters.from) params.set('from', filters.from)
    if (filters.to) params.set('to', filters.to)
    fetch(`/api/audit?${params}`).then(r => r.ok ? r.json() : null).then(d => setData(d)).finally(() => setLoading(false))
  }, [page, filters])

  useEffect(() => { load() }, [load])

  function formatDate(d: string) {
    return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Audit Log</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>Track all user activity across the admin panel</p>
      </div>

      <div className="bg-white rounded-xl border p-4 mb-4" style={{ borderColor: 'var(--border)' }}>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Action</label>
            <input value={filters.action} onChange={e => setFilters({ ...filters, action: e.target.value })} placeholder="e.g. product.create" className="px-3 py-1.5 rounded-lg border text-sm outline-none w-48" style={{ borderColor: 'var(--border)' }} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Entity</label>
            <input value={filters.entity} onChange={e => setFilters({ ...filters, entity: e.target.value })} placeholder="e.g. product" className="px-3 py-1.5 rounded-lg border text-sm outline-none w-36" style={{ borderColor: 'var(--border)' }} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>From</label>
            <input type="date" value={filters.from} onChange={e => setFilters({ ...filters, from: e.target.value })} className="px-3 py-1.5 rounded-lg border text-sm outline-none" style={{ borderColor: 'var(--border)' }} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>To</label>
            <input type="date" value={filters.to} onChange={e => setFilters({ ...filters, to: e.target.value })} className="px-3 py-1.5 rounded-lg border text-sm outline-none" style={{ borderColor: 'var(--border)' }} />
          </div>
          <button onClick={() => { setPage(1); load() }} className="px-4 py-1.5 rounded-lg text-sm font-medium text-white" style={{ backgroundColor: 'var(--primary)' }}>Filter</button>
          <button onClick={() => { setFilters({ action: '', entity: '', from: '', to: '' }); setPage(1) }} className="px-4 py-1.5 rounded-lg text-sm font-medium border hover:bg-gray-50" style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>Clear</button>
        </div>
      </div>

      {data && (
        <div className="text-xs mb-3" style={{ color: 'var(--muted-foreground)' }}>
          {data.total} total entries {data.totalPages > 1 && `· Page ${data.page} of ${data.totalPages}`}
        </div>
      )}

      <div className="bg-white rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
        {loading ? (
          <div className="px-4 py-12 text-center text-sm" style={{ color: 'var(--muted-foreground)' }}>Loading...</div>
        ) : data && data.logs && data.logs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ backgroundColor: 'var(--muted)' }}>
                  <th className="text-left px-4 py-2.5 font-medium" style={{ color: 'var(--muted-foreground)' }}>Time</th>
                  <th className="text-left px-4 py-2.5 font-medium" style={{ color: 'var(--muted-foreground)' }}>User</th>
                  <th className="text-left px-4 py-2.5 font-medium" style={{ color: 'var(--muted-foreground)' }}>Action</th>
                  <th className="text-left px-4 py-2.5 font-medium" style={{ color: 'var(--muted-foreground)' }}>Details</th>
                  <th className="text-left px-4 py-2.5 font-medium" style={{ color: 'var(--muted-foreground)' }}>IP</th>
                </tr>
              </thead>
              <tbody>
                {data.logs.map(log => {
                  const colors = getActionColor(log.action)
                  return (
                    <tr key={log.id} className="border-t hover:bg-gray-50 transition-colors" style={{ borderColor: 'var(--border)' }}>
                      <td className="px-4 py-2.5 whitespace-nowrap text-xs" style={{ color: 'var(--muted-foreground)' }}>{formatDate(log.createdAt)}</td>
                      <td className="px-4 py-2.5">
                        <div className="text-xs font-medium" style={{ color: 'var(--foreground)' }}>{log.user.name}</div>
                        <div className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{log.user.email}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="inline-block px-2 py-0.5 rounded-md text-xs font-medium" style={{ backgroundColor: colors.bg, color: colors.fg }}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs max-w-xs truncate" style={{ color: 'var(--muted-foreground)' }}>{log.details || '—'}</td>
                      <td className="px-4 py-2.5 text-xs font-mono" style={{ color: 'var(--muted-foreground)' }}>{log.ip || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-4 py-12 text-center text-sm" style={{ color: 'var(--muted-foreground)' }}>No audit logs found</div>
        )}
      </div>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 rounded-lg text-sm font-medium border disabled:opacity-40 hover:bg-gray-50" style={{ borderColor: 'var(--border)' }}>Previous</button>
          <span className="text-sm px-3" style={{ color: 'var(--muted-foreground)' }}>Page {page} of {data.totalPages}</span>
          <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 rounded-lg text-sm font-medium border disabled:opacity-40 hover:bg-gray-50" style={{ borderColor: 'var(--border)' }}>Next</button>
        </div>
      )}
    </div>
  )
}
