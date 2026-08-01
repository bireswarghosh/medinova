'use client'
import { useEffect, useState, useRef, KeyboardEvent, FormEvent } from 'react'
import { usePermissions } from '../usePermissions'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'

function imageUrl(url: string) {
  if (!url) return ''
  return url.startsWith('http') ? url : SITE_URL + url
}

interface VisualAid {
  id: number
  title: string
  slug: string
  description: string
  image: string
  pdfUrl: string
  flipbookUrl: string
  sortOrder: number
  isActive: boolean
  metaTitle: string
  metaDesc: string
  tags: string
  createdAt: string
}

const defaultForm = {
  title: '',
  description: '',
  image: '',
  pdfUrl: '',
  flipbookUrl: '',
  sortOrder: '0',
  isActive: true,
  metaTitle: '',
  metaDesc: '',
}

export default function VisualAidsPage() {
  const [aids, setAids] = useState<VisualAid[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState(defaultForm)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const tagInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { can } = usePermissions()

  async function load() {
    setLoading(true)
    try {
      const r = await fetch('/api/visual-aids')
      if (!r.ok) { setAids([]); setLoading(false); return }
      const data = await r.json()
      setAids(Array.isArray(data) ? data : [])
    } catch { setAids([]) }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  // Inject public visual-aids preview JS
  useEffect(() => {
    const script = document.createElement('script')
    script.textContent = `
(function(){
    var PAGE_SIZE = 9;
    var allAids = [];
    var shown = 0;
    var currentIdx = 0;
    var grid = document.getElementById('va-grid');
    var emptyMsg = document.getElementById('va-empty');
    var loadMoreWrap = document.getElementById('va-load-more-wrap');
    var loadMoreBtn = document.getElementById('va-load-more');
    var modal = document.getElementById('va-modal');
    var modalContent = document.getElementById('va-modal-content');
    var modalTitle = document.getElementById('va-modal-title');

    function renderCard(aid, idx) {
        var col = document.createElement('div');
        col.className = 'col-md-4 mb-4';
        col.innerHTML = '<div onclick="openVA(\\'' + (aid.flipbookUrl || aid.image || '') + '\\',' + idx + ',\\'' + (aid.title||'').replace(/'/g,"\\\\'") + '\\')" style="cursor:pointer;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.08);transition:all .3s;border:1px solid #e5e7eb;" onmouseover="this.style.transform=\\'translateY(-6px)\\';this.style.boxShadow=\\'0 12px 35px rgba(0,0,0,.15)\\'" onmouseout="this.style.transform=\\'translateY(0)\\';this.style.boxShadow=\\'0 4px 20px rgba(0,0,0,.08)\\'">' +
            (aid.image ? '<img src="' + aid.image + '" alt="' + (aid.title||'').replace(/"/g,'&quot;') + '" style="width:100%;height:220px;object-fit:cover;">' :
            '<div style="width:100%;height:220px;background:linear-gradient(135deg,#f0fdf4,#dcfce7);display:flex;align-items:center;justify-content:center;"><svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="1.5"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg></div>') +
            '<div style="padding:16px;">' +
            '<h5 style="font-size:16px;font-weight:700;color:#0f172a;margin:0 0 6px;">' + (aid.title||'Untitled') + '</h5>' +
            (aid.description ? '<p style="font-size:13px;color:#64748b;margin:0 0 8px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">' + aid.description + '</p>' : '') +
            '<div style="display:flex;align-items:center;gap:8px;">' +
            (aid.flipbookUrl ? '<span style="font-size:12px;color:#16a34a;font-weight:600;display:inline-flex;align-items:center;gap:4px;"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>View Flipbook</span>' : '') +
            (aid.pdfUrl ? '<span style="font-size:12px;color:#2563eb;font-weight:600;display:inline-flex;align-items:center;gap:4px;"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>PDF</span>' : '') +
            '</div></div></div>';
        grid.appendChild(col);
    }

    function showMore() {
        var end = Math.min(shown + PAGE_SIZE, allAids.length);
        for (var i = shown; i < end; i++) renderCard(allAids[i], i);
        shown = end;
        loadMoreWrap.style.display = shown < allAids.length ? 'block' : 'none';
    }

    window.openVA = function(src, idx, title) {
        currentIdx = idx;
        if (src.match(/\\.(jpg|jpeg|png|gif|webp|svg)\$/i) || src.startsWith('/Products/') || src.startsWith('/storage/')) {
            modalContent.innerHTML = '<img src="' + src + '" style="max-width:85vw;max-height:75vh;border-radius:12px;box-shadow:0 8px 40px rgba(0,0,0,.5);object-fit:contain;">';
        } else if (src) {
            modalContent.innerHTML = '<iframe src="' + src + '" style="width:85vw;height:75vh;border:none;border-radius:12px;box-shadow:0 8px 40px rgba(0,0,0,.5);" allowfullscreen></iframe>';
        } else {
            modalContent.innerHTML = '<div style="color:#fff;font-size:18px;text-align:center;padding:40px;">No preview available</div>';
        }
        modalTitle.textContent = title || '';
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    };

    window.closeVAModal = function() {
        modal.style.display = 'none';
        modalContent.innerHTML = '';
        document.body.style.overflow = '';
    };

    window.vaNav = function(dir) {
        if (allAids.length <= 1) return;
        currentIdx = (currentIdx + dir + allAids.length) % allAids.length;
        var a = allAids[currentIdx];
        openVA(a.flipbookUrl || a.image || '', currentIdx, a.title || '');
    };

    document.addEventListener('keydown', function(e) {
        if (modal.style.display !== 'flex') return;
        if (e.key === 'Escape') closeVAModal();
        if (e.key === 'ArrowLeft') vaNav(-1);
        if (e.key === 'ArrowRight') vaNav(1);
    });

    if (loadMoreBtn) loadMoreBtn.addEventListener('click', showMore);

    fetch('/api/visual-aids').then(function(r) { return r.json(); }).then(function(data) {
        allAids = Array.isArray(data) ? data.filter(function(a) { return a.isActive; }) : [];
        if (allAids.length === 0) {
            if (emptyMsg) emptyMsg.style.display = 'block';
            if (loadMoreWrap) loadMoreWrap.style.display = 'none';
        } else {
            if (grid) grid.style.display = '';
            showMore();
        }
    }).catch(function() {
        if (emptyMsg) emptyMsg.style.display = 'block';
    });
})();
`
    document.body.appendChild(script)
    return () => { if (script.parentNode) script.parentNode.removeChild(script) }
  }, [])

  function addTag() {
    const val = tagInput.trim()
    if (val && !tags.includes(val)) setTags(prev => [...prev, val])
    setTagInput('')
  }

  function removeTag(tag: string) { setTags(prev => prev.filter(t => t !== tag)) }

  function handleTagKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') { e.preventDefault(); addTag() }
    else if (e.key === 'Backspace' && !tagInput && tags.length > 0) setTags(prev => prev.slice(0, -1))
  }

  function openAdd() {
    setEditingId(null)
    setForm(defaultForm)
    setTags([])
    setModalOpen(true)
  }

  function openEdit(aid: VisualAid) {
    setEditingId(aid.id)
    setForm({
      title: aid.title,
      description: aid.description,
      image: aid.image,
      pdfUrl: aid.pdfUrl,
      flipbookUrl: aid.flipbookUrl,
      sortOrder: String(aid.sortOrder),
      isActive: aid.isActive,
      metaTitle: aid.metaTitle,
      metaDesc: aid.metaDesc,
    })
    try { setTags(JSON.parse(aid.tags || '[]')) } catch { setTags([]) }
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditingId(null)
    setForm(defaultForm)
    setTags([])
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    if (res.ok) {
      const data = await res.json()
      setForm(prev => ({ ...prev, image: data.url }))
    }
    setUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    const body = {
      ...form,
      sortOrder: Number(form.sortOrder),
      tags: JSON.stringify(tags),
    }
    const method = editingId ? 'PUT' : 'POST'
    const url = editingId ? `/api/visual-aids/${editingId}` : '/api/visual-aids'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.ok) { closeModal(); load() }
    else { alert('Error saving visual aid'); setSaving(false) }
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this visual aid?')) return
    await fetch(`/api/visual-aids/${id}`, { method: 'DELETE' })
    load()
  }

  async function handleDuplicate(aid: VisualAid) {
    const body = {
      title: aid.title + ' (Copy)',
      description: aid.description,
      image: aid.image,
      pdfUrl: aid.pdfUrl,
      flipbookUrl: aid.flipbookUrl,
      sortOrder: aid.sortOrder,
      isActive: aid.isActive,
      metaTitle: aid.metaTitle,
      metaDesc: aid.metaDesc,
      tags: aid.tags,
    }
    const res = await fetch('/api/visual-aids', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.ok) load()
  }

  async function removeImage() {
    const url = form.image
    setForm(prev => ({ ...prev, image: '' }))
    if (url) await fetch('/api/upload', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) }).catch(() => {})
  }

  function formatDate(d: string) {
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  const inputClass = "w-full px-3 py-2.5 rounded-lg border text-sm outline-none transition-all"
  const inputStyle = { borderColor: 'var(--input)', backgroundColor: 'white', color: 'var(--foreground)' }
  const focusHandlers = {
    onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' },
    onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' },
  }

  return (
    <>
      {/* Public Visual Aids Preview */}
      <div style={{ marginBottom: '32px', padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px', color: '#0f172a' }}>Public Page Preview</h2>
        <div id="va-preview-section">
          <section className="my-5">
            <div className="container">
              <div className="row" id="va-grid" style={{ display: 'none' }} />
              <div id="va-empty" className="text-center py-5" style={{ display: 'none' }}>
                <p style={{ color: '#64748b', fontSize: '16px' }}>No visual aids available yet.</p>
              </div>
              <div className="text-center mt-4" id="va-load-more-wrap" style={{ display: 'none' }}>
                <button id="va-load-more" style={{ background: 'linear-gradient(135deg,#16a34a,#22c55e)', color: '#fff', border: 'none', padding: '12px 36px', borderRadius: '50px', fontWeight: 700, fontSize: '15px', cursor: 'pointer', transition: 'all .3s', boxShadow: '0 4px 15px rgba(22,163,74,.3)' }}>
                  Load More
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Visual Aids Admin</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>{aids.length} visual aids total</p>
        </div>
        {can('visual_aids:write') && (
          <button onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg transition-all duration-150 hover:opacity-90"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
            Add Visual Aid
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>Loading...</div>
      ) : aids.length === 0 ? (
        <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>No visual aids yet</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {aids.map(aid => (
            <div key={aid.id}
              className="bg-white rounded-xl border shadow-sm overflow-hidden group transition-all duration-200 hover:shadow-md hover:-translate-y-0.5"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="h-1" style={{ backgroundColor: aid.isActive ? 'var(--primary)' : 'var(--muted-foreground)' }}></div>

              <div className="relative">
                {aid.image ? (
                  <img src={imageUrl(aid.image)} alt={aid.title} className="w-full h-40 object-cover" />
                ) : (
                  <div className="w-full h-40 flex items-center justify-center" style={{ backgroundColor: 'var(--secondary)' }}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--muted-foreground)' }}>
                      <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
                    </svg>
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
                    style={{
                      backgroundColor: aid.isActive ? 'color-mix(in srgb, #16a34a, transparent 85%)' : 'color-mix(in srgb, #eab308, transparent 85%)',
                      color: aid.isActive ? '#16a34a' : '#ca8a04',
                    }}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: aid.isActive ? '#16a34a' : '#ca8a04' }} />
                    {aid.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-sm leading-tight line-clamp-2" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>
                    {aid.title}
                  </h3>
                  <span className="text-xs ml-2 shrink-0 px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--secondary)', color: 'var(--muted-foreground)' }}>
                    #{aid.sortOrder}
                  </span>
                </div>

                {aid.description && (
                  <p className="text-xs mb-2 line-clamp-2" style={{ color: 'var(--muted-foreground)' }}>{aid.description}</p>
                )}

                {aid.flipbookUrl && (
                  <a href={aid.flipbookUrl} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium mb-2 transition-colors hover:underline"
                    style={{ color: 'var(--primary)' }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
                    Flipbook
                  </a>
                )}

                <div className="flex items-center gap-2 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
                  {can('visual_aids:write') && (
                    <button onClick={() => openEdit(aid)}
                      className="flex-1 text-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150"
                      style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 90%)', color: 'var(--primary)' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--primary), transparent 80%)' }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--primary), transparent 90%)' }}
                    >
                      Edit
                    </button>
                  )}
                  {can('visual_aids:write') && (
                    <button onClick={() => handleDuplicate(aid)}
                      className="flex-1 text-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150"
                      style={{ backgroundColor: 'color-mix(in srgb, #2563eb, transparent 90%)', color: '#2563eb' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, #2563eb, transparent 80%)' }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, #2563eb, transparent 90%)' }}
                    >
                      Duplicate
                    </button>
                  )}
                  {can('visual_aids:delete') && (
                    <button onClick={() => handleDelete(aid.id)}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={closeModal} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between rounded-t-2xl" style={{ borderColor: 'var(--border)' }}>
              <h2 className="text-lg font-semibold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>
                {editingId ? 'Edit Visual Aid' : 'Add Visual Aid'}
              </h2>
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors" style={{ color: 'var(--muted-foreground)' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Title *</label>
                <input type="text" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                  placeholder="Visual aid title"
                  className={inputClass} style={inputStyle} {...focusHandlers} />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Description</label>
                <textarea rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                  placeholder="Brief description..."
                  className={inputClass} style={inputStyle} {...focusHandlers} />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Image</label>
                {form.image ? (
                  <div className="relative rounded-lg overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
                    <img src={imageUrl(form.image)} alt="Preview" className="w-full h-40 object-cover" />
                    <div className="absolute top-2 right-2 flex gap-1.5">
                      <button type="button" onClick={() => fileInputRef.current?.click()}
                        className="px-2.5 py-1 text-xs font-medium text-white rounded-md transition-colors"
                        style={{ backgroundColor: 'var(--primary)' }}>
                        Replace
                      </button>
                      <button type="button" onClick={removeImage}
                        className="px-2.5 py-1 text-xs font-medium text-white rounded-md transition-colors"
                        style={{ backgroundColor: 'var(--destructive)' }}>
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150 hover:bg-gray-50"
                      style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}
                      disabled={uploading}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                      {uploading ? 'Uploading...' : 'Upload Image'}
                    </button>
                    <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>or</span>
                    <input type="text" value={form.image} onChange={e => setForm({ ...form, image: e.target.value })}
                      placeholder="Paste image URL"
                      className={`flex-1 ${inputClass}`} style={inputStyle} {...focusHandlers} />
                  </div>
                )}
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>PDF URL</label>
                  <input type="text" value={form.pdfUrl} onChange={e => setForm({ ...form, pdfUrl: e.target.value })}
                    placeholder="https://..."
                    className={inputClass} style={inputStyle} {...focusHandlers} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Flipbook URL</label>
                  <input type="text" value={form.flipbookUrl} onChange={e => setForm({ ...form, flipbookUrl: e.target.value })}
                    placeholder="Heyzine embed URL"
                    className={inputClass} style={inputStyle} {...focusHandlers} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Sort Order</label>
                  <input type="number" value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: e.target.value })}
                    className={inputClass} style={inputStyle} {...focusHandlers} />
                </div>
                <div className="flex items-end">
                  <label className="inline-flex items-center gap-2 cursor-pointer pb-2.5">
                    <input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })}
                      className="w-4 h-4 rounded border-gray-300" style={{ accentColor: 'var(--primary)' }} />
                    <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>Active</span>
                  </label>
                </div>
              </div>

              <div className="rounded-xl p-5" style={{ backgroundColor: 'var(--secondary)', border: '1px solid var(--border)' }}>
                <label className="block text-sm font-medium mb-3" style={{ color: 'var(--foreground)' }}>SEO Settings</label>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Keyword Tags</label>
                    <div className="flex flex-wrap gap-1.5 p-2 rounded-lg border min-h-[38px] cursor-text bg-white"
                      style={{ borderColor: 'var(--input)' }}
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
                    <input type="text" value={form.metaTitle} onChange={e => setForm({ ...form, metaTitle: e.target.value })}
                      placeholder="SEO title for search engines"
                      className={inputClass} style={inputStyle} {...focusHandlers} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Meta Description</label>
                    <textarea rows={2} value={form.metaDesc} onChange={e => setForm({ ...form, metaDesc: e.target.value })}
                      placeholder="SEO description for search engines"
                      className={inputClass} style={inputStyle} {...focusHandlers} />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving}
                  className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg transition-all duration-150 disabled:opacity-50"
                  style={{ backgroundColor: 'var(--primary)' }}
                  onMouseEnter={e => { if (!saving) (e.currentTarget as HTMLElement).style.opacity = '0.9' }}
                  onMouseLeave={e => { if (!saving) (e.currentTarget as HTMLElement).style.opacity = '1' }}
                >
                  {saving ? 'Saving...' : editingId ? 'Update Visual Aid' : 'Create Visual Aid'}
                </button>
                <button type="button" onClick={closeModal}
                  className="px-5 py-2.5 text-sm font-medium rounded-lg border transition-all duration-150 hover:bg-gray-50"
                  style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Visual Aid Preview Modal */}
      <div id="va-modal" style={{ display: 'none', position: 'fixed', inset: 0, zIndex: 99998, background: 'rgba(0,0,0,.88)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', justifyContent: 'center', alignItems: 'center', flexDirection: 'column' }} onClick={(e) => { if (e.target === e.currentTarget) { const w = window as any; if (w.closeVAModal) w.closeVAModal() }}}>
        <button onClick={() => { const w = window as any; if (w.closeVAModal) w.closeVAModal() }} style={{ position: 'absolute', top: '20px', right: '28px', width: '44px', height: '44px', borderRadius: '50%', border: '2px solid rgba(255,255,255,.3)', background: 'rgba(0,0,0,.5)', color: '#fff', fontSize: '22px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999, lineHeight: 1 }}>&times;</button>
        <button onClick={() => { const w = window as any; if (w.vaNav) w.vaNav(-1) }} style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)', width: '48px', height: '48px', borderRadius: '50%', border: '2px solid rgba(255,255,255,.25)', background: 'rgba(0,0,0,.45)', color: '#fff', fontSize: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999 }}>&#10094;</button>
        <button onClick={() => { const w = window as any; if (w.vaNav) w.vaNav(1) }} style={{ position: 'absolute', right: '20px', top: '50%', transform: 'translateY(-50%)', width: '48px', height: '48px', borderRadius: '50%', border: '2px solid rgba(255,255,255,.25)', background: 'rgba(0,0,0,.45)', color: '#fff', fontSize: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999 }}>&#10095;</button>
        <div id="va-modal-content" style={{ maxWidth: '90vw', maxHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }} />
        <div id="va-modal-title" style={{ color: '#fff', fontSize: '16px', fontWeight: 700, marginTop: '16px', maxWidth: '80vw', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} />
      </div>
    </>
  )
}
