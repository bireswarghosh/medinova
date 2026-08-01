'use client'
import { useEffect, useState, useCallback } from 'react'

function Toast({ message, type, onDone }: { message: string, type: 'success' | 'error', onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 3000); return () => clearTimeout(t) }, [onDone])
  return (
    <div style={{
      position: 'fixed', top: 20, right: 20, zIndex: 99999,
      padding: '12px 20px', borderRadius: 10, fontSize: 14, fontWeight: 500,
      background: type === 'success' ? '#16a34a' : '#dc2626',
      color: '#fff', boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
      display: 'flex', alignItems: 'center', gap: 10, maxWidth: 400,
    }}>
      <span>{type === 'success' ? '\u2713' : '\u2717'}</span>
      <span>{message}</span>
    </div>
  )
}

function useNotify() {
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error', key: number } | null>(null)
  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type, key: Date.now() })
  }, [])
  const clear = useCallback(() => setToast(null), [])
  return { toast, notify, clear }
}

async function uploadImage(file: File): Promise<string> {
  const fd = new FormData()
  fd.append('file', file)
  const r = await fetch('/api/upload/image', { method: 'POST', body: fd })
  if (!r.ok) { const e = await r.json(); throw new Error(e.error || 'Upload failed') }
  const data = await r.json()
  return data.url
}

interface Slide {
  id: string
  bgImage: string
  bgColor: string
  subtitle: string
  heading: string
  description: string
  buttonText: string
  buttonLink: string
  rightImage: string
  stat1Value: string
  stat1Label: string
  stat2Value: string
  stat2Label: string
  videoUrl: string
  isActive: boolean
}

interface Section {
  id: number
  name: string
  slug: string
  content: string
  settings: string
  isActive: boolean
}

export default function HeroSliderPage() {
  const [section, setSection] = useState<Section | null>(null)
  const [slides, setSlides] = useState<Slide[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [previewSlide, setPreviewSlide] = useState<string | null>(null)
  const { toast, notify, clear } = useNotify()

  async function load() {
    setLoading(true)
    const r = await fetch('/api/homepage-sections')
    if (!r.ok) { setLoading(false); return }
    const list: Section[] = await r.json()
    const hero = list.find(s => s.slug === 'hero')
    if (hero) {
      setSection(hero)
      try {
        const settings = JSON.parse(hero.settings)
        if (settings.slides && settings.slides.length > 0) {
          setSlides(settings.slides)
        } else {
          const r2 = await fetch('/api/homepage-sections/hero/parse', { method: 'POST' })
          if (r2.ok) {
            const { slides: parsed } = await r2.json()
            if (parsed && parsed.length > 0) setSlides(parsed)
          }
        }
      } catch {
        const r2 = await fetch('/api/homepage-sections/hero/parse', { method: 'POST' })
        if (r2.ok) {
          const { slides: parsed } = await r2.json()
          if (parsed && parsed.length > 0) setSlides(parsed)
        }
      }
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  function updateSlide(id: string, field: keyof Slide, value: string | boolean) {
    setSlides(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s))
  }

  function addSlide() {
    setSlides(prev => [...prev, {
      id: Math.random().toString(36).substring(2, 9),
      bgImage: '',
      bgColor: 'background:linear-gradient(135deg,#0d1b2a 0%,#1b2838 40%,#1a237e 100%);',
      subtitle: 'New Slide',
      heading: 'Your Heading',
      description: 'Add your description here.',
      buttonText: 'Learn More',
      buttonLink: 'contact-us',
      rightImage: '',
      stat1Value: '',
      stat1Label: '',
      stat2Value: '',
      stat2Label: '',
      videoUrl: '',
      isActive: true,
    }])
  }

  function removeSlide(id: string) {
    if (slides.length <= 1) return
    setSlides(prev => prev.filter(s => s.id !== id))
  }

  function duplicateSlide(id: string) {
    const source = slides.find(s => s.id === id)
    if (!source) return
    const copy = { ...source, id: Math.random().toString(36).substring(2, 9) }
    const idx = slides.findIndex(s => s.id === id)
    const newSlides = [...slides]
    newSlides.splice(idx + 1, 0, copy)
    setSlides(newSlides)
  }

  function moveSlide(id: string, direction: -1 | 1) {
    const idx = slides.findIndex(s => s.id === id)
    if (idx === -1) return
    const newIdx = idx + direction
    if (newIdx < 0 || newIdx >= slides.length) return
    const copy = [...slides]
    ;[copy[idx], copy[newIdx]] = [copy[newIdx], copy[idx]]
    setSlides(copy)
  }

  async function handleSave() {
    setSaving(true)
    try {
      const r = await fetch('/api/homepage-sections/hero/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slides }),
      })
      if (!r.ok) throw new Error('Failed to build')
      const { html } = await r.json()

      const r2 = await fetch(`/api/homepage-sections/${section!.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: html,
          settings: JSON.stringify({ slides }),
        }),
      })
      if (!r2.ok) throw new Error('Failed to save')
      notify('Saved successfully!')
    } catch (err: any) {
      notify(err.message, 'error')
    }
    setSaving(false)
  }

  const gradientPresets = [
    { name: 'Dark Navy', value: 'background:linear-gradient(135deg,#0d1b2a 0%,#1b2838 40%,#1a237e 100%);' },
    { name: 'Green', value: 'background:linear-gradient(135deg,#004540 0%,#00695c 40%,#00897b 100%);' },
    { name: 'Blue', value: 'background:linear-gradient(135deg,#1a237e 0%,#283593 40%,#3949ab 100%);' },
    { name: 'Purple', value: 'background:linear-gradient(135deg,#4a148c 0%,#6a1b9a 40%,#8e24aa 100%);' },
    { name: 'Teal', value: 'background:linear-gradient(135deg,#004d40 0%,#00695c 40%,#00796b 100%);' },
    { name: 'Crimson', value: 'background:linear-gradient(135deg,#7f0000 0%,#b71c1c 40%,#d32f2f 100%);' },
  ]

  if (loading) {
    return <div className="text-center py-12" style={{ color: 'var(--muted-foreground)' }}>Loading...</div>
  }

  if (!section) {
    return (
      <div className="text-center py-16 rounded-xl border-2 border-dashed" style={{ borderColor: 'var(--border)' }}>
        <p className="text-lg font-medium mb-4" style={{ color: 'var(--foreground)' }}>Hero slider section not found</p>
        <p className="text-sm mb-4" style={{ color: 'var(--muted-foreground)' }}>Run the migration script to create it.</p>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Hero Slider</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
            {slides.length} slide{slides.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={addSlide}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border transition-all hover:bg-gray-50"
            style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            Add Slide
          </button>
          <button onClick={handleSave} disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white rounded-lg transition-all disabled:opacity-50"
            style={{ backgroundColor: 'var(--primary)' }}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {slides.map((slide, idx) => (
          <div key={slide.id} className="rounded-xl border overflow-hidden" style={{ borderColor: previewSlide === slide.id ? 'var(--primary)' : 'var(--border)', backgroundColor: 'white' }}>
            <div className="flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: 'var(--border)', backgroundColor: '#f8fafc' }}>
              <span className="text-xs font-mono font-semibold" style={{ color: '#94a3b8', minWidth: 20 }}>#{idx + 1}</span>
              <div className="flex items-center gap-1">
                <button onClick={() => moveSlide(slide.id, -1)} disabled={idx === 0}
                  className="p-1 rounded hover:bg-gray-200 disabled:opacity-30" title="Move up" style={{ color: '#64748b' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m18 15-6-6-6 6"/></svg>
                </button>
                <button onClick={() => moveSlide(slide.id, 1)} disabled={idx === slides.length - 1}
                  className="p-1 rounded hover:bg-gray-200 disabled:opacity-30" title="Move down" style={{ color: '#64748b' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg>
                </button>
              </div>
              <span className="text-sm font-medium flex-1 truncate" style={{ color: 'var(--foreground)' }}>{slide.heading || slide.subtitle || 'Slide ' + (idx + 1)}</span>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer select-none" style={{ color: 'var(--muted-foreground)' }}>
                <input type="checkbox" checked={slide.isActive} onChange={e => updateSlide(slide.id, 'isActive', e.target.checked)}
                  className="rounded" />
                Active
              </label>
              <button onClick={() => duplicateSlide(slide.id)}
                className="p-1 rounded hover:bg-gray-200" title="Duplicate slide" style={{ color: '#64748b' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              </button>
              <button onClick={() => removeSlide(slide.id)} disabled={slides.length <= 1}
                className="p-1 rounded hover:bg-red-100 disabled:opacity-30" title="Remove slide" style={{ color: '#ef4444' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>

            <div className="p-4 grid gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: '#64748b' }}>Background Image URL</label>
                  <div className="flex gap-2">
                    <input type="text" value={slide.bgImage} onChange={e => updateSlide(slide.id, 'bgImage', e.target.value)}
                      placeholder="https://example.com/bg.jpg"
                      className="flex-1 px-3 py-2 text-sm rounded-lg border outline-none"
                      style={{ borderColor: 'var(--border)' }} />
                    <button type="button" onClick={async () => {
                      const input = document.createElement('input')
                      input.type = 'file'
                      input.accept = 'image/*'
                      input.onchange = async () => {
                        const file = input.files?.[0]
                        if (!file) return
                        try {
                          const url = await uploadImage(file)
                          updateSlide(slide.id, 'bgImage', url)
                          notify('Image uploaded')
                        } catch (e: any) { notify(e.message, 'error') }
                      }
                      input.click()
                    }}
                      className="px-3 py-2 text-sm rounded-lg border transition-all hover:bg-gray-50"
                      style={{ borderColor: 'var(--border)', color: 'var(--foreground)', whiteSpace: 'nowrap' }}>
                      Upload
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: '#64748b' }}>Fallback Background</label>
                  <div className="flex gap-1.5 flex-wrap mb-1.5">
                    {gradientPresets.map(g => (
                      <button key={g.name} type="button" onClick={() => updateSlide(slide.id, 'bgColor', g.value)}
                        className="text-[10px] px-2 py-1 rounded border transition-all"
                        style={{
                          borderColor: slide.bgColor === g.value ? 'var(--primary)' : 'var(--border)',
                          backgroundColor: slide.bgColor === g.value ? 'rgba(59,130,246,0.08)' : 'transparent',
                          color: slide.bgColor === g.value ? 'var(--primary)' : '#64748b',
                        }}>
                        {g.name}
                      </button>
                    ))}

                  </div>
                  <input type="text" value={slide.bgColor} onChange={e => updateSlide(slide.id, 'bgColor', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded border outline-none"
                    style={{ borderColor: 'var(--border)' }} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: '#64748b' }}>Subtitle (Badge)</label>
                  <input type="text" value={slide.subtitle} onChange={e => updateSlide(slide.id, 'subtitle', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border outline-none"
                    style={{ borderColor: 'var(--border)' }} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: '#64748b' }}>Heading</label>
                  <input type="text" value={slide.heading} onChange={e => updateSlide(slide.id, 'heading', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border outline-none"
                    style={{ borderColor: 'var(--border)' }} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: '#64748b' }}>Description</label>
                  <textarea value={slide.description} onChange={e => updateSlide(slide.id, 'description', e.target.value)} rows={2}
                    className="w-full px-3 py-2 text-sm rounded-lg border outline-none resize-y"
                    style={{ borderColor: 'var(--border)' }} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1" style={{ color: '#64748b' }}>Button Text</label>
                    <input type="text" value={slide.buttonText} onChange={e => updateSlide(slide.id, 'buttonText', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border outline-none"
                      style={{ borderColor: 'var(--border)' }} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1" style={{ color: '#64748b' }}>Button Link</label>
                    <input type="text" value={slide.buttonLink} onChange={e => updateSlide(slide.id, 'buttonLink', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border outline-none"
                      style={{ borderColor: 'var(--border)' }} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: '#64748b' }}>Right Image URL</label>
                  <div className="flex gap-2">
                    <input type="text" value={slide.rightImage} onChange={e => updateSlide(slide.id, 'rightImage', e.target.value)}
                      placeholder="https://example.com/illustration.png"
                      className="flex-1 px-3 py-2 text-sm rounded-lg border outline-none"
                      style={{ borderColor: 'var(--border)' }} />
                    <button type="button" onClick={async () => {
                      const input = document.createElement('input')
                      input.type = 'file'
                      input.accept = 'image/*'
                      input.onchange = async () => {
                        const file = input.files?.[0]
                        if (!file) return
                        try {
                          const url = await uploadImage(file)
                          updateSlide(slide.id, 'rightImage', url)
                          notify('Image uploaded')
                        } catch (e: any) { notify(e.message, 'error') }
                      }
                      input.click()
                    }}
                      className="px-3 py-2 text-sm rounded-lg border transition-all hover:bg-gray-50"
                      style={{ borderColor: 'var(--border)', color: 'var(--foreground)', whiteSpace: 'nowrap' }}>
                      Upload
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: '#64748b' }}>YouTube Video URL (optional)</label>
                  <input type="text" value={slide.videoUrl} onChange={e => updateSlide(slide.id, 'videoUrl', e.target.value)}
                    placeholder="https://www.youtube.com/embed/..."
                    className="w-full px-3 py-2 text-sm rounded-lg border outline-none"
                    style={{ borderColor: 'var(--border)' }} />
                </div>
                <div className="border-t pt-3" style={{ borderColor: 'var(--border)' }}>
                  <label className="block text-xs font-semibold mb-2" style={{ color: '#64748b' }}>Statistics</label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-medium mb-1" style={{ color: '#94a3b8' }}>Stat 1 Value</label>
                      <input type="text" value={slide.stat1Value} onChange={e => updateSlide(slide.id, 'stat1Value', e.target.value)}
                        placeholder="1M"
                        className="w-full px-2.5 py-1.5 text-sm rounded border outline-none"
                        style={{ borderColor: 'var(--border)' }} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium mb-1" style={{ color: '#94a3b8' }}>Stat 1 Label</label>
                      <input type="text" value={slide.stat1Label} onChange={e => updateSlide(slide.id, 'stat1Label', e.target.value)}
                        placeholder="Customers"
                        className="w-full px-2.5 py-1.5 text-sm rounded border outline-none"
                        style={{ borderColor: 'var(--border)' }} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium mb-1" style={{ color: '#94a3b8' }}>Stat 2 Value</label>
                      <input type="text" value={slide.stat2Value} onChange={e => updateSlide(slide.id, 'stat2Value', e.target.value)}
                        placeholder="18+"
                        className="w-full px-2.5 py-1.5 text-sm rounded border outline-none"
                        style={{ borderColor: 'var(--border)' }} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium mb-1" style={{ color: '#94a3b8' }}>Stat 2 Label</label>
                      <input type="text" value={slide.stat2Label} onChange={e => updateSlide(slide.id, 'stat2Label', e.target.value)}
                        placeholder="Years Experience"
                        className="w-full px-2.5 py-1.5 text-sm rounded border outline-none"
                        style={{ borderColor: 'var(--border)' }} />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-2" style={{ color: '#64748b' }}>Preview</label>
                <div
                  onMouseEnter={() => setPreviewSlide(slide.id)}
                  onMouseLeave={() => setPreviewSlide(null)}
                  style={{
                    ...parseCssGradient(slide.bgColor),
                    borderRadius: 10,
                    minHeight: 280,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    position: 'relative',
                    overflow: 'hidden',
                    padding: '0',
                  }}>
                  {slide.bgImage && (
                    <div style={{ position: 'absolute', inset: 0, backgroundImage: `url(${slide.bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.35 }} />
                  )}
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg,rgba(0,0,0,0.65) 0%,rgba(0,0,0,0.2) 100%)' }} />
                  <div style={{ position: 'relative', zIndex: 2, padding: '20px', display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <div style={{ flex: 1 }}>
                      {slide.subtitle && (
                        <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6, display: 'inline-block', padding: '3px 8px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.1)' }}>
                          {slide.subtitle}
                        </div>
                      )}
                      <div style={{ fontSize: 16, fontWeight: 700, color: 'white', lineHeight: 1.2, marginBottom: 6, marginTop: 6 }}>
                        {slide.heading || 'Heading'}
                      </div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.8)', marginBottom: 10, lineHeight: 1.4 }}>
                        {slide.description || 'Description'}
                      </div>
                      {slide.buttonText && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 6, backgroundColor: '#85BF18', color: '#001F17', fontSize: 10, fontWeight: 600 }}>
                          {slide.buttonText}
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                        </div>
                      )}
                      {(slide.stat1Value || slide.stat2Value) && (
                        <div style={{ display: 'flex', gap: 16, marginTop: 12, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                          {slide.stat1Value && (
                            <div>
                              <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', lineHeight: 1 }}>{slide.stat1Value}</div>
                              <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.6)', marginTop: 2 }}>{slide.stat1Label}</div>
                            </div>
                          )}
                          {slide.stat2Value && (
                            <div>
                              <div style={{ fontSize: 16, fontWeight: 700, color: '#85BF18', lineHeight: 1 }}>{slide.stat2Value}</div>
                              <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.6)', marginTop: 2 }}>{slide.stat2Label}</div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    {slide.rightImage && (
                      <div style={{ flex: '0 0 auto', maxWidth: '35%' }}>
                        <img src={slide.rightImage} alt="" style={{ maxWidth: '100%', height: 'auto', borderRadius: 4 }} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {toast && <Toast key={toast.key} message={toast.message} type={toast.type} onDone={clear} />}
    </div>
  )
}

function parseCssGradient(bgColor: string): React.CSSProperties {
  if (!bgColor) return { backgroundColor: '#0d1b2a' }

  const urlMatch = bgColor.match(/url\(['"]?([^'"]+)['"]?\)/)
  if (urlMatch) {
    return {
      backgroundImage: `url(${urlMatch[1]})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    }
  }

  const style: React.CSSProperties = {}
  if (bgColor.includes('linear-gradient') || bgColor.includes('radial-gradient')) {
    const match = bgColor.match(/background:\s*([^;]+)/)
    if (match) {
      style.background = match[1]
    }
  }

  return Object.keys(style).length ? style : { background: bgColor.replace('background:', '').trim() || '#0d1b2a' }
}
