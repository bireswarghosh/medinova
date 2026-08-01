'use client'
import { useState, useEffect } from 'react'
import { usePermissions } from '../usePermissions'

const TABS = [
  { id: 'general', label: 'General', icon: 'M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4z' },
  { id: 'appearance', label: 'Appearance', icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm-5-6c.78 2.34 2.72 4 5 4s4.22-1.66 5-4H7z' },
  { id: 'seo', label: 'SEO', icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' },
  { id: 'social', label: 'Social Media', icon: 'M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z' },
  { id: 'contact', label: 'Contact', icon: 'M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z' },
  { id: 'email', label: 'Email / SMTP', icon: 'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z M22 6l-10 7L2 6' },
  { id: 'footer', label: 'Footer', icon: 'M3 21h18M9 8h1M9 12h1M9 16h1M14 8h1M14 12h1M14 16h1M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16' },
  { id: 'robots', label: 'Robots.txt', icon: 'M12 8V4H8l8 12h4v-4L12 8z' },
  { id: 'api', label: 'API Keys', icon: 'M12.22 2h-.44a2 2 0 00-2 2v.18a2 2 0 01-1 1.73l-.43.25a2 2 0 01-2 0l-.15-.08a2 2 0 00-2.73.73l-.22.38a2 2 0 00.73 2.73l.15.1a2 2 0 011 1.72v.51a2 2 0 01-1 1.74l-.15.09a2 2 0 00-.73 2.73l.22.38a2 2 0 002.73.73l.15-.08a2 2 0 012 0l.43.25a2 2 0 011 1.73V20a2 2 0 002 2h.44a2 2 0 002-2v-.18a2 2 0 011-1.73l.43-.25a2 2 0 012 0l.15.08a2 2 0 002.73-.73l.22-.39a2 2 0 00-.73-2.73l-.15-.08a2 2 0 01-1-1.74v-.5a2 2 0 011-1.74l.15-.09a2 2 0 00.73-2.73l-.22-.38a2 2 0 00-2.73-.73l-.15.08a2 2 0 01-2 0l-.43-.25a2 2 0 01-1-1.73V4a2 2 0 00-2-2z' },
]

const COLOR_PRESETS = [
  { name: 'Green (Default)', primary: '#16a34a', secondary: '#f0fdf4' },
  { name: 'Blue', primary: '#2563eb', secondary: '#eff6ff' },
  { name: 'Purple', primary: '#9333ea', secondary: '#faf5ff' },
  { name: 'Orange', primary: '#ea580c', secondary: '#fff7ed' },
  { name: 'Red', primary: '#dc2626', secondary: '#fef2f2' },
  { name: 'Teal', primary: '#0d9488', secondary: '#f0fdfa' },
  { name: 'Pink', primary: '#db2777', secondary: '#fdf2f8' },
]

const HEADER_FONTS = [
  'Poppins', 'Outfit', 'Playfair Display', 'Montserrat', 'Raleway',
  'Lato', 'Oswald', 'Merriweather', 'Source Sans 3', 'Nunito',
  'Roboto', 'Open Sans', 'Inter', 'DM Sans', 'Plus Jakarta Sans',
  'Manrope', 'Space Grotesk', 'Sora', 'Work Sans', 'Rubik',
  'Cabin', 'Quicksand', 'Josefin Sans', 'Barlow', 'Fira Sans',
  'Archivo', 'Libre Franklin', 'Nunito Sans', 'Ubuntu', 'Karla',
]

const BODY_FONTS = [
  'Inter', 'Poppins', 'Lato', 'Open Sans', 'Roboto', 'Source Sans 3',
  'Nunito', 'DM Sans', 'Work Sans', 'Nunito Sans', 'Mukta',
  'Muli', 'Merriweather', 'Playfair Display', 'Raleway', 'Cabin',
  'Rubik', 'Quicksand', 'Barlow', 'Karla', 'Fira Sans',
  'Manrope', 'Plus Jakarta Sans', 'Outfit', 'Space Grotesk', 'Sora',
  'Crimson Text', 'Libre Baskerville', 'Libre Franklin', 'Ubuntu',
]

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-sm font-medium mb-1.5 block" style={{ color: 'var(--foreground)' }}>{label}</label>
      {hint && <p className="text-xs mb-2" style={{ color: 'var(--muted-foreground)' }}>{hint}</p>}
      {children}
    </div>
  )
}

function Input({ value, onChange, placeholder, type = 'text', disabled }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string; disabled?: boolean }) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} disabled={disabled}
      className="w-full px-3 py-2 text-sm border rounded-lg outline-none transition-all focus:ring-2 focus:ring-green-500/20 focus:border-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ borderColor: 'var(--border)', color: 'var(--foreground)', backgroundColor: disabled ? '#f8fafc' : 'white' }} />
  )
}

function Textarea({ value, onChange, placeholder, rows = 3 }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  return (
    <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows}
      className="w-full px-3 py-2 text-sm border rounded-lg outline-none transition-all focus:ring-2 focus:ring-green-500/20 focus:border-green-500 resize-vertical"
      style={{ borderColor: 'var(--border)', color: 'var(--foreground)', backgroundColor: 'white' }} />
  )
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <label className="inline-flex items-center gap-2 cursor-pointer">
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className="relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-green-500/20"
        style={{ backgroundColor: checked ? 'var(--primary)' : '#cbd5e1' }}>
        <span className="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200"
          style={{ transform: checked ? 'translateX(16px)' : 'translateX(0)' }} />
      </button>
      {label && <span className="text-sm" style={{ color: 'var(--foreground)' }}>{label}</span>}
    </label>
  )
}

function SectionCard({ title, icon, children }: { title: string; icon?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
      <div className="flex items-center gap-2 px-5 py-3.5 border-b" style={{ borderColor: 'var(--border)', backgroundColor: '#f8fafc' }}>
        {icon && <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--primary)' }}><path d={icon} /></svg>}
        <h3 className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>{title}</h3>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  )
}

export default function SettingsPage() {
  const { can } = usePermissions()
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [activeTab, setActiveTab] = useState('general')
  const [showGoogleSecret, setShowGoogleSecret] = useState(false)
  const [showFacebookSecret, setShowFacebookSecret] = useState(false)
  const [showSmtpPass, setShowSmtpPass] = useState(false)
  const [robotsContent, setRobotsContent] = useState('')
  const [robotsLoading, setRobotsLoading] = useState(false)
  const [robotsSaved, setRobotsSaved] = useState(false)
  const [urlErrors, setUrlErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(d => { setSettings(d); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (activeTab === 'robots' && !robotsContent) {
      setRobotsLoading(true)
      fetch('/api/robots').then(r => r.text()).then(text => { setRobotsContent(text); setRobotsLoading(false) })
        .catch(() => { setRobotsContent("User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: " + (process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com') + "/sitemap.xml"); setRobotsLoading(false) })
    }
  }, [activeTab, robotsContent])

  async function save() {
    setSaving(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 3000) }
    } catch {}
    setSaving(false)
  }

  async function saveRobots() {
    try {
      const res = await fetch('/api/robots', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: robotsContent }) })
      if (res.ok) { setRobotsSaved(true); setTimeout(() => setRobotsSaved(false), 3000) }
    } catch {}
  }

  function update(key: string, value: string) {
    setSettings(prev => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  function get(key: string, def = ''): string { return settings[key] || def }

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="flex items-center gap-3">
        <div className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: 'var(--primary)', borderTopColor: 'transparent' }} />
        <span className="text-sm" style={{ color: 'var(--muted-foreground)' }}>Loading settings...</span>
      </div>
    </div>
  )

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Settings</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>Manage your site configuration and preferences</p>
        </div>
        {can('settings:write') && (
        <button onClick={save} disabled={saving}
          className="px-5 py-2.5 text-sm font-medium text-white rounded-lg transition-all hover:opacity-90 disabled:opacity-50 flex items-center gap-2"
          style={{ backgroundColor: 'var(--primary)' }}>
          {saving ? (
            <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</>
          ) : saved ? (
            <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6L9 17l-5-5" /></svg> Saved!</>
          ) : (
            <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/></svg> Save Settings</>
          )}
        </button>
        )}
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border shadow-sm mb-5" style={{ borderColor: 'var(--border)' }}>
        <div className="flex overflow-x-auto border-b" style={{ borderColor: 'var(--border)' }}>
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className="flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-all"
              style={{
                borderColor: activeTab === tab.id ? 'var(--primary)' : 'transparent',
                color: activeTab === tab.id ? 'var(--primary)' : 'var(--muted-foreground)',
                backgroundColor: activeTab === tab.id ? 'var(--accent)' : 'transparent',
              }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={tab.icon} /></svg>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="space-y-5">
        {/* ========== GENERAL ========== */}
        {activeTab === 'general' && (
          <>
            <SectionCard title="Company Information" icon="M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4z">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Company Name" hint="Displayed in header and browser tab">
                  <Input value={get('company_name', 'Ethics Medinova')} onChange={v => update('company_name', v)} placeholder="Your Company Name" />
                </Field>
                <Field label="Tagline / Slogan">
                  <Input value={get('company_tagline')} onChange={v => update('company_tagline', v)} placeholder="e.g. Trusted Pharma Manufacturing" />
                </Field>
              </div>
              <Field label="Company Description" hint="Brief description shown on about page and footer">
                <Textarea value={get('company_description')} onChange={v => update('company_description', v)} placeholder="Write a short description about your company..." rows={3} />
              </Field>
            </SectionCard>

            <SectionCard title="Contact Information" icon="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Contact Email">
                  <Input value={get('contact_email')} onChange={v => update('contact_email', v)} placeholder="info@ethicsmedinova.com" type="email" />
                </Field>
                <Field label="Contact Phone">
                  <Input value={get('contact_phone')} onChange={v => update('contact_phone', v)} placeholder="+91 98765 43210" />
                </Field>
                <Field label="WhatsApp Number" hint="With country code, e.g. 919876543210">
                  <Input value={get('whatsapp_number')} onChange={v => update('whatsapp_number', v)} placeholder="919876543210" />
                </Field>
                <Field label="Toll-Free Number">
                  <Input value={get('tollfree_number')} onChange={v => update('tollfree_number', v)} placeholder="1800-XXX-XXXX" />
                </Field>
              </div>
              <Field label="Address">
                <Textarea value={get('contact_address')} onChange={v => update('contact_address', v)} placeholder="Full business address" rows={2} />
              </Field>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Field label="City">
                  <Input value={get('city')} onChange={v => update('city', v)} placeholder="City" />
                </Field>
                <Field label="State">
                  <Input value={get('state')} onChange={v => update('state', v)} placeholder="State" />
                </Field>
                <Field label="Pincode">
                  <Input value={get('pincode')} onChange={v => update('pincode', v)} placeholder="000000" />
                </Field>
              </div>
            </SectionCard>

            <SectionCard title="Business Details" icon="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="CIN Number">
                  <Input value={get('cin_number')} onChange={v => update('cin_number', v)} placeholder="Company CIN Number" />
                </Field>
                <Field label="GST Number">
                  <Input value={get('gst_number')} onChange={v => update('gst_number', v)} placeholder="GST Number" />
                </Field>
                <Field label="Drug License Number">
                  <Input value={get('drug_license')} onChange={v => update('drug_license', v)} placeholder="Drug License Number" />
                </Field>
                <Field label="FSSAI Number">
                  <Input value={get('fssai_number')} onChange={v => update('fssai_number', v)} placeholder="FSSAI License Number" />
                </Field>
              </div>
            </SectionCard>
          </>
        )}

        {/* ========== APPEARANCE ========== */}
        {activeTab === 'appearance' && (
          <>
            <SectionCard title="Theme Colors" icon="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm-5-6c.78 2.34 2.72 4 5 4s4.22-1.66 5-4H7z">
              <Field label="Primary Color" hint="Main brand color used across the site">
                <div className="flex items-center gap-3">
                  <input type="color" value={get('primary_color', '#16a34a')} onChange={e => update('primary_color', e.target.value)}
                    className="w-10 h-10 rounded-lg border cursor-pointer" style={{ borderColor: 'var(--border)' }} />
                  <Input value={get('primary_color', '#16a34a')} onChange={v => update('primary_color', v)} placeholder="#16a34a" />
                </div>
              </Field>
              <Field label="Color Presets" hint="Quick-select a color scheme">
                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESETS.map(preset => (
                    <button key={preset.name} onClick={() => { update('primary_color', preset.primary); update('secondary_color', preset.secondary); }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-all hover:shadow-md"
                      style={{
                        borderColor: get('primary_color') === preset.primary ? preset.primary : 'var(--border)',
                        backgroundColor: get('primary_color') === preset.primary ? preset.secondary : 'white',
                      }}>
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: preset.primary }} />
                      {preset.name}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Secondary Color">
                <div className="flex items-center gap-3">
                  <input type="color" value={get('secondary_color', '#f0fdf4')} onChange={e => update('secondary_color', e.target.value)}
                    className="w-10 h-10 rounded-lg border cursor-pointer" style={{ borderColor: 'var(--border)' }} />
                  <Input value={get('secondary_color', '#f0fdf4')} onChange={v => update('secondary_color', v)} placeholder="#f0fdf4" />
                </div>
              </Field>
            </SectionCard>

            <SectionCard title="Typography" icon="M4 7V4h16v3M9 20h6M12 4v16">
              <Field label="Header / Title Font" hint="Used for headings, titles, and navigation">
                <select value={get('header_font', 'Poppins')} onChange={e => update('header_font', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
                  style={{ borderColor: 'var(--border)', color: 'var(--foreground)', backgroundColor: 'white' }}>
                  {HEADER_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </Field>
              <Field label="Body / Text Font" hint="Used for paragraphs, descriptions, and general text">
                <select value={get('body_font', 'Inter')} onChange={e => update('body_font', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
                  style={{ borderColor: 'var(--border)', color: 'var(--foreground)', backgroundColor: 'white' }}>
                  {BODY_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </Field>
              <div className="p-4 rounded-lg border" style={{ borderColor: 'var(--border)', backgroundColor: '#f8fafc' }}>
                <p className="text-xs font-medium mb-3" style={{ color: 'var(--muted-foreground)' }}>Preview</p>
                <p style={{ fontFamily: `"${get('header_font', 'Poppins')}", sans-serif`, fontSize: '22px', fontWeight: 700, color: 'var(--foreground)', marginBottom: '8px' }}>
                  {get('header_font', 'Poppins')} — The quick brown fox jumps
                </p>
                <p style={{ fontFamily: `"${get('body_font', 'Inter')}", sans-serif`, fontSize: '15px', color: 'var(--muted-foreground)', lineHeight: 1.6 }}>
                  {get('body_font', 'Inter')} — The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.
                </p>
              </div>
            </SectionCard>

            <SectionCard title="Site Identity" icon="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z">
              <Field label="Site Logo" hint="Upload or enter URL to your logo image">
                <div className="flex gap-2">
                  <Input value={get('site_logo')} onChange={v => update('site_logo', v)} placeholder="/images/logo.png" />
                  <label className="shrink-0 px-3 py-2 rounded-lg border text-sm font-medium cursor-pointer hover:bg-gray-50 transition-colors flex items-center gap-1.5" style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                    Upload
                    <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                      const file = e.target.files?.[0]; if (!file) return
                      const fd = new FormData(); fd.append('file', file)
                      const r = await fetch('/api/upload', { method: 'POST', body: fd })
                      if (r.ok) { const d = await r.json(); update('site_logo', d.url) }
                      else alert('Upload failed')
                    }} />
                  </label>
                </div>
              </Field>
              <Field label="Favicon" hint="Small icon for browser tab (16x16 or 32x32)">
                <div className="flex gap-2">
                  <Input value={get('favicon_url')} onChange={v => update('favicon_url', v)} placeholder="/favicon.ico" />
                  <label className="shrink-0 px-3 py-2 rounded-lg border text-sm font-medium cursor-pointer hover:bg-gray-50 transition-colors flex items-center gap-1.5" style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                    Upload
                    <input type="file" accept="image/*,.ico" className="hidden" onChange={async (e) => {
                      const file = e.target.files?.[0]; if (!file) return
                      const fd = new FormData(); fd.append('file', file)
                      const r = await fetch('/api/upload', { method: 'POST', body: fd })
                      if (r.ok) { const d = await r.json(); update('favicon_url', d.url) }
                      else alert('Upload failed')
                    }} />
                  </label>
                </div>
              </Field>
              {get('site_logo') && (
                <div className="p-3 rounded-lg border" style={{ borderColor: 'var(--border)', backgroundColor: '#f8fafc' }}>
                  <p className="text-xs font-medium mb-2" style={{ color: 'var(--muted-foreground)' }}>Logo Preview</p>
                  <img src={get('site_logo')} alt="Logo preview" className="max-h-12" onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                </div>
              )}
              {get('favicon_url') && (
                <div className="p-3 rounded-lg border" style={{ borderColor: 'var(--border)', backgroundColor: '#f8fafc' }}>
                  <p className="text-xs font-medium mb-2" style={{ color: 'var(--muted-foreground)' }}>Favicon Preview</p>
                  <img src={get('favicon_url')} alt="Favicon preview" className="h-6" onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                </div>
              )}
            </SectionCard>

            <SectionCard title="Homepage Settings" icon="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Hero Title" hint="Main headline on homepage">
                  <Input value={get('hero_title')} onChange={v => update('hero_title', v)} placeholder="Welcome to Ethics Medinova" />
                </Field>
                <Field label="Hero Subtitle">
                  <Input value={get('hero_subtitle')} onChange={v => update('hero_subtitle', v)} placeholder="Trusted Pharma Manufacturing Partner" />
                </Field>
              </div>
              <Field label="Hero Background Image URL">
                <Input value={get('hero_image')} onChange={v => update('hero_image', v)} placeholder="/images/hero-bg.jpg" />
              </Field>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Primary CTA Button Text">
                  <Input value={get('cta_primary_text')} onChange={v => update('cta_primary_text', v)} placeholder="Explore Products" />
                </Field>
                <Field label="Secondary CTA Button Text">
                  <Input value={get('cta_secondary_text')} onChange={v => update('cta_secondary_text', v)} placeholder="Contact Us" />
                </Field>
              </div>
            </SectionCard>
          </>
        )}

        {/* ========== SEO ========== */}
        {activeTab === 'seo' && (
          <>
            <SectionCard title="Default SEO Settings" icon="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z">
              <p className="text-xs p-3 rounded-lg mb-2" style={{ backgroundColor: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe' }}>
                These are site-wide defaults. Individual pages and products can override these values.
              </p>
              <Field label="Default Meta Title" hint="Shown in search results (50-60 characters recommended)">
                <Input value={get('meta_title')} onChange={v => update('meta_title', v)} placeholder="Ethics Medinova - Trusted Pharma Manufacturer in India" />
              </Field>
              <Field label="Default Meta Description" hint="Shown in search results (150-160 characters recommended)">
                <Textarea value={get('meta_description')} onChange={v => update('meta_description', v)} placeholder="Ethics Medinova is a leading pharma manufacturer..." rows={3} />
              </Field>
              <Field label="Default Keywords" hint="Comma-separated keywords for meta tags">
                <Input value={get('meta_keywords')} onChange={v => update('meta_keywords', v)} placeholder="pharma manufacturer, tablet supplier, PCD pharma" />
              </Field>
            </SectionCard>

            <SectionCard title="Verification & Analytics" icon="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Google Analytics ID" hint="e.g. G-XXXXXXXXXX">
                  <Input value={get('ga_id')} onChange={v => update('ga_id', v)} placeholder="G-XXXXXXXXXX" />
                </Field>
                <Field label="Google Tag Manager ID" hint="e.g. GTM-XXXXXXX">
                  <Input value={get('gtm_id')} onChange={v => update('gtm_id', v)} placeholder="GTM-XXXXXXX" />
                </Field>
                <Field label="Google Search Console" hint="Verification meta content">
                  <Input value={get('gsc_verification')} onChange={v => update('gsc_verification', v)} placeholder="Google site verification code" />
                </Field>
                <Field label="Facebook Pixel ID">
                  <Input value={get('fb_pixel_id')} onChange={v => update('fb_pixel_id', v)} placeholder="123456789012345" />
                </Field>
              </div>
              <Field label="Custom Head Scripts" hint="Extra scripts injected in &lt;head&gt; (e.g. analytics, chat widgets)">
                <Textarea value={get('head_scripts')} onChange={v => update('head_scripts', v)} placeholder="<!-- Custom analytics or chat widget code -->" rows={4} />
              </Field>
              <Field label="Custom Footer Scripts" hint="Scripts injected before &lt;/body&gt;">
                <Textarea value={get('footer_scripts')} onChange={v => update('footer_scripts', v)} placeholder="<!-- Footer scripts -->" rows={4} />
              </Field>
            </SectionCard>

            <SectionCard title="Robots & Crawling" icon="M12 8V4H8l8 12h4v-4L12 8z">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Canonical URL" hint="Base URL without trailing slash">
                  <Input value={get('canonical_url', 'https://ethicsmedinova.com')} onChange={v => update('canonical_url', v)} placeholder="https://ethicsmedinova.com" />
                </Field>
                <Field label="Sitemap URL">
                  <Input value={get('sitemap_url', 'https://ethicsmedinova.com/sitemap.xml')} onChange={v => update('sitemap_url', v)} placeholder="https://ethicsmedinova.com/sitemap.xml" />
                </Field>
              </div>
              <Toggle checked={get('noindex') !== 'true'} onChange={v => update('noindex', v ? 'false' : 'true')} label="Allow search engines to index this site" />
            </SectionCard>
          </>
        )}

        {/* ========== SOCIAL MEDIA ========== */}
        {activeTab === 'social' && (
          <>
            <SectionCard title="Social Media Profiles" icon="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z">
              <p className="text-xs mb-3" style={{ color: 'var(--muted-foreground)' }}>
                Enter your social media profile URLs. These appear in the footer and are used for SEO.
              </p>
              {[
                { key: 'social_facebook', label: 'Facebook', domain: 'facebook.com', color: '#1877F2' },
                { key: 'social_instagram', label: 'Instagram', domain: 'instagram.com', color: '#E4405F' },
                { key: 'social_youtube', label: 'YouTube', domain: 'youtube.com', color: '#FF0000' },
                { key: 'social_linkedin', label: 'LinkedIn', domain: 'linkedin.com', color: '#0A66C2' },
                { key: 'social_twitter', label: 'Twitter / X', domain: 'x.com', color: '#000000' },
                { key: 'social_pinterest', label: 'Pinterest', domain: 'pinterest.', color: '#BD081C' },
              ].map(s => {
                const val = get(s.key)
                const err = urlErrors[s.key]
                return (
                  <div key={s.key}>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: s.color + '15' }}>
                        <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: s.color }} />
                      </div>
                      <div className="flex-1">
                        <input type="text" value={val} onChange={e => {
                          const v = e.target.value
                          update(s.key, v)
                          if (v && !v.toLowerCase().includes(s.domain)) {
                            setUrlErrors(prev => ({ ...prev, [s.key]: `Must use a valid ${s.label} URL (${s.domain})` }))
                          } else {
                            setUrlErrors(prev => { const n = { ...prev }; delete n[s.key]; return n })
                          }
                        }}
                          placeholder={`https://${s.domain}/yourpage`}
                          className="w-full px-3 py-2 text-sm border rounded-lg outline-none transition-all focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
                          style={{
                            borderColor: err ? 'var(--destructive)' : 'var(--border)',
                            color: 'var(--foreground)', backgroundColor: 'white'
                          }} />
                        {err && <p className="text-xs mt-1" style={{ color: 'var(--destructive)' }}>{err}</p>}
                      </div>
                      <span className="text-xs font-medium w-20 text-right shrink-0" style={{ color: 'var(--muted-foreground)' }}>{s.label}</span>
                    </div>
                  </div>
                )
              })}
            </SectionCard>

            <SectionCard title="Google Business Profile" icon="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Google Maps Embed URL" hint="From Google Maps share > embed">
                  <Input value={get('google_maps_embed')} onChange={v => update('google_maps_embed', v)} placeholder="https://www.google.com/maps/embed?pb=..." />
                </Field>
                <Field label="Google Maps Link" hint="Direct link for 'View on Maps' button">
                  <Input value={get('google_maps_link')} onChange={v => update('google_maps_link', v)} placeholder="https://maps.app.goo.gl/..." />
                </Field>
                <Field label="GMB Profile URL">
                  <Input value={get('gmb_url')} onChange={v => update('gmb_url', v)} placeholder="https://business.google.com/..." />
                </Field>
                <Field label="Google Place ID" hint="For reviews widget">
                  <Input value={get('gmb_place_id')} onChange={v => update('gmb_place_id', v)} placeholder="ChIJ..." />
                </Field>
              </div>
            </SectionCard>

            <SectionCard title="Schema / Structured Data" icon="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Organization Name" hint="Used in Organization schema">
                  <Input value={get('schema_org_name', get('company_name', 'Ethics Medinova'))} onChange={v => update('schema_org_name', v)} placeholder="Ethics Medinova" />
                </Field>
                <Field label="Organization Logo URL">
                  <Input value={get('schema_org_logo')} onChange={v => update('schema_org_logo', v)} placeholder="https://ethicsmedinova.com/images/logo.png" />
                </Field>
              </div>
            </SectionCard>
          </>
        )}

        {/* ========== CONTACT ========== */}
        {activeTab === 'contact' && (
          <>
            <SectionCard title="Enquiry Form Settings" icon="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z">
              <Toggle checked={get('enquiry_form_enabled', 'true') !== 'false'} onChange={v => update('enquiry_form_enabled', v ? 'true' : 'false')} label="Enable contact / enquiry form" />
              <Toggle checked={get('enquiry_auto_reply', 'false') === 'true'} onChange={v => update('enquiry_auto_reply', v ? 'true' : 'false')} label="Send auto-reply to enquiry submissions" />
              <Field label="Enquiry Notification Email" hint="Where enquiry notifications are sent">
                <Input value={get('enquiry_notify_email', get('contact_email'))} onChange={v => update('enquiry_notify_email', v)} placeholder="sales@ethicsmedinova.com" type="email" />
              </Field>
              <Field label="Success Message" hint="Message shown after successful form submission">
                <Input value={get('enquiry_success_msg', 'Thank you! We will get back to you within 24 hours.')} onChange={v => update('enquiry_success_msg', v)} />
              </Field>
            </SectionCard>

            <SectionCard title="WhatsApp Settings" icon="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z">
              <Field label="WhatsApp Chat Link" hint="Full wa.me link with message">
                <Input value={get('whatsapp_chat_link')} onChange={v => update('whatsapp_chat_link', v)} placeholder="https://wa.me/919876543210?text=Hi%20I%20need%20info" />
              </Field>
              <Field label="Pre-filled Message">
                <Textarea value={get('whatsapp_message')} onChange={v => update('whatsapp_message', v)} placeholder="Hello, I am interested in your pharma products. Please share the catalogue." rows={2} />
              </Field>
            </SectionCard>

            <SectionCard title="Map Settings" icon="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z">
              <Field label="Google Maps Embed URL" hint="For contact page map">
                <Input value={get('google_maps_embed')} onChange={v => update('google_maps_embed', v)} placeholder="https://www.google.com/maps/embed?pb=..." />
              </Field>
              <Field label="Map Default Latitude">
                <Input value={get('map_lat')} onChange={v => update('map_lat', v)} placeholder="28.6139" />
              </Field>
              <Field label="Map Default Longitude">
                <Input value={get('map_lng')} onChange={v => update('map_lng', v)} placeholder="77.2090" />
              </Field>
            </SectionCard>
          </>
        )}

        {/* ========== EMAIL ========== */}
        {activeTab === 'email' && (
          <>
            <SectionCard title="SMTP Configuration" icon="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z">
              <p className="text-xs p-3 rounded-lg mb-2" style={{ backgroundColor: '#fff7ed', color: '#9a3412', border: '1px solid #fed7aa' }}>
                Configure SMTP for enquiry notifications and auto-replies. Use an app password for Gmail accounts.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="SMTP Host">
                  <Input value={get('smtp_host')} onChange={v => update('smtp_host', v)} placeholder="smtp.gmail.com" />
                </Field>
                <Field label="SMTP Port">
                  <Input value={get('smtp_port', '587')} onChange={v => update('smtp_port', v)} placeholder="587" />
                </Field>
                <Field label="SMTP Username">
                  <Input value={get('smtp_user')} onChange={v => update('smtp_user', v)} placeholder="your-email@gmail.com" />
                </Field>
                <Field label="SMTP Password">
                  <div className="relative">
                    <input type={showSmtpPass ? 'text' : 'password'} value={get('smtp_pass')} onChange={e => update('smtp_pass', e.target.value)}
                      placeholder="App password"
                      className="w-full px-3 py-2 pr-16 text-sm border rounded-lg outline-none transition-all focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
                      style={{ borderColor: 'var(--border)', color: 'var(--foreground)', backgroundColor: 'white' }} />
                    <button type="button" onClick={() => setShowSmtpPass(!showSmtpPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium" style={{ color: 'var(--muted-foreground)' }}>
                      {showSmtpPass ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </Field>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="From Name" hint="Name shown as sender">
                  <Input value={get('smtp_from_name', get('company_name', 'Ethics Medinova'))} onChange={v => update('smtp_from_name', v)} placeholder="Ethics Medinova" />
                </Field>
                <Field label="From Email">
                  <Input value={get('smtp_from_email')} onChange={v => update('smtp_from_email', v)} placeholder="noreply@ethicsmedinova.com" type="email" />
                </Field>
              </div>
            </SectionCard>

            <SectionCard title="Email Templates" icon="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9">
              <Field label="Enquiry Notification Subject">
                <Input value={get('email_enquiry_subject', 'New Enquiry from Website')} onChange={v => update('email_enquiry_subject', v)} />
              </Field>
              <Field label="Auto-Reply Subject" hint="For enquiry auto-reply emails">
                <Input value={get('email_autoreply_subject', 'Thank you for contacting Ethics Medinova')} onChange={v => update('email_autoreply_subject', v)} />
              </Field>
              <Field label="Auto-Reply Body" hint="HTML allowed. Use {name} for recipient name placeholder.">
                <Textarea value={get('email_autoreply_body', 'Dear {name},\n\nThank you for your enquiry. Our team will get back to you within 24 hours.\n\nBest regards,\nEthics Medinova Team')} onChange={v => update('email_autoreply_body', v)} rows={6} />
              </Field>
            </SectionCard>
          </>
        )}

        {/* ========== FOOTER ========== */}
        {activeTab === 'footer' && (
          <>
            <SectionCard title="Footer Content" icon="M3 21h18M9 8h1M9 12h1M9 16h1M14 8h1M14 12h1M14 16h1M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16">
              <Field label="Footer Description" hint="Short text in the footer sidebar">
                <Textarea value={get('footer_description', 'Ethics Medinova is a leading pharmaceutical manufacturer committed to quality and innovation.')} onChange={v => update('footer_description', v)} rows={3} />
              </Field>
              <Field label="Copyright Text">
                <Input value={get('footer_copyright', '\u00a9 2026 Ethics Medinova. All rights reserved.')} onChange={v => update('footer_copyright', v)} />
              </Field>
            </SectionCard>

            <SectionCard title="Footer Links Section" icon="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71">
              <p className="text-xs mb-3" style={{ color: 'var(--muted-foreground)' }}>
                These are informational links shown in the footer. Navigation links are managed in the <a href="/admin/menu" className="underline font-semibold" style={{ color: 'var(--primary)' }}>Menu Manager</a>.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="About Us Page URL">
                  <Input value={get('footer_about_url', '/about-us')} onChange={v => update('footer_about_url', v)} />
                </Field>
                <Field label="Privacy Policy URL">
                  <Input value={get('footer_privacy_url', '/privacy-policy')} onChange={v => update('footer_privacy_url', v)} />
                </Field>
                <Field label="Terms & Conditions URL">
                  <Input value={get('footer_terms_url', '/terms')} onChange={v => update('footer_terms_url', v)} />
                </Field>
                <Field label="Blog URL">
                  <Input value={get('footer_blog_url', '/blog')} onChange={v => update('footer_blog_url', v)} />
                </Field>
              </div>
            </SectionCard>

            <SectionCard title="Footer Badges & Certifications" icon="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z">
              <Field label="Certification Badge 1 URL">
                <Input value={get('badge_1_url')} onChange={v => update('badge_1_url', v)} placeholder="/images/iso-badge.png" />
              </Field>
              <Field label="Certification Badge 2 URL">
                <Input value={get('badge_2_url')} onChange={v => update('badge_2_url', v)} placeholder="/images/who-badge.png" />
              </Field>
              <Field label="Certification Badge 3 URL">
                <Input value={get('badge_3_url')} onChange={v => update('badge_3_url', v)} placeholder="/images/gmp-badge.png" />
              </Field>
            </SectionCard>
          </>
        )}

        {/* ========== API KEYS ========== */}
        {activeTab === 'api' && (
          <>
            <SectionCard title="Google OAuth (GMB)" icon="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z">
              <div className="p-3 rounded-lg text-xs mb-3" style={{ backgroundColor: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe' }}>
                <p className="font-semibold mb-1">Setup Steps:</p>
                <ol className="list-decimal list-inside space-y-0.5">
                  <li>Go to <a href="https://console.cloud.google.com/apis/credentials" target="_blank" className="underline font-semibold">Google Cloud Console</a></li>
                  <li>Create OAuth 2.0 Client ID (Web application)</li>
                  <li>Add Redirect URI: <code className="px-1 rounded bg-blue-100">{baseUrl}/api/auth/google/callback</code></li>
                  <li>Enable &quot;Google Business Profile API&quot;</li>
                </ol>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Google Client ID">
                  <Input value={get('google_client_id')} onChange={v => update('google_client_id', v)} placeholder="xxxx.apps.googleusercontent.com" />
                </Field>
                <Field label="Google Client Secret">
                  <div className="relative">
                    <input type={showGoogleSecret ? 'text' : 'password'} value={get('google_client_secret')} onChange={e => update('google_client_secret', e.target.value)}
                      placeholder="GOCSPX-..."
                      className="w-full px-3 py-2 pr-16 text-sm border rounded-lg outline-none transition-all focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
                      style={{ borderColor: 'var(--border)', color: 'var(--foreground)', backgroundColor: 'white' }} />
                    <button type="button" onClick={() => setShowGoogleSecret(!showGoogleSecret)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium" style={{ color: 'var(--muted-foreground)' }}>
                      {showGoogleSecret ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </Field>
              </div>
            </SectionCard>

            <SectionCard title="Facebook / Instagram OAuth" icon="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z">
              <div className="p-3 rounded-lg text-xs mb-3" style={{ backgroundColor: '#fff3e0', color: '#e65100', border: '1px solid #ffcc80' }}>
                <p className="font-semibold mb-1">Setup Steps:</p>
                <ol className="list-decimal list-inside space-y-0.5">
                  <li>Go to <a href="https://developers.facebook.com/apps/" target="_blank" className="underline font-semibold">Facebook Developers</a></li>
                  <li>Create App (type: Business) and add Facebook Login product</li>
                  <li>Set Redirect URI: <code className="px-1 rounded bg-orange-100">{baseUrl}/api/auth/facebook/callback</code></li>
                  <li>Request: <code className="px-1 rounded bg-orange-100">pages_show_list, pages_read_engagement, instagram_basic</code></li>
                </ol>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Facebook App ID">
                  <Input value={get('facebook_app_id')} onChange={v => update('facebook_app_id', v)} placeholder="123456789012345" />
                </Field>
                <Field label="Facebook App Secret">
                  <div className="relative">
                    <input type={showFacebookSecret ? 'text' : 'password'} value={get('facebook_app_secret')} onChange={e => update('facebook_app_secret', e.target.value)}
                      placeholder="abc123..."
                      className="w-full px-3 py-2 pr-16 text-sm border rounded-lg outline-none transition-all focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      style={{ borderColor: 'var(--border)', color: 'var(--foreground)', backgroundColor: 'white' }} />
                    <button type="button" onClick={() => setShowFacebookSecret(!showFacebookSecret)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium" style={{ color: 'var(--muted-foreground)' }}>
                      {showFacebookSecret ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </Field>
              </div>
            </SectionCard>

            <SectionCard title="System Info" icon="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Admin Panel URL</p>
                  <p className="text-sm font-mono px-3 py-2 rounded-lg border" style={{ borderColor: 'var(--border)', backgroundColor: '#f8fafc' }}>{baseUrl}/admin</p>
                </div>
                <div>
                  <p className="text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Frontend URL</p>
                  <p className="text-sm font-mono px-3 py-2 rounded-lg border" style={{ borderColor: 'var(--border)', backgroundColor: '#f8fafc' }}>{process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'}</p>
                </div>
                <div>
                  <p className="text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>API Base URL</p>
                  <p className="text-sm font-mono px-3 py-2 rounded-lg border" style={{ borderColor: 'var(--border)', backgroundColor: '#f8fafc' }}>{baseUrl}/api</p>
                </div>
                <div>
                  <p className="text-xs font-medium mb-1" style={{ color: 'var(--muted-foreground)' }}>Tracking Script</p>
                  <p className="text-sm font-mono px-3 py-2 rounded-lg border truncate" style={{ borderColor: 'var(--border)', backgroundColor: '#f8fafc' }}>{baseUrl}/vi-track.js</p>
                </div>
              </div>
            </SectionCard>
          </>
        )}

        {/* ========== ROBOTS.TXT ========== */}
        {activeTab === 'robots' && (
          <>
            <SectionCard title="Search Engine Crawler Rules" icon="M12 8V4H8l8 12h4v-4L12 8z">
              <div className="p-3 rounded-lg text-xs mb-4" style={{ backgroundColor: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}>
                <p className="font-semibold mb-1">Available Directives:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li><code className="px-1 rounded bg-green-100">User-agent:</code> - Which crawler the rule applies to (* for all)</li>
                  <li><code className="px-1 rounded bg-green-100">Allow:</code> - Paths the crawler is allowed to index</li>
                  <li><code className="px-1 rounded bg-green-100">Disallow:</code> - Paths the crawler should not access</li>
                  <li><code className="px-1 rounded bg-green-100">Sitemap:</code> - URL of your XML sitemap</li>
                </ul>
              </div>

              {robotsLoading ? (
                <div className="flex items-center gap-2 py-8 justify-center">
                  <div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: 'var(--primary)', borderTopColor: 'transparent' }} />
                  <span className="text-sm" style={{ color: 'var(--muted-foreground)' }}>Loading robots.txt...</span>
                </div>
              ) : (
                <>
                  <label className="text-xs font-semibold mb-2 block" style={{ color: 'var(--foreground)' }}>robots.txt Content</label>
                  <textarea value={robotsContent} onChange={e => { setRobotsContent(e.target.value); setRobotsSaved(false) }} rows={16} spellCheck={false}
                    className="w-full px-4 py-3 text-sm border rounded-lg outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-mono leading-relaxed"
                    style={{ borderColor: 'var(--border)', color: 'var(--foreground)', backgroundColor: 'var(--background)', resize: 'vertical' }} />
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-4 text-xs" style={{ color: 'var(--muted-foreground)' }}>
                      <span>{robotsContent.split('\n').length} lines</span>
                      <span>{robotsContent.length} characters</span>
                    </div>
                    <button onClick={saveRobots}
                      className="px-5 py-2 text-sm font-medium text-white rounded-lg transition-all hover:opacity-90"
                      style={{ backgroundColor: 'var(--primary)' }}>
                      {robotsSaved ? 'Saved!' : 'Save robots.txt'}
                    </button>
                  </div>
                </>
              )}
            </SectionCard>
          </>
        )}
      </div>

      {/* Bottom Save Bar */}
      {can('settings:write') && (
      <div className="flex items-center justify-between bg-white rounded-xl border shadow-sm p-5 mt-6 mb-8" style={{ borderColor: 'var(--border)' }}>
        <div>
          {saved && <p className="text-sm font-medium flex items-center gap-1.5" style={{ color: '#16a34a' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6L9 17l-5-5" /></svg>
            Settings saved successfully
          </p>}
          {!saved && <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>All changes are stored in the database and applied immediately</p>}
        </div>
        <button onClick={save} disabled={saving}
          className="px-6 py-2.5 text-sm font-medium text-white rounded-lg transition-all hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: 'var(--primary)' }}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
      )}
    </div>
  )
}
