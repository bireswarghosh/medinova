'use client'
import { useEffect, useState, useCallback, useRef } from 'react'
import { usePermissions } from '../usePermissions'

interface MenuItem {
  id: number; label: string; url: string; target: string; icon: string; parentId: number | null; position: number; menu: string; isActive: boolean; createdAt: string; updatedAt: string
  children?: MenuItem[]
}

const initialForm = { label: '', url: '/', target: '_self', icon: '', parentId: '', position: 0, menu: 'main', isActive: true }

export default function MenuManagementPage() {
  const [items, setItems] = useState<MenuItem[]>([])
  const [menu, setMenu] = useState('main')
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState(initialForm)
  const [saving, setSaving] = useState(false)
  const [expanded, setExpanded] = useState<Record<number, boolean>>({})
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const { can } = usePermissions()

  const [dragId, setDragId] = useState<number | null>(null)
  const [dragOverId, setDragOverId] = useState<number | null>(null)
  const [dropPosition, setDropPosition] = useState<'before' | 'inside' | 'after'>('after')
  const [savingOrder, setSavingOrder] = useState(false)
  const dragCounter = useRef<Map<number, number>>(new Map())

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await fetch(`/api/menus?menu=${menu}`)
      if (!r.ok) { setItems([]); setLoading(false); return }
      const data = await r.json()
      setItems(Array.isArray(data) ? data : [])
    } catch { setItems([]) }
    setLoading(false)
  }, [menu])

  useEffect(() => { load() }, [load])

  function openAdd(parentId?: number) {
    setEditingId(null)
    setForm({ ...initialForm, menu, parentId: parentId ? String(parentId) : '', position: parentId ? 0 : items.length })
    setShowModal(true)
  }

  function openEdit(item: MenuItem) {
    setEditingId(item.id)
    setForm({
      label: item.label, url: item.url, target: item.target, icon: item.icon || '',
      parentId: item.parentId ? String(item.parentId) : '',
      position: item.position, menu: item.menu, isActive: item.isActive,
    })
    setShowModal(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const body = {
      label: form.label, url: form.url, target: form.target, icon: form.icon,
      parentId: form.parentId ? Number(form.parentId) : null,
      position: Number(form.position), menu: form.menu, isActive: form.isActive,
    }
    if (editingId) {
      await fetch(`/api/menus/${editingId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    } else {
      await fetch('/api/menus', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    }
    setShowModal(false)
    setSaving(false)
    load()
  }

  async function handleDelete(id: number) { setDeletingId(id) }

  async function confirmDelete() {
    if (deletingId === null) return
    await fetch(`/api/menus/${deletingId}`, { method: 'DELETE' })
    setDeletingId(null)
    load()
  }

  function toggleExpand(id: number) {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }))
  }

  function countChildren(item: MenuItem): number {
    let count = item.children?.length || 0
    for (const child of item.children || []) count += countChildren(child)
    return count
  }

  const totalItems = items.reduce((sum, i) => sum + 1 + countChildren(i), 0)

  function getAllIds(item: MenuItem): number[] {
    const ids = [item.id]
    for (const c of item.children || []) ids.push(...getAllIds(c))
    return ids
  }

  function findItem(items: MenuItem[], id: number): MenuItem | null {
    for (const i of items) {
      if (i.id === id) return i
      const found = findItem(i.children || [], id)
      if (found) return found
    }
    return null
  }

  function removeFromTree(items: MenuItem[], id: number): MenuItem[] {
    return items.filter(i => i.id !== id).map(i => ({ ...i, children: removeFromTree(i.children || [], id) }))
  }

  function insertIntoTree(items: MenuItem[], targetId: number, position: 'before' | 'inside' | 'after', dragItem: MenuItem): MenuItem[] {
    if (position === 'inside') {
      return items.map(i => {
        if (i.id === targetId) {
          return { ...i, children: [...(i.children || []), dragItem] }
        }
        return { ...i, children: insertIntoTree(i.children || [], targetId, position, dragItem) }
      })
    }
    const result: MenuItem[] = []
    for (const i of items) {
      if (i.id === targetId && position === 'before') {
        result.push(dragItem)
      }
      result.push({ ...i, children: insertIntoTree(i.children || [], targetId, position, dragItem) })
      if (i.id === targetId && position === 'after') {
        result.push(dragItem)
      }
    }
    return result
  }

  function reindex(items: MenuItem[], parentId: number | null = null): { items: MenuItem[]; updates: { id: number; position: number; parentId: number | null }[] } {
    const updates: { id: number; position: number; parentId: number | null }[] = []
    const reindexed = items.map((item, idx) => {
      updates.push({ id: item.id, position: idx, parentId })
      const children = reindex(item.children || [], item.id)
      updates.push(...children.updates)
      return { ...item, position: idx, parentId, children: children.items }
    })
    return { items: reindexed, updates }
  }

  async function handleDragStart(e: React.DragEvent, id: number) {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(id))
    setDragId(id)
  }

  function handleDragOver(e: React.DragEvent, id: number) {
    e.preventDefault()
    if (dragId === null || dragId === id) return
    const dragItem = findItem(items, dragId)
    if (!dragItem) return
    if (getAllIds(dragItem).includes(id)) return

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const y = e.clientY - rect.top
    const h = rect.height
    let pos: 'before' | 'inside' | 'after' = 'after'
    if (y < h * 0.25) pos = 'before'
    else if (y > h * 0.75) pos = 'after'
    else pos = 'inside'

    setDragOverId(id)
    setDropPosition(pos)
    e.dataTransfer.dropEffect = 'move'
  }

  function handleDragEnter(e: React.DragEvent, id: number) {
    const count = (dragCounter.current.get(id) || 0) + 1
    dragCounter.current.set(id, count)
  }

  function handleDragLeave(e: React.DragEvent, id: number) {
    const count = (dragCounter.current.get(id) || 0) - 1
    dragCounter.current.set(id, count)
    if (count <= 0) {
      dragCounter.current.delete(id)
      if (dragOverId === id) setDragOverId(null)
    }
  }

  async function handleDrop(e: React.DragEvent, targetId: number) {
    e.preventDefault()
    dragCounter.current.clear()
    if (dragId === null || dragId === targetId) { setDragId(null); setDragOverId(null); return }
    const dragItem = findItem(items, dragId)
    if (!dragItem) { setDragId(null); setDragOverId(null); return }
    if (getAllIds(dragItem).includes(targetId)) { setDragId(null); setDragOverId(null); return }

    const cleaned = removeFromTree(items, dragId)
    const moved = insertIntoTree(cleaned, targetId, dropPosition, { ...dragItem, parentId: null })
    const { items: reindexed, updates } = reindex(moved)

    setItems(reindexed)
    setDragId(null)
    setDragOverId(null)

    if (updates.length > 0) {
      setSavingOrder(true)
      await fetch('/api/menus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      })
      setSavingOrder(false)
    }
  }

  function handleDragEnd() {
    setDragId(null)
    setDragOverId(null)
    dragCounter.current.clear()
  }

  function TreeItem({ item, depth = 0 }: { item: MenuItem; depth?: number }) {
    const hasChildren = item.children && item.children.length > 0
    const isExpanded = expanded[item.id] !== false
    const isDragging = dragId === item.id
    const isDragOver = dragOverId === item.id

    let borderColor = 'var(--border)'
    if (isDragOver && dropPosition === 'before') borderColor = 'var(--primary)'
    else if (isDragOver && dropPosition === 'after') borderColor = 'var(--primary)'
    else if (isDragOver && dropPosition === 'inside') borderColor = 'var(--primary)'

    return (
      <>
        <div
          draggable={can('menu:write')}
          onDragStart={e => handleDragStart(e, item.id)}
          onDragOver={e => handleDragOver(e, item.id)}
          onDragEnter={e => handleDragEnter(e, item.id)}
          onDragLeave={e => handleDragLeave(e, item.id)}
          onDrop={e => handleDrop(e, item.id)}
          onDragEnd={handleDragEnd}
          className={`group flex items-center gap-2 py-2.5 px-3 border-b transition-all ${isDragging ? 'opacity-40' : ''} ${isDragOver ? 'bg-blue-50/60' : 'hover:bg-gray-50/50'}`}
          style={{
            borderColor,
            borderLeftWidth: isDragOver && dropPosition === 'before' ? '3px' : isDragOver && dropPosition === 'after' ? '3px' : isDragOver && dropPosition === 'inside' ? '3px' : '1px',
            borderLeftColor: isDragOver ? 'var(--primary)' : 'var(--border)',
            paddingLeft: `${12 + depth * 28}px`,
          }}
        >
          {can('menu:write') && (
            <span className="cursor-grab active:cursor-grabbing p-0.5 shrink-0 opacity-0 group-hover:opacity-60 transition-opacity" style={{ color: 'var(--muted-foreground)' }} title="Drag to reorder">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="5" r="1.5"/><circle cx="15" cy="5" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="19" r="1.5"/><circle cx="15" cy="19" r="1.5"/></svg>
            </span>
          )}
          {hasChildren ? (
            <button onClick={() => toggleExpand(item.id)} className="p-0.5 rounded transition-colors shrink-0" style={{ color: 'var(--muted-foreground)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }}>
                <path d="m9 18 6-6-6-6"/>
              </svg>
            </button>
          ) : (
            <span className="w-[22px] shrink-0" />
          )}
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" style={{ color: 'var(--muted-foreground)' }}>
            <line x1="3" x2="21" y1="6" y2="6"/><line x1="3" x2="21" y1="12" y2="12"/><line x1="3" x2="21" y1="18" y2="18"/>
          </svg>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              {item.icon && <i className={item.icon} style={{ fontSize: 13, color: 'var(--primary)', width: 16, textAlign: 'center' }} />}
              <span className="font-medium text-sm truncate" style={{ color: 'var(--foreground)' }}>{item.label}</span>
              {!item.isActive && (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ backgroundColor: 'color-mix(in srgb, var(--muted-foreground), transparent 90%)', color: 'var(--muted-foreground)' }}>Inactive</span>
              )}
              {hasChildren && (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 90%)', color: 'var(--primary)' }}>
                  {item.children!.length} {item.children!.length === 1 ? 'child' : 'children'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="text-xs truncate" style={{ color: 'var(--muted-foreground)' }}>{item.url}</span>
              {item.target && item.target !== '_self' && (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded" style={{ backgroundColor: 'color-mix(in srgb, var(--muted-foreground), transparent 92%)', color: 'var(--muted-foreground)' }}>{item.target}</span>
              )}
              <span className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>#{item.position}</span>
            </div>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {can('menu:write') && (
              <button onClick={() => openAdd(item.id)} className="p-1.5 rounded-lg transition-colors" style={{ color: 'var(--muted-foreground)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--primary), transparent 90%)'; (e.currentTarget as HTMLElement).style.color = 'var(--primary)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--muted-foreground)' }}
                title="Add child"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
              </button>
            )}
            {can('menu:write') && (
              <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg transition-colors" style={{ color: 'var(--muted-foreground)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--primary), transparent 90%)'; (e.currentTarget as HTMLElement).style.color = 'var(--primary)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--muted-foreground)' }}
                title="Edit"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
              </button>
            )}
            {can('menu:delete') && (
              <button onClick={() => handleDelete(item.id)} className="p-1.5 rounded-lg transition-colors" style={{ color: 'var(--muted-foreground)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'color-mix(in srgb, var(--destructive), transparent 90%)'; (e.currentTarget as HTMLElement).style.color = 'var(--destructive)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--muted-foreground)' }}
                title="Delete"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            )}
          </div>
        </div>
        {hasChildren && isExpanded && item.children!.map(child => (
          <TreeItem key={child.id} item={child} depth={depth + 1} />
        ))}
      </>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Menu Management</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
            {totalItems} items in {menu} menu
            {savingOrder && <span className="ml-2 text-blue-500">Saving order...</span>}
          </p>
        </div>
        {can('menu:write') && (
          <button onClick={() => openAdd()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg transition-all duration-150 hover:opacity-90"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
            Add Menu Item
          </button>
        )}
      </div>

      {/* Menu Selector Tabs */}
      <div className="mb-5 flex items-center gap-2">
        {['main', 'footer'].map(m => (
          <button
            key={m}
            onClick={() => setMenu(m)}
            className="px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150 capitalize"
            style={{
              borderColor: menu === m ? 'var(--primary)' : 'var(--input)',
              backgroundColor: menu === m ? 'color-mix(in srgb, var(--primary), transparent 90%)' : 'white',
              color: menu === m ? 'var(--primary)' : 'var(--muted-foreground)',
            }}
          >
            {m} Menu
          </button>
        ))}
      </div>

      {/* Tree View */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
        {loading ? (
          <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>Loading...</div>
        ) : items.length === 0 ? (
          <div className="text-center py-12">
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-3" style={{ color: 'var(--muted-foreground)', opacity: 0.5 }}>
              <line x1="3" x2="21" y1="6" y2="6"/><line x1="3" x2="21" y1="12" y2="12"/><line x1="3" x2="21" y1="18" y2="18"/>
            </svg>
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--foreground)' }}>No menu items yet</p>
            <p className="text-xs mb-4" style={{ color: 'var(--muted-foreground)' }}>Add your first menu item to get started.</p>
            <button onClick={() => openAdd()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg transition-all duration-150 hover:opacity-90"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
              Add Menu Item
            </button>
          </div>
        ) : (
          <div>
            {items.map(item => (
              <TreeItem key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg mx-4" style={{ border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
              <h3 className="text-lg font-semibold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>
                {editingId ? 'Edit Menu Item' : 'Add Menu Item'}
              </h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg transition-colors" style={{ color: 'var(--muted-foreground)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent' }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Label *</label>
                <input type="text" required value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border text-sm outline-none transition-all"
                  style={{ borderColor: 'var(--input)', backgroundColor: 'white', color: 'var(--foreground)' }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
                />
              </div>
              <div className="grid grid-cols-[1fr_auto] gap-3 items-end">
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Icon (FA class)</label>
                  <input type="text" value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))}
                    placeholder="e.g. fas fa-pills"
                    className="w-full px-3 py-2 rounded-lg border text-sm outline-none transition-all"
                    style={{ borderColor: 'var(--input)', backgroundColor: 'white', color: 'var(--foreground)' }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
                  />
                </div>
                <div className="w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 mb-0.5" style={{ borderColor: 'var(--input)', backgroundColor: '#f9fafb' }}>
                  {form.icon ? <i className={form.icon} style={{ fontSize: 18, color: 'var(--primary)' }} /> : <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>?</span>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>URL</label>
                  <input type="text" value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm outline-none transition-all"
                    style={{ borderColor: 'var(--input)', backgroundColor: 'white', color: 'var(--foreground)' }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Target</label>
                  <select value={form.target} onChange={e => setForm(f => ({ ...f, target: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm outline-none transition-all"
                    style={{ borderColor: 'var(--input)', backgroundColor: 'white', color: 'var(--foreground)' }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
                  >
                    <option value="_self">Same Tab (_self)</option>
                    <option value="_blank">New Tab (_blank)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Parent</label>
                  <select value={form.parentId} onChange={e => setForm(f => ({ ...f, parentId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm outline-none transition-all"
                    style={{ borderColor: 'var(--input)', backgroundColor: 'white', color: form.parentId ? 'var(--foreground)' : 'var(--muted-foreground)' }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
                  >
                    <option value="">None (Top Level)</option>
                    {items.filter(i => i.id !== editingId).map(i => (
                      <option key={i.id} value={i.id}>{i.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Position</label>
                  <input type="number" value={form.position} onChange={e => setForm(f => ({ ...f, position: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm outline-none transition-all"
                    style={{ borderColor: 'var(--input)', backgroundColor: 'white', color: 'var(--foreground)' }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--foreground)' }}>Menu</label>
                  <select value={form.menu} onChange={e => setForm(f => ({ ...f, menu: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border text-sm outline-none transition-all"
                    style={{ borderColor: 'var(--input)', backgroundColor: 'white', color: 'var(--foreground)' }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--ring)'; e.currentTarget.style.boxShadow = '0 0 0 3px color-mix(in srgb, var(--ring), transparent 80%)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'var(--input)'; e.currentTarget.style.boxShadow = 'none' }}
                  >
                    <option value="main">Main</option>
                    <option value="footer">Footer</option>
                  </select>
                </div>
                <div className="flex items-end pb-0.5">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input type="checkbox" checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
                      className="w-4 h-4 rounded border-gray-300 text-[var(--primary)] focus:ring-[var(--primary)]"
                    />
                    <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>Active</span>
                  </label>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150 hover:bg-gray-50"
                  style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white rounded-lg transition-all duration-150 hover:opacity-90 disabled:opacity-50"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  {saving ? 'Saving...' : editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deletingId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDeletingId(null)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-sm mx-4 p-6" style={{ border: '1px solid var(--border)' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: 'color-mix(in srgb, var(--destructive), transparent 90%)' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--destructive)' }}>
                  <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-semibold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Delete Menu Item</h3>
                <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>This will also delete all child items.</p>
              </div>
            </div>
            <p className="text-sm mb-5" style={{ color: 'var(--muted-foreground)' }}>
              Are you sure you want to delete this menu item and all of its children? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button onClick={() => setDeletingId(null)}
                className="px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-150 hover:bg-gray-50"
                style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}
              >
                Cancel
              </button>
              <button onClick={confirmDelete}
                className="px-4 py-2 text-sm font-medium text-white rounded-lg transition-all duration-150 hover:opacity-90"
                style={{ backgroundColor: 'var(--destructive)' }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
