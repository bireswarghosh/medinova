'use client'
import { useState, useCallback, useRef } from 'react'
import { usePermissions } from '../usePermissions'
import SocialGMBAudit from './social-gmb-audit'

interface ParamResult {
  passed: boolean; value: string; detail: string
  canFix: boolean; fixType: 'auto' | 'manual' | 'guide'
  fixTitle: string; fixGuide: string; fixAction: string
}
interface CategoryResult { earned: number; max: number; params: Record<string, ParamResult> }
interface AuditResult {
  url: string; fetchedAt: string; htmlPath: string | null
  categories: Record<string, CategoryResult>
  pagespeed: { performance: number; accessibility: number; bestPractices: number; seo: number; fcp: string; lcp: string; tbt: number; cls: number; si: string; ttfb: string } | null
  raw: { title: string; metaDescription: string; h1Count: number; h2Count: number; imageCount: number; imagesWithoutAlt: number; linkCount: number; internalLinks: number; externalLinks: number; wordCount: number; hasViewport: boolean; hasCanonical: boolean; hasSitemap: boolean; hasRobotsTxt: boolean; hasSchema: boolean; hasOG: boolean; hasTwitter: boolean; hasHTTPS: boolean; hasFavicon: boolean; htmlSize: number; scriptCount: number; stylesheetCount: number }
}

const categoryMeta: Record<string, { icon: string; color: string; desc: string }> = {
  'Domain Authority & Trust': { icon: '🏛️', color: 'from-indigo-500 to-indigo-600', desc: 'Domain reputation and trust signals' },
  'Technical SEO Foundation': { icon: '⚙️', color: 'from-blue-500 to-blue-600', desc: 'Sitemap, robots, canonicals, URLs' },
  'Content Quality & Relevance': { icon: '📝', color: 'from-emerald-500 to-emerald-600', desc: 'Titles, descriptions, headings, word count' },
  'Keyword Optimization': { icon: '🔑', color: 'from-amber-500 to-amber-600', desc: 'Keyword placement in key tags' },
  'Mobile Responsiveness': { icon: '📱', color: 'from-cyan-500 to-cyan-600', desc: 'Viewport, mobile-friendly configuration' },
  'Page Speed & Performance': { icon: '⚡', color: 'from-yellow-500 to-orange-500', desc: 'Core Web Vitals from PageSpeed Insights' },
  'Security & HTTPS': { icon: '🔒', color: 'from-red-500 to-red-600', desc: 'HTTPS, HSTS, mixed content' },
  'Social Media Integration': { icon: '🌐', color: 'from-violet-500 to-violet-600', desc: 'Open Graph, Twitter Cards' },
  'Local SEO': { icon: '📍', color: 'from-pink-500 to-pink-600', desc: 'LocalBusiness schema, NAP, location' },
  'Backlink Profile': { icon: '🔗', color: 'from-teal-500 to-teal-600', desc: 'Internal and external link structure' },
  'Schema & Structured Data': { icon: '🏷️', color: 'from-fuchsia-500 to-fuchsia-600', desc: 'JSON-LD, Organization, Product schema' },
  'Image Optimization': { icon: '🖼️', color: 'from-lime-500 to-lime-600', desc: 'Alt text, formats, lazy loading' },
  'Internal Linking': { icon: '🔀', color: 'from-sky-500 to-sky-600', desc: 'Link structure and navigation' },
  'User Experience (UX)': { icon: '✨', color: 'from-rose-500 to-rose-600', desc: 'Readability, hierarchy, page weight' },
}

const gradeScale = [
  { grade: 'A+', min: 95, max: 100, label: 'Exceptional', color: '#10b981' },
  { grade: 'A', min: 85, max: 94, label: 'Excellent', color: '#22c55e' },
  { grade: 'B+', min: 75, max: 84, label: 'Very Good', color: '#84cc16' },
  { grade: 'B', min: 65, max: 74, label: 'Good', color: '#eab308' },
  { grade: 'C+', min: 55, max: 64, label: 'Above Average', color: '#f97316' },
  { grade: 'C', min: 45, max: 54, label: 'Average', color: '#f97316' },
  { grade: 'D', min: 30, max: 44, label: 'Below Average', color: '#ef4444' },
  { grade: 'F', min: 0, max: 29, label: 'Poor', color: '#dc2626' },
]

function getGrade(score: number) { return gradeScale.find(g => score >= g.min && score <= g.max) || gradeScale[gradeScale.length - 1] }
function scoreColor(pct: number) { if (pct >= 85) return '#10b981'; if (pct >= 70) return '#84cc16'; if (pct >= 50) return '#eab308'; return '#ef4444' }

const fixIdMap: Record<string, string> = {
  'Favicon present': 'add_favicon', 'Sitemap reference': 'add_sitemap_ref', 'Robots directives': 'add_robots',
  'Canonical tag': 'fix_canonical', 'Title tag present & length': 'fix_title', 'Meta description present & length': 'fix_description',
  'Viewport meta tag': 'add_viewport', 'Open Graph tags': 'add_og_tags', 'Twitter Card tags': 'add_twitter_tags',
  'Lazy loading': 'add_lazy_loading', 'Heading hierarchy (H1-H6)': 'add_h1_tag',
}

export default function SEOAuditPage() {
  const { can } = usePermissions()
  const [url, setUrl] = useState(process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com')
  const [result, setResult] = useState<AuditResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [scanPhase, setScanPhase] = useState('')
  const [psLoading, setPsLoading] = useState(false)
  const [history, setHistory] = useState<{ url: string; score: number; grade: string; time: string }[]>([])
  const [expandedCat, setExpandedCat] = useState<string | null>(null)
  const [guideParam, setGuideParam] = useState<string | null>(null)
  const [fixing, setFixing] = useState<string | null>(null)
  const [fixResults, setFixResults] = useState<Record<string, { status: string; message: string }[]>>({})
  const [selectedFixes, setSelectedFixes] = useState<Set<string>>(new Set())
  const [bulkFixing, setBulkFixing] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const runScan = useCallback(async (targetUrl: string) => {
    if (abortRef.current) abortRef.current.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setLoading(true); setPsLoading(true); setError(''); setResult(null); setFixResults({}); setSelectedFixes(new Set())
    setScanPhase('Fetching HTML...')
    try {
      const phases = ['Fetching HTML...', 'Parsing meta tags...', 'Checking SEO parameters...', 'Scoring results...']
      let pi = 0
      const phaseTimer = setInterval(() => { pi = Math.min(pi + 1, phases.length - 1); setScanPhase(phases[pi]) }, 2000)
      const res = await fetch(`/api/seo/audit?url=${encodeURIComponent(targetUrl)}`, { signal: ctrl.signal })
      clearInterval(phaseTimer)
      if (!res.ok) { const d = await res.json().catch(() => ({ error: 'Scan failed' })); throw new Error(d.error || `HTTP ${res.status}`) }
      const data: AuditResult = await res.json()
      setResult(data); setLoading(false)
      let totalE = 0, totalM = 0
      Object.values(data.categories).forEach(c => { totalE += c.earned; totalM += c.max })
      const score = totalM > 0 ? Math.round((totalE / totalM) * 100) : 0
      setHistory(prev => [{ url: targetUrl, score, grade: getGrade(score).grade, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 10))
      setScanPhase('Running PageSpeed Insights...')
      try {
        const psRes = await fetch(`/api/seo/pagespeed?url=${encodeURIComponent(targetUrl)}`, { signal: ctrl.signal })
        if (psRes.ok) {
          const ps = await psRes.json()
          setResult(prev => {
            if (!prev) return prev
            const updated = { ...prev, pagespeed: ps }
            const psCat = updated.categories['Page Speed & Performance']
            if (psCat && ps) {
              const lcpOk = ps.lcp !== 'N/A' && parseFloat(ps.lcp) <= 2500
              const tbtOk = ps.tbt <= 200; const clsOk = ps.cls <= 0.1; const fcpOk = ps.fcp !== 'N/A' && parseFloat(ps.fcp) <= 1800
              psCat.params = {
                'Largest Contentful Paint (LCP)': { ...psCat.params['Largest Contentful Paint (LCP)'], passed: lcpOk, value: ps.lcp, detail: lcpOk ? 'Good — under 2.5s' : 'Needs improvement — over 2.5s' },
                'Total Blocking Time (TBT)': { ...psCat.params['Total Blocking Time (TBT)'], passed: tbtOk, value: `${Math.round(ps.tbt)}ms`, detail: tbtOk ? 'Good — under 200ms' : 'Needs improvement' },
                'Cumulative Layout Shift (CLS)': { ...psCat.params['Cumulative Layout Shift (CLS)'], passed: clsOk, value: ps.cls.toFixed(3), detail: clsOk ? 'Good — under 0.1' : 'Needs improvement — over 0.1' },
                'First Contentful Paint (FCP)': { ...psCat.params['First Contentful Paint (FCP)'], passed: fcpOk, value: ps.fcp, detail: fcpOk ? 'Good — under 1.8s' : 'Needs improvement' },
              }
              psCat.earned = Object.values(psCat.params).filter((p: any) => p.passed).length
            }
            return updated
          })
        }
      } catch {}
      setScanPhase('Complete')
    } catch (err: any) { if (err.name !== 'AbortError') setError(err.message || 'Scan failed') } finally { setLoading(false); setPsLoading(false) }
  }, [])

  async function applyFix(fixId: string) {
    if (!result) return
    setFixing(fixId)
    try {
      const res = await fetch('/api/seo/fix', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: result.url, fixes: [fixId] }),
      })
      const data = await res.json()
      if (res.ok) {
        setFixResults(prev => ({ ...prev, [fixId]: data.results }))
      } else {
        setFixResults(prev => ({ ...prev, [fixId]: [{ fixId, status: 'error', message: data.error }] }))
      }
    } catch (err: any) {
      setFixResults(prev => ({ ...prev, [fixId]: [{ fixId, status: 'error', message: err.message }] }))
    } finally { setFixing(null) }
  }

  async function applyBulkFixes() {
    if (!result || selectedFixes.size === 0) return
    setBulkFixing(true)
    try {
      const autoFixIds = Array.from(selectedFixes).filter(id => id.startsWith('auto:')).map(id => id.replace('auto:', ''))
      if (autoFixIds.length > 0) {
        const res = await fetch('/api/seo/fix', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: result.url, fixes: autoFixIds }),
        })
        const data = await res.json()
        if (res.ok) {
          const newResults: Record<string, any[]> = {}
          data.results.forEach((r: any) => { newResults[r.fixId] = [r] })
          setFixResults(prev => ({ ...prev, ...newResults }))
        }
      }
      setSelectedFixes(new Set())
    } catch (err: any) { setError(err.message) } finally { setBulkFixing(false) }
  }

  function toggleFixSelection(fixId: string) {
    setSelectedFixes(prev => {
      const next = new Set(prev)
      const key = `auto:${fixId}`
      if (next.has(key)) next.delete(key); else next.add(key)
      return next
    })
  }

  function totalEarned() { if (!result) return 0; let s = 0; Object.values(result.categories).forEach(c => { s += c.earned }); return s }
  function totalMax() { if (!result) return 0; let s = 0; Object.values(result.categories).forEach(c => { s += c.max }); return s }
  function totalPassed() { if (!result) return 0; let s = 0; Object.values(result.categories).forEach(c => { Object.values(c.params).forEach(p => { if (p.passed) s++ }) }); return s }
  function totalParams() { if (!result) return 0; let s = 0; Object.values(result.categories).forEach(c => { s += Object.keys(c.params).length }); return s }
  function autoFixableCount() { if (!result) return 0; let s = 0; Object.values(result.categories).forEach(c => { Object.values(c.params).forEach(p => { if (!p.passed && p.canFix && p.fixType === 'auto') s++ }) }); return s }

  const total = totalEarned(), maxT = totalMax(), pct = maxT > 0 ? Math.round((total / maxT) * 100) : 0, grade = getGrade(pct)

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>SEO Audit Scorecard</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>Real-time SEO analysis with auto-fix — 14 categories, 100 marks</p>
      </div>

      {/* URL Input */}
      <div className="bg-white rounded-xl border shadow-sm p-5 mb-6" style={{ borderColor: 'var(--border)' }}>
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="flex-1 relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted-foreground)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            </span>
            <input ref={inputRef} type="url" value={url} onChange={e => setUrl(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && url.trim()) runScan(url.trim()) }}
              placeholder="Enter URL to audit (e.g. https://ethicsmedinova.com)" disabled={loading}
              className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all disabled:opacity-50"
              style={{ borderColor: 'var(--border)', color: 'var(--foreground)', backgroundColor: 'var(--background)' }} />
          </div>
          <button onClick={() => url.trim() && runScan(url.trim())} disabled={loading || !url.trim()}
            className="px-5 py-2.5 text-sm font-medium text-white rounded-lg transition-all hover:opacity-90 disabled:opacity-50 flex items-center gap-2 shrink-0"
            style={{ backgroundColor: 'var(--primary)' }}>
            {loading ? (<><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Scanning...</>) :
            (<><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>Scan Now</>)}
          </button>
          {result && <button onClick={() => url.trim() && runScan(url.trim())} disabled={loading}
            className="px-4 py-2.5 text-sm font-medium rounded-lg border transition-all hover:bg-gray-50 disabled:opacity-50 flex items-center gap-1.5 shrink-0"
            style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>Re-scan</button>}
        </div>
        {loading && <div className="mt-4 flex items-center gap-3"><div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 animate-pulse" style={{ width: '60%' }} /></div><span className="text-xs font-medium shrink-0" style={{ color: 'var(--primary)' }}>{scanPhase}</span></div>}
        {error && <div className="mt-3 px-4 py-3 rounded-lg text-sm flex items-center gap-2" style={{ backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>{error}</div>}
        {history.length > 0 && !loading && <div className="mt-4 flex flex-wrap gap-2">{history.map((h, i) => (<button key={i} onClick={() => { setUrl(h.url); runScan(h.url) }} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:shadow-sm" style={{ backgroundColor: '#f3f4f6', color: 'var(--foreground)' }}><span className="w-2 h-2 rounded-full" style={{ backgroundColor: getGrade(h.score).color }} /><span className="truncate max-w-[180px]">{new URL(h.url).hostname}</span><span style={{ color: getGrade(h.score).color }}>{h.grade}</span><span className="opacity-40">{h.time}</span></button>))}</div>}
      </div>

      {/* Loading Skeleton */}
      {loading && <div className="space-y-4"><div className="bg-white rounded-xl border shadow-sm p-6 animate-pulse" style={{ borderColor: 'var(--border)' }}><div className="flex items-center gap-6"><div className="w-40 h-40 rounded-full bg-gray-200" /><div className="flex-1 space-y-3"><div className="h-8 bg-gray-200 rounded w-32" /><div className="h-4 bg-gray-200 rounded w-64" /></div></div></div></div>}

      {/* Results */}
      {result && !loading && <>
        {/* PageSpeed Panel */}
        {result.pagespeed && <div className="bg-white rounded-xl border shadow-sm p-6 mb-6" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2 mb-4"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg><h2 className="text-base font-semibold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>PageSpeed Insights</h2></div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
            {[{ label: 'Performance', value: result.pagespeed.performance, color: scoreColor(result.pagespeed.performance) }, { label: 'Accessibility', value: result.pagespeed.accessibility, color: scoreColor(result.pagespeed.accessibility) }, { label: 'Best Practices', value: result.pagespeed.bestPractices, color: scoreColor(result.pagespeed.bestPractices) }, { label: 'SEO', value: result.pagespeed.seo, color: scoreColor(result.pagespeed.seo) }].map(item => (
              <div key={item.label} className="text-center"><div className="relative w-20 h-20 mx-auto mb-2"><svg viewBox="0 0 80 80" className="w-full h-full -rotate-90"><circle cx="40" cy="40" r="34" fill="none" stroke="#e5e7eb" strokeWidth="6" /><circle cx="40" cy="40" r="34" fill="none" stroke={item.color} strokeWidth="6" strokeDasharray={`${(item.value / 100) * 213.6} 213.6`} strokeLinecap="round" /></svg><div className="absolute inset-0 flex items-center justify-center"><span className="text-lg font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: item.color }}>{item.value}</span></div></div><p className="text-xs font-medium" style={{ color: 'var(--foreground)' }}>{item.label}</p></div>
            ))}
          </div>
        </div>}

        {/* Overall Score */}
        <div className="bg-white rounded-xl border shadow-sm p-6 mb-6" style={{ borderColor: 'var(--border)' }}>
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="relative w-40 h-40 shrink-0">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90"><circle cx="60" cy="60" r="52" fill="none" stroke="#e5e7eb" strokeWidth="10" /><circle cx="60" cy="60" r="52" fill="none" stroke={grade.color} strokeWidth="10" strokeDasharray={`${(pct / 100) * 326.73} 326.73`} strokeLinecap="round" /></svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-3xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: grade.color }}>{total}</span><span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>/ {maxT}</span></div>
            </div>
            <div className="flex-1 text-center md:text-left">
              <div className="flex items-center gap-3 justify-center md:justify-start mb-2">
                <span className="text-5xl font-black" style={{ fontFamily: 'Outfit, sans-serif', color: grade.color }}>{grade.grade}</span>
                <span className="px-3 py-1 rounded-full text-sm font-semibold text-white" style={{ backgroundColor: grade.color }}>{grade.label}</span>
              </div>
              <p className="text-sm mb-3" style={{ color: 'var(--muted-foreground)' }}>Scanned <strong style={{ color: 'var(--foreground)' }}>{result.url}</strong> — {result.htmlPath ? `File: ${result.htmlPath.split('\\').pop()}` : 'External URL'}</p>
              <div className="flex flex-wrap gap-1.5 justify-center md:justify-start">{gradeScale.map(g => (<div key={g.grade} className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium" style={{ backgroundColor: pct >= g.min && pct <= g.max ? g.color + '18' : '#f3f4f6', color: pct >= g.min && pct <= g.max ? g.color : '#9ca3af', border: pct >= g.min && pct <= g.max ? `1px solid ${g.color}40` : '1px solid transparent' }}><span className="font-bold">{g.grade}</span><span className="opacity-60">{g.min}-{g.max}</span></div>))}</div>
            </div>
          </div>
        </div>

        {/* Quick Info Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[{ label: 'Title', value: result.raw.title ? `"${result.raw.title.substring(0, 35)}${result.raw.title.length > 35 ? '...' : ''}"` : 'Missing', ok: result.raw.title.length > 10 }, { label: 'Meta Description', value: result.raw.metaDescription ? `${result.raw.metaDescription.length} chars` : 'Missing', ok: result.raw.metaDescription.length > 70 }, { label: 'H1 Tags', value: `${result.raw.h1Count} found`, ok: result.raw.h1Count >= 1 && result.raw.h1Count <= 3 }, { label: 'Word Count', value: `${result.raw.wordCount.toLocaleString()} words`, ok: result.raw.wordCount >= 300 }].map(item => (
            <div key={item.label} className="px-4 py-3 rounded-lg border" style={{ borderColor: item.ok ? '#10b98130' : '#ef444430', backgroundColor: item.ok ? '#10b98108' : '#ef444408' }}><p className="text-xs font-medium" style={{ color: 'var(--muted-foreground)' }}>{item.label}</p><p className="text-sm font-semibold mt-0.5 truncate" style={{ color: item.ok ? '#10b981' : '#ef4444' }}>{item.value}</p></div>
          ))}
        </div>

        {/* Bulk Fix Bar */}
        {autoFixableCount() > 0 && can('seo:write') && <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500 flex items-center justify-center text-white"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg></div>
            <div><p className="text-sm font-semibold" style={{ color: '#1e40af' }}>{autoFixableCount()} issues can be auto-fixed</p><p className="text-xs" style={{ color: '#3b82f6' }}>Select issues below and click Apply Fix, or use the bulk fix button</p></div>
          </div>
          <button onClick={applyBulkFixes} disabled={bulkFixing || selectedFixes.size === 0}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center gap-2">
            {bulkFixing ? 'Applying...' : `Fix Selected (${selectedFixes.size})`}
          </button>
        </div>}

        {/* Fix Results Banner */}
        {Object.keys(fixResults).length > 0 && <div className="bg-green-50 rounded-xl border border-green-200 p-4 mb-6">
          <div className="flex items-center gap-2 mb-2"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg><span className="text-sm font-semibold" style={{ color: '#16a34a' }}>Fixes Applied</span></div>
          {Object.entries(fixResults).map(([fixId, results]) => results.map((r, i) => (
            <div key={`${fixId}-${i}`} className="flex items-center gap-2 py-1 text-xs" style={{ color: r.status === 'applied' ? '#16a34a' : r.status === 'skipped' ? '#ca8a04' : '#dc2626' }}>
              <span className="font-mono">{r.status === 'applied' ? '✓' : r.status === 'skipped' ? '—' : '✗'}</span>
              <span>{r.message}</span>
            </div>
          )))}
          <p className="text-xs mt-2" style={{ color: '#6b7280' }}>Re-scan to see updated scores. Backups created automatically.</p>
        </div>}

        {/* Category Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {Object.entries(result.categories).map(([catName, catData]) => {
            const meta = categoryMeta[catName] || { icon: '📋', color: 'from-gray-500 to-gray-600', desc: '' }
            const catPct = catData.max > 0 ? Math.round((catData.earned / catData.max) * 100) : 0
            const catGrade = getGrade(catPct)
            const expanded = expandedCat === catName
            const paramEntries = Object.entries(catData.params)
            const failedCount = paramEntries.filter(([, p]) => !p.passed).length

            return (
              <div key={catName} className="bg-white rounded-xl border shadow-sm overflow-hidden transition-all hover:shadow-md" style={{ borderColor: 'var(--border)' }}>
                <button className="w-full p-4 flex items-center gap-3 text-left" onClick={() => setExpandedCat(expanded ? null : catName)}>
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${meta.color} flex items-center justify-center text-lg shrink-0`}>{meta.icon}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold truncate" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>{catName}</h3>
                      <div className="flex items-center gap-2 shrink-0">
                        {failedCount > 0 && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-600">{failedCount} fail</span>}
                        <span className="text-sm font-bold" style={{ color: catGrade.color }}>{catData.earned}/{catData.max}</span>
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform" style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0)', color: 'var(--muted-foreground)' }}><path d="m6 9 6 6 6-6"/></svg>
                      </div>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>{meta.desc}</p>
                    <div className="mt-2 h-2 rounded-full bg-gray-100 overflow-hidden"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${catPct}%`, backgroundColor: scoreColor(catPct) }} /></div>
                  </div>
                </button>

                {expanded && <div className="border-t" style={{ borderColor: 'var(--border)' }}>
                  {paramEntries.map(([paramName, paramData], pi) => {
                    const fixId = fixIdMap[paramName]
                    const hasFixResult = fixId && fixResults[fixId]
                    const isSelected = fixId && selectedFixes.has(`auto:${fixId}`)

                    return (
                      <div key={pi} className="border-b last:border-b-0" style={{ borderColor: 'var(--border)', backgroundColor: paramData.passed ? '#10b98105' : '#ef444405' }}>
                        <div className="flex items-start gap-3 px-4 py-3">
                          <div className="mt-0.5 shrink-0">
                            <div className="w-5 h-5 rounded-md border-2 flex items-center justify-center" style={{ borderColor: paramData.passed ? '#10b981' : '#ef4444', backgroundColor: paramData.passed ? '#10b981' : 'white' }}>
                              {paramData.passed ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg> :
                                paramData.canFix && paramData.fixType === 'auto' && can('seo:write') ? <input type="checkbox" checked={!!isSelected} onChange={() => fixId && toggleFixSelection(fixId)} className="w-3 h-3 accent-blue-600 cursor-pointer" /> :
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>}
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium" style={{ color: paramData.passed ? '#10b981' : '#ef4444' }}>{paramName}</p>
                              {!paramData.passed && paramData.fixType === 'auto' && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">AUTO-FIX</span>}
                              {!paramData.passed && paramData.fixType === 'manual' && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700">MANUAL</span>}
                              {!paramData.passed && paramData.fixType === 'guide' && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700">GUIDE</span>}
                            </div>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>{paramData.detail}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 mt-0.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold" style={{ backgroundColor: paramData.passed ? '#10b98118' : '#ef444418', color: paramData.passed ? '#10b981' : '#ef4444' }}>{paramData.value}</span>
                            {!paramData.passed && (paramData.canFix || paramData.fixGuide) && (
                              <button onClick={() => setGuideParam(guideParam === `${catName}-${paramName}` ? null : `${catName}-${paramName}`)}
                                className="px-2 py-1 rounded text-[10px] font-bold transition-all hover:shadow-sm"
                                style={{ backgroundColor: paramData.fixType === 'auto' ? '#eff6ff' : '#f5f3ff', color: paramData.fixType === 'auto' ? '#2563eb' : '#7c3aed', border: `1px solid ${paramData.fixType === 'auto' ? '#bfdbfe' : '#ddd6fe'}` }}>
                                {paramData.fixType === 'auto' ? '🔧 Fix' : '📖 Guide'}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Fix/Guide Panel */}
                        {guideParam === `${catName}-${paramName}` && !paramData.passed && (
                          <div className="mx-4 mb-3 p-4 rounded-lg border" style={{ backgroundColor: paramData.fixType === 'auto' ? '#eff6ff' : '#faf5ff', borderColor: paramData.fixType === 'auto' ? '#bfdbfe' : '#ddd6fe' }}>
                            <div className="flex items-start justify-between gap-3 mb-3">
                              <div>
                                <p className="text-sm font-bold" style={{ color: paramData.fixType === 'auto' ? '#1e40af' : '#6b21a8' }}>{paramData.fixTitle}</p>
                                <p className="text-xs mt-1" style={{ color: '#4b5563' }}>{paramData.fixGuide}</p>
                              </div>
                              {paramData.fixType === 'auto' && fixId && !hasFixResult && can('seo:write') && (
                                <button onClick={() => applyFix(fixId)} disabled={fixing === fixId}
                                  className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-all disabled:opacity-50 shrink-0 flex items-center gap-1">
                                  {fixing === fixId ? 'Applying...' : 'Apply Fix'}
                                </button>
                              )}
                            </div>
                            {paramData.fixAction && <div className="p-3 rounded-lg text-xs font-mono leading-relaxed" style={{ backgroundColor: 'white', border: '1px solid #e5e7eb', color: '#374151' }}>
                              <p className="font-sans font-semibold text-[10px] uppercase tracking-wider mb-1" style={{ color: '#9ca3af' }}>Action:</p>
                              {paramData.fixAction}
                            </div>}
                            {hasFixResult && <div className="mt-2 p-2 rounded-lg" style={{ backgroundColor: fixResults[fixId!][0].status === 'applied' ? '#dcfce7' : '#fef3c7' }}>
                              {fixResults[fixId!].map((r, i) => (
                                <p key={i} className="text-xs font-medium" style={{ color: r.status === 'applied' ? '#166534' : '#92400e' }}>
                                  {r.status === 'applied' ? '✓' : '—'} {r.message}
                                </p>
                              ))}
                            </div>}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>}
              </div>
            )
          })}
        </div>

        {/* Summary Footer */}
        <div className="bg-white rounded-xl border shadow-sm p-6 mb-6" style={{ borderColor: 'var(--border)' }}>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl font-black text-white" style={{ backgroundColor: grade.color, fontFamily: 'Outfit, sans-serif' }}>{grade.grade}</div>
              <div>
                <p className="text-lg font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>{total} / {maxT} Marks ({pct}%)</p>
                <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>{Object.keys(result.categories).length} categories — {totalPassed()}/{totalParams()} passed — {autoFixableCount()} auto-fixable</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-center px-4 py-2 rounded-lg" style={{ backgroundColor: '#f3f4f6' }}><p className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: '#10b981' }}>{totalPassed()}</p><p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Passed</p></div>
              <div className="text-center px-4 py-2 rounded-lg" style={{ backgroundColor: '#f3f4f6' }}><p className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: '#ef4444' }}>{totalParams() - totalPassed()}</p><p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Failed</p></div>
              {autoFixableCount() > 0 && <div className="text-center px-4 py-2 rounded-lg" style={{ backgroundColor: '#eff6ff' }}><p className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: '#2563eb' }}>{autoFixableCount()}</p><p className="text-xs" style={{ color: '#3b82f6' }}>Auto-fix</p></div>}
            </div>
          </div>
        </div>
      </>}

      {/* Social & GMB Audit Section */}
      {!loading && <SocialGMBAudit siteUrl={url} />}

      {/* Empty State */}
      {!result && !loading && <div className="bg-white rounded-xl border shadow-sm p-12 text-center" style={{ borderColor: 'var(--border)' }}>
        <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Ready to Audit & Fix</h2>
        <p className="text-sm mb-6 max-w-md mx-auto" style={{ color: 'var(--muted-foreground)' }}>Enter a URL and click <strong>Scan Now</strong> to analyze SEO and get one-click fixes for all issues.</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-xl mx-auto">
          {[{ icon: '🔍', label: 'HTML Analysis' }, { icon: '⚡', label: 'PageSpeed API' }, { icon: '🔧', label: 'One-Click Fix' }, { icon: '📖', label: 'Fix Guides' }].map(f => (
            <div key={f.label} className="px-3 py-3 rounded-lg" style={{ backgroundColor: '#f9fafb' }}><span className="text-2xl block mb-1">{f.icon}</span><span className="text-xs font-medium" style={{ color: 'var(--foreground)' }}>{f.label}</span></div>
          ))}
        </div>
      </div>}
    </div>
  )
}
