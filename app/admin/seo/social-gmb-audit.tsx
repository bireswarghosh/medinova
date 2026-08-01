'use client'
import { useState, useEffect, useCallback } from 'react'

interface SocialAccount {
  id: number; platform: string; url: string; pageName: string; username: string
  bio: string; profilePic: string; website: string
  followers: number; following: number; posts: number
  engagement: number; avgLikes: number; avgComments: number; avgShares: number
  growth: string; recentPosts: string; isVerified: boolean; connectedAt: string
}

interface GMBProfile {
  id: number; url: string; businessName: string; address: string; phone: string
  website: string; category: string; rating: number; reviewCount: number
  reviews: string; photosCount: number; postsCount: number; qAndA: number
  verified: boolean; hours: string; connectedAt: string
}

interface Competitor {
  id: number; name: string; url: string; domain: string
  traffic: number; keywordCount: number; backlinks: number
  da: number; socialFollowers: number; rating: number; sortOrder: number
}

interface SEOKeyword {
  id: number; keyword: string; position: number; previousPosition: number
  searchVolume: number; url: string; traffic: number; difficulty: number
  trend: string; sortOrder: number
}

interface GuideStep {
  id: number; step: number; title: string; desc: string
  difficulty: string; time: string; status: string
}

const tabs = [
  { id: 'social', label: 'Social Connect', icon: '📱' },
  { id: 'gmb', label: 'GMB Profile', icon: '📍' },
  { id: 'competitors', label: 'Competitors', icon: '🏆' },
  { id: 'keywords', label: 'Keywords & Traffic', icon: '📊' },
  { id: 'guide', label: 'Ranking Guide', icon: '📚' },
]

function positionChange(current: number, previous: number) {
  const diff = previous - current
  if (diff > 0) return { emoji: '↑', color: '#10b981', text: `+${diff}` }
  if (diff < 0) return { emoji: '↓', color: '#ef4444', text: `${diff}` }
  return { emoji: '—', color: '#94a3b8', text: '0' }
}

function difficultyColor(d: number) {
  if (d <= 30) return '#10b981'
  if (d <= 50) return '#84cc16'
  if (d <= 70) return '#eab308'
  return '#ef4444'
}

function difficultyLabel(d: number) {
  if (d <= 30) return 'Easy'
  if (d <= 50) return 'Medium'
  if (d <= 70) return 'Hard'
  return 'Very Hard'
}

function parseJSON(s: string) { try { return JSON.parse(s) } catch { return [] } }

function SparkLine({ data, color }: { data: number[]; color: string }) {
  if (!data || data.length < 2) return <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>No data</span>
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1
  const w = 80, h = 24
  const points = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`).join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="inline-block">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={w} cy={h - ((data[data.length - 1] - min) / range) * h} r="2.5" fill={color} />
    </svg>
  )
}

export default function SocialGMBAudit({ siteUrl }: { siteUrl: string }) {
  const [activeTab, setActiveTab] = useState('social')
  const [facebook, setFacebook] = useState<SocialAccount | null>(null)
  const [instagram, setInstagram] = useState<SocialAccount | null>(null)
  const [fbConnecting, setFbConnecting] = useState(false)
  const [igConnecting, setIgConnecting] = useState(false)
  const [gmb, setGmb] = useState<GMBProfile | null>(null)
  const [gmbLoading, setGmbLoading] = useState(false)
  const [competitors, setCompetitors] = useState<Competitor[]>([])
  const [newCompName, setNewCompName] = useState('')
  const [newCompUrl, setNewCompUrl] = useState('')
  const [keywords, setKeywords] = useState<SEOKeyword[]>([])
  const [newKeyword, setNewKeyword] = useState('')
  const [guideSteps, setGuideSteps] = useState<GuideStep[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState('')

  const loadAll = useCallback(async () => {
    setLoadingData(true)
    try {
      const [socRes, gmbRes, compRes, kwRes, guideRes] = await Promise.all([
        fetch('/api/social').then(r => r.json()).catch(() => []),
        fetch('/api/gmb').then(r => r.json()).catch(() => null),
        fetch('/api/competitors').then(r => r.json()).catch(() => []),
        fetch('/api/seo-keywords').then(r => r.json()).catch(() => []),
        fetch('/api/guide-steps').then(r => r.json()).catch(() => []),
      ])
      const accounts: SocialAccount[] = Array.isArray(socRes) ? socRes : []
      setFacebook(accounts.find(a => a.platform === 'facebook') || null)
      setInstagram(accounts.find(a => a.platform === 'instagram') || null)
      setGmb(gmbRes && gmbRes.id ? gmbRes : null)
      setCompetitors(Array.isArray(compRes) ? compRes : [])
      setKeywords(Array.isArray(kwRes) ? kwRes : [])
      setGuideSteps(Array.isArray(guideRes) ? guideRes : [])
    } catch (e: any) { setError(e.message) }
    finally { setLoadingData(false) }
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  async function connectFacebook() {
    setFbConnecting(true); setError('')
    window.location.href = '/api/auth/facebook'
  }

  async function connectInstagram() {
    setIgConnecting(true); setError('')
    window.location.href = '/api/auth/facebook'
  }

  async function disconnectSocial(platform: string) {
    await fetch(`/api/social?platform=${platform}`, { method: 'DELETE' })
    if (platform === 'facebook') setFacebook(null)
    if (platform === 'instagram') setInstagram(null)
  }

  async function refreshSocial(platform: string) {
    try {
      const res = await fetch('/api/social', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, action: 'refresh' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      if (platform === 'facebook') setFacebook(data)
      if (platform === 'instagram') setInstagram(data)
    } catch (e: any) { setError(e.message) }
  }

  async function connectGMB() {
    setGmbLoading(true); setError('')
    window.location.href = '/api/auth/google'
  }

  async function refreshGMB() {
    setGmbLoading(true); setError('')
    try {
      const res = await fetch('/api/gmb', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'refresh' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setGmb(data)
    } catch (e: any) { setError(e.message) }
    finally { setGmbLoading(false) }
  }

  async function disconnectGMB() {
    await fetch('/api/gmb', { method: 'DELETE' })
    setGmb(null)
  }

  async function addCompetitor() {
    if (!newCompName.trim() || !newCompUrl.trim()) return
    setError('')
    try {
      const res = await fetch('/api/competitors', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCompName, url: newCompUrl }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setCompetitors(prev => [...prev, data])
      setNewCompName(''); setNewCompUrl('')
    } catch (e: any) { setError(e.message) }
  }

  async function removeCompetitor(id: number) {
    await fetch(`/api/competitors?id=${id}`, { method: 'DELETE' })
    setCompetitors(prev => prev.filter(c => c.id !== id))
  }

  async function addKeyword() {
    if (!newKeyword.trim()) return
    setError('')
    try {
      const res = await fetch('/api/seo-keywords', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyword: newKeyword }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setKeywords(prev => [...prev, data])
      setNewKeyword('')
    } catch (e: any) { setError(e.message) }
  }

  async function removeKeyword(id: number) {
    await fetch(`/api/seo-keywords?id=${id}`, { method: 'DELETE' })
    setKeywords(prev => prev.filter(k => k.id !== id))
  }

  async function toggleGuideStep(step: number, currentStatus: string) {
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed'
    await fetch('/api/guide-steps', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step, status: newStatus }),
    })
    setGuideSteps(prev => prev.map(s => s.step === step ? { ...s, status: newStatus } : s))
  }

  const fbGrowth = facebook ? parseJSON(facebook.growth) : []
  const igGrowth = instagram ? parseJSON(instagram.growth) : []
  const fbPosts = facebook ? parseJSON(facebook.recentPosts) : []
  const igPosts = instagram ? parseJSON(instagram.recentPosts) : []
  const gmbReviews = gmb ? parseJSON(gmb.reviews) : []

  const totalTraffic = keywords.reduce((s, k) => s + k.traffic, 0)
  const avgPosition = keywords.length > 0 ? Math.round(keywords.reduce((s, k) => s + k.position, 0) / keywords.length) : 0
  const top10Count = keywords.filter(k => k.position <= 10).length
  const completedSteps = guideSteps.filter(s => s.status === 'completed').length

  if (loadingData) return (
    <div className="mt-8 p-8 text-center">
      <div className="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-white border shadow-sm" style={{ borderColor: 'var(--border)' }}>
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
        <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>Loading Social & GMB data...</span>
      </div>
    </div>
  )

  return (
    <div className="mt-8">
      <div className="mb-5">
        <h2 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Social & GMB Audit</h2>
        <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>Connect social accounts, manage GMB profile, track competitors and keywords</p>
      </div>

      {error && <div className="mb-4 px-4 py-3 rounded-lg text-sm flex items-center gap-2" style={{ backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>{error}<button onClick={() => setError('')} className="ml-auto text-xs opacity-60 hover:opacity-100">dismiss</button></div>}

      {/* Quick Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
        {[
          { label: 'Facebook', value: facebook ? `${facebook.pageName || facebook.username}` : 'Not connected', ok: !!facebook, icon: '📘' },
          { label: 'Instagram', value: instagram ? `${instagram.pageName || instagram.username}` : 'Not connected', ok: !!instagram, icon: '📸' },
          { label: 'GMB Rating', value: gmb ? `${gmb.rating}★ (${gmb.reviewCount} reviews)` : 'Not set up', ok: !!gmb, icon: '📍' },
          { label: 'Keywords', value: `${keywords.length} tracked (${top10Count} in top 10)`, ok: top10Count > 0, icon: '🔑' },
          { label: 'Guide', value: `${completedSteps}/${guideSteps.length || 10} done`, ok: completedSteps === (guideSteps.length || 10), icon: '📚' },
        ].map((s, i) => (
          <div key={i} className="px-4 py-3 rounded-xl border" style={{ borderColor: s.ok ? '#10b98130' : '#e2e8f0', backgroundColor: s.ok ? '#10b98108' : '#ffffff' }}>
            <div className="flex items-center gap-2 mb-1"><span className="text-base">{s.icon}</span><p className="text-xs font-medium" style={{ color: 'var(--muted-foreground)' }}>{s.label}</p></div>
            <p className="text-sm font-semibold truncate" style={{ color: s.ok ? '#10b981' : 'var(--foreground)' }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 p-1 rounded-xl mb-5 overflow-x-auto" style={{ backgroundColor: '#f1f5f9' }}>
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap"
            style={{
              backgroundColor: activeTab === tab.id ? '#ffffff' : 'transparent',
              color: activeTab === tab.id ? 'var(--foreground)' : 'var(--muted-foreground)',
              boxShadow: activeTab === tab.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}>
            <span>{tab.icon}</span>{tab.label}
            {tab.id === 'social' && (facebook || instagram) && <span className="w-2 h-2 rounded-full bg-green-500" />}
            {tab.id === 'keywords' && keywords.length > 0 && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-600">{keywords.length}</span>}
          </button>
        ))}
      </div>

      {/* ======================== SOCIAL CONNECT TAB ======================== */}
      {activeTab === 'social' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Facebook Card */}
            <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
              <div className="p-5" style={{ background: facebook ? 'linear-gradient(135deg, #1877F2 0%, #0d5cbf 100%)' : 'linear-gradient(135deg, #f0f4ff 0%, #e8edff 100%)' }}>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-2xl" style={{ backgroundColor: facebook ? 'rgba(255,255,255,0.2)' : '#1877F2' }}>
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold" style={{ color: facebook ? 'white' : '#1877F2' }}>Facebook</h3>
                    <p className="text-xs" style={{ color: facebook ? 'rgba(255,255,255,0.8)' : 'var(--muted-foreground)' }}>{facebook ? `Connected — ${facebook.pageName}` : 'Connect your Facebook Page'}</p>
                  </div>
                </div>
              </div>
              <div className="p-5">
                {!facebook ? (
                  <div className="space-y-3">
                    <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Connect your Facebook Page via OAuth to get real followers, posts, and engagement data</p>
                    <button onClick={connectFacebook} disabled={fbConnecting}
                      className="w-full px-4 py-2.5 text-sm font-medium text-white rounded-lg transition-all hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                      style={{ backgroundColor: '#1877F2' }}>
                      {fbConnecting ? (<><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Redirecting...</>) :
                      (<><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>Connect with Facebook</>)}
                    </button>
                    <p className="text-[10px] text-center" style={{ color: '#94a3b8' }}>Requires Facebook App credentials in <a href="/admin/settings" className="underline">API Settings</a></p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {facebook.profilePic && <img src={facebook.profilePic} alt="" className="w-10 h-10 rounded-full" />}
                        <div>
                          <p className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>{facebook.pageName || 'Unknown Page'}</p>
                          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{facebook.username ? `@${facebook.username}` : facebook.url}</p>
                          {facebook.isVerified && <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-blue-600">✓ Verified</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => refreshSocial('facebook')}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border transition-all hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200"
                          style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>↻ Refresh</button>
                        <button onClick={() => disconnectSocial('facebook')}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border transition-all hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                          style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>Disconnect</button>
                      </div>
                    </div>
                    {facebook.bio && <p className="text-xs leading-relaxed px-3 py-2 rounded-lg" style={{ backgroundColor: '#f8fafc', color: '#4b5563' }}>{facebook.bio}</p>}
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: 'Followers', value: facebook.followers.toLocaleString(), sub: 'Real-time from Facebook', ok: facebook.followers > 0 },
                        { label: 'Posts', value: facebook.posts.toLocaleString(), sub: 'Recent posts', ok: facebook.posts > 0 },
                        { label: 'Avg. Likes', value: facebook.avgLikes.toLocaleString(), sub: 'Per post', ok: facebook.avgLikes > 0 },
                        { label: 'Avg. Comments', value: facebook.avgComments.toLocaleString(), sub: 'Per post', ok: facebook.avgComments > 0 },
                      ].map((m, i) => (
                        <div key={i} className="px-3 py-2.5 rounded-lg" style={{ backgroundColor: m.ok ? '#f0fdf4' : '#f8fafc' }}>
                          <p className="text-lg font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: m.ok ? '#10b981' : 'var(--foreground)' }}>{m.value}</p>
                          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{m.label}</p>
                          <p className="text-[10px] mt-0.5" style={{ color: '#94a3b8' }}>{m.sub}</p>
                        </div>
                      ))}
                    </div>
                    {fbGrowth.length > 0 && (
                      <div className="px-3 py-2.5 rounded-lg" style={{ backgroundColor: '#f8fafc' }}>
                        <p className="text-xs font-medium mb-2" style={{ color: 'var(--muted-foreground)' }}>Follower Growth</p>
                        <SparkLine data={fbGrowth} color="#1877F2" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Instagram Card */}
            <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
              <div className="p-5" style={{ background: instagram ? 'linear-gradient(135deg, #E4405F 0%, #C13584 50%, #833AB4 100%)' : 'linear-gradient(135deg, #fff0f5 0%, #f8edff 100%)' }}>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-2xl" style={{ backgroundColor: instagram ? 'rgba(255,255,255,0.2)' : 'linear-gradient(135deg, #E4405F, #833AB4)' }}>
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold" style={{ color: instagram ? 'white' : '#C13584' }}>Instagram</h3>
                    <p className="text-xs" style={{ color: instagram ? 'rgba(255,255,255,0.8)' : 'var(--muted-foreground)' }}>{instagram ? `Connected — ${instagram.pageName}` : 'Connect your Instagram Profile'}</p>
                  </div>
                </div>
              </div>
              <div className="p-5">
                {!instagram ? (
                  <div className="space-y-3">
                    <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Connect via Facebook OAuth — Instagram Business accounts are managed through Facebook Pages</p>
                    <button onClick={connectInstagram} disabled={igConnecting}
                      className="w-full px-4 py-2.5 text-sm font-medium text-white rounded-lg transition-all hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                      style={{ background: 'linear-gradient(135deg, #E4405F, #833AB4)' }}>
                      {igConnecting ? (<><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Redirecting...</>) :
                      (<><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>Connect Instagram via Facebook</>)}
                    </button>
                    <p className="text-[10px] text-center" style={{ color: '#94a3b8' }}>Uses the same Facebook App credentials</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {instagram.profilePic && <img src={instagram.profilePic} alt="" className="w-10 h-10 rounded-full" />}
                        <div>
                          <p className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>{instagram.pageName || 'Unknown Profile'}</p>
                          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{instagram.username || instagram.url}</p>
                          {instagram.isVerified && <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-blue-600">✓ Verified</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => refreshSocial('instagram')}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border transition-all hover:bg-pink-50 hover:text-pink-600 hover:border-pink-200"
                          style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>↻ Refresh</button>
                        <button onClick={() => disconnectSocial('instagram')}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border transition-all hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                          style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>Disconnect</button>
                      </div>
                    </div>
                    {instagram.bio && <p className="text-xs leading-relaxed px-3 py-2 rounded-lg" style={{ backgroundColor: '#f8fafc', color: '#4b5563' }}>{instagram.bio}</p>}
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: 'Followers', value: instagram.followers.toLocaleString(), sub: 'Real-time from Instagram', ok: instagram.followers > 0 },
                        { label: 'Posts', value: instagram.posts.toLocaleString(), sub: 'Media count', ok: instagram.posts > 0 },
                        { label: 'Avg. Likes', value: instagram.avgLikes.toLocaleString(), sub: 'Per post', ok: instagram.avgLikes > 0 },
                        { label: 'Avg. Comments', value: instagram.avgComments.toLocaleString(), sub: 'Per post', ok: instagram.avgComments > 0 },
                      ].map((m, i) => (
                        <div key={i} className="px-3 py-2.5 rounded-lg" style={{ backgroundColor: m.ok ? '#fdf2f8' : '#f8fafc' }}>
                          <p className="text-lg font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: m.ok ? '#ec4899' : 'var(--foreground)' }}>{m.value}</p>
                          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{m.label}</p>
                          <p className="text-[10px] mt-0.5" style={{ color: '#94a3b8' }}>{m.sub}</p>
                        </div>
                      ))}
                    </div>
                    {igGrowth.length > 0 && (
                      <div className="px-3 py-2.5 rounded-lg" style={{ backgroundColor: '#f8fafc' }}>
                        <p className="text-xs font-medium mb-2" style={{ color: 'var(--muted-foreground)' }}>Follower Growth</p>
                        <SparkLine data={igGrowth} color="#C13584" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Growth Tips */}
          <div className="bg-gradient-to-r from-violet-50 to-purple-50 rounded-xl border border-violet-200 p-5">
            <div className="flex items-center gap-2 mb-3"><span className="text-xl">💡</span><h3 className="text-sm font-bold" style={{ color: '#6b21a8' }}>Social Growth Tips</h3></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { title: 'Post Consistently', desc: 'Post 3-5 times per week on Facebook, daily on Instagram. Use Reels and Stories for 2x reach.', tip: 'Best times: 9-11 AM, 7-9 PM IST' },
                { title: 'Engage Your Audience', desc: 'Reply to every comment within 1 hour. Run polls, Q&As, and live sessions monthly.', tip: 'Engagement rate above 3% is good' },
                { title: 'Use Hashtags Strategically', desc: 'Use 20-30 hashtags on Instagram. Mix branded, industry, and location-specific tags.', tip: '#PCDPharmaFranchise #PharmaIndia' },
              ].map((t, i) => (
                <div key={i} className="p-3 rounded-lg bg-white/60">
                  <p className="text-sm font-bold" style={{ color: '#6b21a8' }}>{t.title}</p>
                  <p className="text-xs mt-1" style={{ color: '#4b5563' }}>{t.desc}</p>
                  <p className="text-[10px] mt-1.5 font-medium" style={{ color: '#7c3aed' }}>💡 {t.tip}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================== GMB PROFILE TAB ======================== */}
      {activeTab === 'gmb' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border shadow-sm p-5" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center text-lg" style={{ backgroundColor: '#e8f5e9' }}>📍</div>
              <div>
                <h3 className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>Google Business Profile</h3>
                <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Connect via Google OAuth to pull reviews, ratings, and location data</p>
              </div>
            </div>
            <div className="flex gap-2">
              {gmb && <button onClick={disconnectGMB} className="px-4 py-2.5 text-sm font-medium rounded-lg border transition-all hover:bg-red-50 hover:text-red-600 hover:border-red-200 shrink-0" style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>Disconnect</button>}
              <button onClick={gmb ? refreshGMB : connectGMB} disabled={gmbLoading}
                className="px-5 py-2.5 text-sm font-medium text-white rounded-lg transition-all hover:opacity-90 disabled:opacity-50 flex items-center gap-2 shrink-0"
                style={{ backgroundColor: '#16a34a' }}>
                {gmbLoading ? (<><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Fetching...</>) :
                (<><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>{gmb ? 'Refresh' : 'Connect with Google'}</>)}
              </button>
              {!gmb && <p className="text-[10px] w-full" style={{ color: '#94a3b8' }}>Requires Google OAuth credentials in <a href="/admin/settings" className="underline">API Settings</a></p>}
            </div>
          </div>

          {gmb && (
            <>
              <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                <div className="p-5" style={{ background: 'linear-gradient(135deg, #16a34a 0%, #0d9488 100%)' }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-3xl">📍</div>
                      <div>
                        <h3 className="text-xl font-bold text-white" style={{ fontFamily: 'Outfit, sans-serif' }}>{gmb.businessName}</h3>
                        <p className="text-sm text-white/80">{gmb.category || 'Business Profile'}</p>
                        {gmb.address && <p className="text-xs text-white/60 mt-0.5">{gmb.address}</p>}
                        <div className="flex items-center gap-2 mt-1">
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold text-white" style={{ backgroundColor: gmb.verified ? 'rgba(255,255,255,0.3)' : '#ef4444' }}>
                            {gmb.verified ? '✓ Verified' : '⚠ Not Verified'}
                          </span>
                          {gmb.phone && <span className="text-xs text-white/60">📞 {gmb.phone}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-1 justify-end">
                        <span className="text-4xl font-black text-white" style={{ fontFamily: 'Outfit, sans-serif' }}>{gmb.rating || '—'}</span>
                        {gmb.rating > 0 && <span className="text-2xl text-yellow-300">★</span>}
                      </div>
                      <p className="text-sm text-white/80">{gmb.reviewCount} reviews</p>
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { label: 'Reviews', value: gmb.reviewCount, icon: '⭐', color: '#f59e0b' },
                      { label: 'Photos', value: gmb.photosCount, icon: '📷', color: '#8b5cf6' },
                      { label: 'Posts', value: gmb.postsCount, icon: '📝', color: '#3b82f6' },
                      { label: 'Q&A', value: gmb.qAndA, icon: '❓', color: '#10b981' },
                    ].map((s, i) => (
                      <div key={i} className="text-center p-3 rounded-xl" style={{ backgroundColor: s.color + '08', border: `1px solid ${s.color}20` }}>
                        <span className="text-2xl block mb-1">{s.icon}</span>
                        <p className="text-2xl font-black" style={{ fontFamily: 'Outfit, sans-serif', color: s.color }}>{s.value}</p>
                        <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{s.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {gmbReviews.length > 0 && (
                <div className="bg-white rounded-xl border shadow-sm p-5" style={{ borderColor: 'var(--border)' }}>
                  <h3 className="text-sm font-bold mb-4" style={{ color: 'var(--foreground)' }}>Customer Reviews</h3>
                  <div className="space-y-3">
                    {gmbReviews.map((review: any, i: number) => (
                      <div key={i} className="p-4 rounded-lg border" style={{ borderColor: 'var(--border)', backgroundColor: '#f8fafc' }}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: '#16a34a' }}>{(review.author || 'A').charAt(0)}</div>
                            <div>
                              <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>{review.author || 'Anonymous'}</p>
                              <p className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>{review.date || ''}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5">{[1, 2, 3, 4, 5].map(s => <span key={s} className="text-sm" style={{ color: s <= (review.stars || 0) ? '#f59e0b' : '#d1d5db' }}>★</span>)}</div>
                        </div>
                        <p className="text-xs leading-relaxed" style={{ color: '#4b5563' }}>{review.text || ''}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Ranking Guide Steps */}
          <div className="bg-white rounded-xl border shadow-sm p-5" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2"><span className="text-xl">🏆</span><h3 className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>How to Rank #1 — Step by Step</h3></div>
              <div className="flex items-center gap-2">
                <div className="w-32 h-2 rounded-full bg-gray-100 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${guideSteps.length > 0 ? (completedSteps / guideSteps.length) * 100 : 0}%`, backgroundColor: '#16a34a' }} />
                </div>
                <span className="text-xs font-bold" style={{ color: '#16a34a' }}>{completedSteps}/{guideSteps.length || '—'}</span>
              </div>
            </div>
            <div className="space-y-2">
              {guideSteps.map((step) => (
                <div key={step.id} className="flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all hover:shadow-sm"
                  style={{ borderColor: step.status === 'completed' ? '#10b98140' : 'var(--border)', backgroundColor: step.status === 'completed' ? '#10b98108' : '#ffffff' }}
                  onClick={() => toggleGuideStep(step.step, step.status)}>
                  <div className="shrink-0 mt-0.5">
                    <div className="w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all"
                      style={{ borderColor: step.status === 'completed' ? '#10b981' : '#d1d5db', backgroundColor: step.status === 'completed' ? '#10b981' : 'white', color: step.status === 'completed' ? 'white' : '#9ca3af' }}>
                      {step.status === 'completed' ? '✓' : step.step}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold" style={{ color: step.status === 'completed' ? '#10b981' : 'var(--foreground)' }}>{step.title}</p>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold" style={{ backgroundColor: step.difficulty === 'Easy' ? '#dcfce7' : step.difficulty === 'Medium' ? '#fef3c7' : '#fee2e2', color: step.difficulty === 'Easy' ? '#166534' : step.difficulty === 'Medium' ? '#92400e' : '#991b1b' }}>{step.difficulty}</span>
                      <span className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>⏱ {step.time}</span>
                    </div>
                    <p className="text-xs mt-1 leading-relaxed" style={{ color: '#6b7280' }}>{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================== COMPETITORS TAB ======================== */}
      {activeTab === 'competitors' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border shadow-sm p-5" style={{ borderColor: 'var(--border)' }}>
            <h3 className="text-sm font-bold mb-3" style={{ color: 'var(--foreground)' }}>Add Competitor</h3>
            <div className="flex flex-col sm:flex-row gap-2">
              <input type="text" value={newCompName} onChange={e => setNewCompName(e.target.value)} placeholder="Company name (e.g. Cipla)"
                className="flex-1 px-4 py-2.5 text-sm border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                style={{ borderColor: 'var(--border)', color: 'var(--foreground)', backgroundColor: 'var(--background)' }} />
              <input type="url" value={newCompUrl} onChange={e => setNewCompUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCompetitor()}
                placeholder="https://example.com"
                className="flex-1 px-4 py-2.5 text-sm border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                style={{ borderColor: 'var(--border)', color: 'var(--foreground)', backgroundColor: 'var(--background)' }} />
              <button onClick={addCompetitor} disabled={!newCompName.trim() || !newCompUrl.trim()}
                className="px-5 py-2.5 text-sm font-medium text-white rounded-lg transition-all hover:opacity-90 disabled:opacity-50 shrink-0"
                style={{ backgroundColor: 'var(--primary)' }}>Add</button>
            </div>
          </div>

          <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <div className="p-5 border-b" style={{ borderColor: 'var(--border)' }}>
              <h3 className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>Competitive Analysis</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>Your site vs top competitors</p>
            </div>
            {competitors.length === 0 ? (
              <div className="p-8 text-center"><p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>No competitors added yet. Add one above to start comparing.</p></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b" style={{ borderColor: 'var(--border)', backgroundColor: '#f8fafc' }}>
                    <th className="text-left px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}>Domain</th>
                    <th className="text-right px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}>DA</th>
                    <th className="text-right px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}>Traffic</th>
                    <th className="text-right px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}>Keywords</th>
                    <th className="text-right px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}>Backlinks</th>
                    <th className="text-center px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}></th>
                  </tr></thead>
                  <tbody>
                    {competitors.map((comp) => (
                      <tr key={comp.id} className="border-b last:border-b-0 hover:bg-gray-50 transition-colors" style={{ borderColor: 'var(--border)' }}>
                        <td className="px-4 py-3"><p className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>{comp.name}</p><p className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>{comp.domain}</p></td>
                        <td className="text-right px-4 py-3"><span className="inline-flex px-2 py-0.5 rounded text-xs font-bold" style={{ backgroundColor: comp.da >= 60 ? '#dcfce7' : comp.da >= 40 ? '#fef3c7' : '#fee2e2', color: comp.da >= 60 ? '#166534' : comp.da >= 40 ? '#92400e' : '#991b1b' }}>{comp.da}</span></td>
                        <td className="text-right px-4 py-3 text-xs font-medium" style={{ color: 'var(--foreground)' }}>{(comp.traffic / 1000).toFixed(0)}K</td>
                        <td className="text-right px-4 py-3 text-xs" style={{ color: 'var(--foreground)' }}>{comp.keywordCount.toLocaleString()}</td>
                        <td className="text-right px-4 py-3 text-xs" style={{ color: 'var(--foreground)' }}>{(comp.backlinks / 1000).toFixed(0)}K</td>
                        <td className="text-center px-4 py-3">
                          <button onClick={() => removeCompetitor(comp.id)} className="p-1 rounded hover:bg-red-50 transition-colors" style={{ color: '#ef4444' }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================== KEYWORDS & TRAFFIC TAB ======================== */}
      {activeTab === 'keywords' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border shadow-sm p-5" style={{ borderColor: 'var(--border)' }}>
            <h3 className="text-sm font-bold mb-3" style={{ color: 'var(--foreground)' }}>Track Ranking Keywords</h3>
            <div className="flex gap-2">
              <input type="text" value={newKeyword} onChange={e => setNewKeyword(e.target.value)} onKeyDown={e => e.key === 'Enter' && addKeyword()}
                placeholder="Enter keyword (e.g. PCD Pharma Franchise)"
                className="flex-1 px-4 py-2.5 text-sm border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                style={{ borderColor: 'var(--border)', color: 'var(--foreground)', backgroundColor: 'var(--background)' }} />
              <button onClick={addKeyword} disabled={!newKeyword.trim()}
                className="px-5 py-2.5 text-sm font-medium text-white rounded-lg transition-all hover:opacity-90 disabled:opacity-50 shrink-0"
                style={{ backgroundColor: 'var(--primary)' }}>Add Keyword</button>
            </div>
          </div>

          {keywords.length > 0 && (
            <div className="bg-white rounded-xl border shadow-sm p-5" style={{ borderColor: 'var(--border)' }}>
              <h3 className="text-sm font-bold mb-4" style={{ color: 'var(--foreground)' }}>Traffic Overview</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Total Traffic', value: totalTraffic.toLocaleString(), color: '#10b981', icon: '📊' },
                  { label: 'Avg. Position', value: `#${avgPosition}`, color: avgPosition <= 10 ? '#10b981' : avgPosition <= 20 ? '#eab308' : '#ef4444', icon: '📈' },
                  { label: 'Top 10 Keywords', value: `${top10Count} of ${keywords.length}`, color: '#3b82f6', icon: '🎯' },
                  { label: 'Potential Traffic', value: keywords.reduce((s, k) => s + k.searchVolume, 0).toLocaleString(), color: '#8b5cf6', icon: '🚀' },
                ].map((s, i) => (
                  <div key={i} className="p-4 rounded-xl" style={{ backgroundColor: s.color + '08', border: `1px solid ${s.color}20` }}>
                    <span className="text-xl block mb-1">{s.icon}</span>
                    <p className="text-2xl font-black" style={{ fontFamily: 'Outfit, sans-serif', color: s.color }}>{s.value}</p>
                    <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--foreground)' }}>{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <div className="p-5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
              <div><h3 className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>Keyword Rankings</h3><p className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>{keywords.length} keywords tracked</p></div>
            </div>
            {keywords.length === 0 ? (
              <div className="p-8 text-center"><p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>No keywords tracked yet. Add one above.</p></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b" style={{ borderColor: 'var(--border)', backgroundColor: '#f8fafc' }}>
                    <th className="text-left px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}>Keyword</th>
                    <th className="text-center px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}>Position</th>
                    <th className="text-center px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}>Change</th>
                    <th className="text-right px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}>Volume</th>
                    <th className="text-center px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}>Difficulty</th>
                    <th className="text-right px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}>Traffic</th>
                    <th className="text-center px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}>Trend</th>
                    <th className="text-center px-4 py-3 font-semibold text-xs" style={{ color: 'var(--muted-foreground)' }}></th>
                  </tr></thead>
                  <tbody>
                    {keywords.map((kw) => {
                      const change = positionChange(kw.position, kw.previousPosition)
                      const trend = parseJSON(kw.trend)
                      return (
                        <tr key={kw.id} className="border-b last:border-b-0 hover:bg-gray-50 transition-colors" style={{ borderColor: 'var(--border)' }}>
                          <td className="px-4 py-3"><p className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>{kw.keyword}</p></td>
                          <td className="text-center px-4 py-3">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-black"
                              style={{ fontFamily: 'Outfit, sans-serif', backgroundColor: kw.position <= 10 ? '#dcfce7' : kw.position <= 20 ? '#fef3c7' : '#fee2e2', color: kw.position <= 10 ? '#166534' : kw.position <= 20 ? '#92400e' : '#991b1b' }}>{kw.position}</span>
                          </td>
                          <td className="text-center px-4 py-3"><span className="text-xs font-bold" style={{ color: change.color }}>{change.emoji} {change.text}</span></td>
                          <td className="text-right px-4 py-3 text-xs" style={{ color: 'var(--foreground)' }}>{kw.searchVolume.toLocaleString()}/mo</td>
                          <td className="text-center px-4 py-3">
                            <div className="flex items-center justify-center gap-1">
                              <div className="w-12 h-1.5 rounded-full bg-gray-100 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${kw.difficulty}%`, backgroundColor: difficultyColor(kw.difficulty) }} /></div>
                              <span className="text-[10px] font-medium" style={{ color: difficultyColor(kw.difficulty) }}>{difficultyLabel(kw.difficulty)}</span>
                            </div>
                          </td>
                          <td className="text-right px-4 py-3 text-xs font-medium" style={{ color: '#10b981' }}>{kw.traffic}</td>
                          <td className="text-center px-4 py-3"><SparkLine data={trend} color={trend.length > 0 && trend[0] > trend[trend.length - 1] ? '#10b981' : '#ef4444'} /></td>
                          <td className="text-center px-4 py-3">
                            <button onClick={() => removeKeyword(kw.id)} className="p-1 rounded hover:bg-red-50 transition-colors" style={{ color: '#ef4444' }}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================== RANKING GUIDE TAB ======================== */}
      {activeTab === 'guide' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold" style={{ fontFamily: 'Outfit, sans-serif' }}>Local SEO Ranking Checklist</h3>
                <p className="text-sm text-white/80 mt-1">Complete all 10 steps to dominate Google Maps and local search</p>
              </div>
              <div className="text-right">
                <p className="text-4xl font-black" style={{ fontFamily: 'Outfit, sans-serif' }}>{completedSteps}/{guideSteps.length || '—'}</p>
                <p className="text-sm text-white/80">Steps Complete</p>
              </div>
            </div>
            <div className="mt-4 h-3 rounded-full bg-white/20 overflow-hidden">
              <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${guideSteps.length > 0 ? (completedSteps / guideSteps.length) * 100 : 0}%` }} />
            </div>
          </div>

          <div className="space-y-3">
            {guideSteps.map((step) => (
              <div key={step.id} className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: step.status === 'completed' ? '#10b98140' : 'var(--border)' }}>
                <div className="flex items-start gap-4 p-5">
                  <div className="shrink-0">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold transition-all"
                      style={{ backgroundColor: step.status === 'completed' ? '#10b981' : 'var(--background)', color: step.status === 'completed' ? 'white' : 'var(--foreground)', border: step.status === 'completed' ? 'none' : '2px solid var(--border)' }}>
                      {step.status === 'completed' ? '✓' : step.step}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold" style={{ color: step.status === 'completed' ? '#10b981' : 'var(--foreground)' }}>{step.title}</h4>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold" style={{ backgroundColor: step.difficulty === 'Easy' ? '#dcfce7' : step.difficulty === 'Medium' ? '#fef3c7' : '#fee2e2', color: step.difficulty === 'Easy' ? '#166534' : step.difficulty === 'Medium' ? '#92400e' : '#991b1b' }}>{step.difficulty}</span>
                      <span className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>⏱ {step.time}</span>
                    </div>
                    <p className="text-xs mt-2 leading-relaxed" style={{ color: '#6b7280' }}>{step.desc}</p>
                    <button onClick={() => toggleGuideStep(step.step, step.status)}
                      className="mt-3 px-4 py-2 rounded-lg text-xs font-medium transition-all"
                      style={{ backgroundColor: step.status === 'completed' ? '#10b98118' : '#10b981', color: step.status === 'completed' ? '#10b981' : 'white', border: step.status === 'completed' ? '1px solid #10b98140' : 'none' }}>
                      {step.status === 'completed' ? '✓ Completed — Click to Undo' : 'Mark as Completed'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
