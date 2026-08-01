'use client'
import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { usePermissions } from '../usePermissions'

interface Note { id: number; content: string; createdAt: string }
interface Enquiry { id: number; name: string; email: string; phone: string; city: string; message: string; organization: string; requestType: string; source: string; cvUrl: string; read: boolean; status: string; createdAt: string; notes?: Note[] }

const sourceConfig: Record<string, { label: string; bg: string; color: string }> = {
  product_info: { label: 'Product Info', bg: '#dcfce7', color: '#166534' },
  product_list: { label: 'Product List', bg: '#dbeafe', color: '#1d4ed8' },
  'career-website': { label: 'Join Our Team', bg: '#fef3c7', color: '#92400e' },
  floating_enquiry: { label: 'Floating Enquiry', bg: '#ede9fe', color: '#6d28d9' },
  website: { label: 'Website', bg: '#f1f5f9', color: '#475569' },
}

const statusConfig: Record<string, { label: string; bg: string; color: string }> = {
  new: { label: 'New', bg: '#dbeafe', color: '#1d4ed8' },
  contacted: { label: 'Contacted', bg: '#fef3c7', color: '#92400e' },
  processed: { label: 'Processed', bg: '#dcfce7', color: '#166534' },
  rejected: { label: 'Rejected', bg: '#fee2e2', color: '#991b1b' },
}

function SourceBadge({ source }: { source: string }) {
  const cfg = sourceConfig[source] || { label: source || 'Unknown', bg: '#f1f5f9', color: '#475569' }
  return (
    <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 600, backgroundColor: cfg.bg, color: cfg.color, whiteSpace: 'nowrap' }}>
      {cfg.label}
    </span>
  )
}

function StatusBadge({ status }: { status: string }) {
  const cfg = statusConfig[status] || { label: status || 'New', bg: '#f1f5f9', color: '#475569' }
  return (
    <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 600, backgroundColor: cfg.bg, color: cfg.color, whiteSpace: 'nowrap' }}>
      {cfg.label}
    </span>
  )
}

function extractProductName(message: string): { productName: string; cleanMessage: string } {
  const match = message?.match(/^Product:\s*(.+?)\n\n/)
  if (match) return { productName: match[1].trim(), cleanMessage: message.slice(match[0].length).trim() }
  return { productName: '', cleanMessage: message || '' }
}

export default function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all')
  const [selected, setSelected] = useState<Enquiry | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [noteInput, setNoteInput] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const { can } = usePermissions()

  useEffect(() => { fetch('/api/enquiries').then(r => r.json()).then(d => { setEnquiries(d); setLoading(false) }) }, [])

  async function remove(id: number) { if (confirm('Delete this enquiry?')) { await fetch(`/api/enquiries/${id}`, { method: 'DELETE' }); setEnquiries(e => e.filter(x => x.id !== id)); if (selected?.id === id) setSelected(null) } }

  async function openModal(e: Enquiry) {
    setSelected(e)
    if (!e.read) {
      await fetch(`/api/enquiries/${e.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ read: true }) })
      setEnquiries(prev => prev.map(x => x.id === e.id ? { ...x, read: true } : x))
      setSelected(prev => prev ? { ...prev, read: true } : null)
    }
    const res = await fetch(`/api/enquiries/${e.id}/notes`)
    const data = await res.json()
    setNotes(data)
  }

  function closeModal() { setSelected(null); setNotes([]); setNoteInput('') }

  async function addNote() {
    if (!noteInput.trim() || !selected) return
    setSavingNote(true)
    const res = await fetch(`/api/enquiries/${selected.id}/notes`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: noteInput.trim() }),
    })
    if (res.ok) {
      const note = await res.json()
      setNotes(prev => [note, ...prev])
      setNoteInput('')
    }
    setSavingNote(false)
  }

  async function changeStatus(status: string) {
    if (!selected) return
    setUpdatingStatus(true)
    const res = await fetch(`/api/enquiries/${selected.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
    })
    if (res.ok) {
      const updated = await res.json()
      setSelected(updated)
      setEnquiries(prev => prev.map(x => x.id === updated.id ? { ...x, status: updated.status } : x))
    }
    setUpdatingStatus(false)
  }

  const unread = enquiries.filter(e => !e.read).length

  const filtered = useMemo(() => {
    if (filter === 'all') return enquiries
    return enquiries.filter(e => e.source === filter)
  }, [enquiries, filter])

  const productInfoCount = enquiries.filter(e => e.source === 'product_info').length
  const productCount = enquiries.filter(e => e.source === 'product_list').length
  const careerCount = enquiries.filter(e => e.source === 'career-website').length
  const websiteCount = enquiries.filter(e => e.source === 'website' || (!e.source || e.source === '')).length

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Enquiries</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
            {unread > 0 ? (
              <><span className="font-semibold" style={{ color: 'var(--primary)' }}>{unread} unread</span> · {enquiries.length} total</>
            ) : `${enquiries.length} total`}
          </p>
        </div>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {[
          { key: 'all', label: 'All', count: enquiries.length },
          { key: 'product_info', label: 'Product Info', count: productInfoCount },
          { key: 'product_list', label: 'Product List', count: productCount },
          { key: 'career-website', label: 'Join Our Team', count: careerCount },
          { key: 'website', label: 'Website', count: websiteCount },
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)} style={{
            padding: '6px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: 600, border: 'none', cursor: 'pointer', transition: 'all 0.2s',
            backgroundColor: filter === f.key ? 'var(--primary)' : 'var(--secondary)',
            color: filter === f.key ? '#fff' : 'var(--secondary-foreground)',
          }}>
            {f.label} <span style={{ marginLeft: 4, opacity: 0.7 }}>({f.count})</span>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: 'var(--secondary)', color: 'var(--secondary-foreground)' }}>
                <th className="text-left p-3 font-medium">Date</th>
                <th className="text-left p-3 font-medium">Name</th>
                <th className="text-left p-3 font-medium">Contact</th>
                <th className="text-left p-3 font-medium">Source</th>
                <th className="text-left p-3 font-medium">Status</th>
                <th className="text-left p-3 font-medium">CV</th>
                <th className="text-left p-3 font-medium">Product</th>
                <th className="text-right p-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="p-8 text-center" style={{ color: 'var(--muted-foreground)' }}>Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="p-8 text-center" style={{ color: 'var(--muted-foreground)' }}>No enquiries yet</td></tr>
              ) : filtered.map(e => {
                const { productName } = extractProductName(e.message)
                return (
                <tr key={e.id} className="border-t transition-colors hover:bg-gray-50/50" style={{ borderColor: 'var(--border)', backgroundColor: !e.read ? 'color-mix(in srgb, var(--primary), transparent 95%)' : undefined }}>
                  <td className="p-3 whitespace-nowrap text-sm" style={{ color: 'var(--foreground)' }}>
                    {!e.read && <span className="inline-block w-2 h-2 rounded-full mr-2" style={{ backgroundColor: 'var(--primary)' }}></span>}
                    {new Date(e.createdAt).toLocaleDateString()}
                  </td>
                  <td className="p-3 font-medium" style={{ color: 'var(--foreground)' }}>{e.name}</td>
                  <td className="p-3">
                    <span className="block text-sm" style={{ color: 'var(--foreground)' }}>{e.email}</span>
                    <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{e.phone}{e.city ? `, ${e.city}` : ''}</span>
                  </td>
                  <td className="p-3"><SourceBadge source={e.source} /></td>
                  <td className="p-3"><StatusBadge status={e.status || 'new'} /></td>
                  <td className="p-3">
                    {e.cvUrl ? (
                      <a href={e.cvUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium transition-colors hover:underline" style={{ color: 'var(--primary)' }} title="Download CV">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        CV
                      </a>
                    ) : <span style={{ color: 'var(--muted-foreground)' }}>—</span>}
                  </td>
                  <td className="p-3 max-w-[180px]">
                    {productName ? (
                      <a href={`/${productName.toLowerCase().replace(/\s+/g, '-')}`} target="_blank" className="text-sm font-medium transition-colors hover:underline block truncate" style={{ color: 'var(--primary)' }} title={productName}>{productName}</a>
                    ) : <span style={{ color: 'var(--muted-foreground)' }}>—</span>}
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <a href={`https://wa.me/${e.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer"
                        title="WhatsApp"
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 8, color: '#25D366', transition: 'all 0.15s' }}
                        onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#25D366'; e.currentTarget.style.color = '#fff' }}
                        onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#25D366' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                      </a>
                      <a href={`tel:${e.phone}`}
                        title="Call"
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 8, color: '#16a34a', transition: 'all 0.15s' }}
                        onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#16a34a'; e.currentTarget.style.color = '#fff' }}
                        onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#16a34a' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>
                      </a>
                      <button onClick={() => openModal(e)}
                        title="View details"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600, border: 'none', cursor: 'pointer', color: '#fff', backgroundColor: 'var(--primary)', transition: 'all 0.15s' }}
                        onMouseEnter={e => { e.currentTarget.style.opacity = '0.85' }}
                        onMouseLeave={e => { e.currentTarget.style.opacity = '1' }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                        View
                      </button>
                      {can('enquiries:delete') && (
                        <button onClick={() => remove(e.id)}
                          title="Delete enquiry"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600, border: 'none', cursor: 'pointer', color: 'var(--destructive)', backgroundColor: 'transparent', transition: 'all 0.15s' }}
                          onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#fee2e2' }}
                          onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent' }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
                )})}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }} onClick={closeModal}>
          <div style={{ backgroundColor: '#fff', borderRadius: '16px', maxWidth: '680px', width: '100%', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '24px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>{selected.name}</h2>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
                    <SourceBadge source={selected.source} />
                    <StatusBadge status={selected.status || 'new'} />
                  </div>
                </div>
                <button onClick={closeModal} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: '#666' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
              </div>
            </div>

            <div style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div><label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: '2px' }}>Email</label><span style={{ fontSize: '14px' }}>{selected.email}</span></div>
                <div><label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: '2px' }}>Phone</label><span style={{ fontSize: '14px' }}>{selected.phone}</span></div>
                <div><label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: '2px' }}>City</label><span style={{ fontSize: '14px' }}>{selected.city || '—'}</span></div>
                <div><label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: '2px' }}>Date</label><span style={{ fontSize: '14px' }}>{new Date(selected.createdAt).toLocaleString()}</span></div>
                {selected.organization && <div><label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: '2px' }}>Organization</label><span style={{ fontSize: '14px' }}>{selected.organization}</span></div>}
              </div>

              {selected.cvUrl && (
                <div style={{ marginBottom: '20px' }}>
                  <a href={selected.cvUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 16px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid var(--border)', textDecoration: 'none', color: 'var(--primary)', fontSize: '14px', fontWeight: 600 }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    Download CV / Resume
                  </a>
                </div>
              )}

              {selected.message && (
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: '6px' }}>Message</label>
                  <div style={{ padding: '12px', backgroundColor: '#f8fafc', borderRadius: '8px', fontSize: '14px', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{selected.message}</div>
                </div>
              )}

              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: '6px' }}>Status</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {['new', 'contacted', 'processed', 'rejected'].map(s => (
                    <button key={s} onClick={() => changeStatus(s)} disabled={updatingStatus || selected.status === s} style={{
                      padding: '6px 14px', borderRadius: '20px', fontSize: '13px', fontWeight: 600, border: '2px solid', cursor: 'pointer', transition: 'all 0.2s',
                      backgroundColor: selected.status === s ? statusConfig[s].bg : '#fff', color: statusConfig[s].color, borderColor: statusConfig[s].color, opacity: updatingStatus ? 0.6 : 1,
                    }}>
                      {statusConfig[s].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)', display: 'block', marginBottom: '8px' }}>Notes ({notes.length})</label>
                <div style={{ marginBottom: '12px' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input value={noteInput} onChange={e => setNoteInput(e.target.value)} placeholder="Add a note..." style={{ flex: 1, padding: '10px 12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '14px', outline: 'none' }} onKeyDown={e => { if (e.key === 'Enter') addNote() }} />
                    <button onClick={addNote} disabled={savingNote || !noteInput.trim()} style={{ padding: '10px 16px', backgroundColor: noteInput.trim() ? 'var(--primary)' : '#ccc', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '13px', cursor: noteInput.trim() ? 'pointer' : 'not-allowed' }}>
                      {savingNote ? 'Saving...' : 'Add'}
                    </button>
                  </div>
                </div>
                {notes.length === 0 ? (
                  <p style={{ color: 'var(--muted-foreground)', fontSize: '13px' }}>No notes yet</p>
                ) : (
                  <div style={{ maxHeight: '240px', overflow: 'auto' }}>
                    {notes.map(n => (
                      <div key={n.id} style={{ padding: '10px 12px', marginBottom: '6px', backgroundColor: '#f8fafc', borderRadius: '8px', fontSize: '14px', borderLeft: '3px solid var(--primary)' }}>
                        <p style={{ margin: 0, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{n.content}</p>
                        <span style={{ fontSize: '11px', color: 'var(--muted-foreground)', marginTop: '4px', display: 'block' }}>{new Date(n.createdAt).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
