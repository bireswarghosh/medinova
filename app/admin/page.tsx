'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

const svgStyle = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none' as const, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

const icons = {
  Pill: <svg xmlns="http://www.w3.org/2000/svg" {...svgStyle}><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>,
  FolderTree: <svg xmlns="http://www.w3.org/2000/svg" {...svgStyle}><path d="M13 10h7a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1z"/><path d="M3 2h7a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z"/><path d="M9 22V10"/></svg>,
  FileText: <svg xmlns="http://www.w3.org/2000/svg" {...svgStyle}><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>,
  MessageSquare: <svg xmlns="http://www.w3.org/2000/svg" {...svgStyle}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  Blog: <svg xmlns="http://www.w3.org/2000/svg" {...svgStyle}><path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/></svg>,
  Share2: <svg xmlns="http://www.w3.org/2000/svg" {...svgStyle}><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></svg>,
  ExternalLink: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style={{ width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }}><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>,
  Search: <svg xmlns="http://www.w3.org/2000/svg" {...svgStyle}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>,
  Settings: <svg xmlns="http://www.w3.org/2000/svg" {...svgStyle}><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>,
  Activity: <svg xmlns="http://www.w3.org/2000/svg" {...svgStyle}><path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/></svg>,
  Clock: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style={{ width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  User: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style={{ width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  Mail: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style={{ width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }}><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>,
}

interface Stats {
  products: number
  categories: number
  pages: number
  enquiries: number
  blogPosts: number
  socialAccounts: number
}

interface VisitorStats {
  totalSessions: number
  uniqueVisitors: number
  totalPageViews: number
  avgDuration: number
  bounceRate: number
  avgLeadScore: number
}

interface Enquiry {
  id: string
  name: string
  email: string
  message: string
  createdAt: string
}

interface Product {
  id: string
  name: string
  category?: { name: string }
  createdAt: string
}

interface SeoAudit {
  score: number
}

const statCards = [
  { label: 'Products', key: 'products' as keyof Stats, href: '/admin/products', icon: 'Pill', gradient: 'linear-gradient(135deg, #10b981, #059669)' },
  { label: 'Categories', key: 'categories' as keyof Stats, href: '/admin/categories', icon: 'FolderTree', gradient: 'linear-gradient(135deg, #3b82f6, #2563eb)' },
  { label: 'Pages', key: 'pages' as keyof Stats, href: '/admin/pages', icon: 'FileText', gradient: 'linear-gradient(135deg, #8b5cf6, #7c3aed)' },
  { label: 'New Enquiries', key: 'enquiries' as keyof Stats, href: '/admin/enquiries', icon: 'MessageSquare', gradient: 'linear-gradient(135deg, #f59e0b, #d97706)' },
  { label: 'Blog Posts', key: 'blogPosts' as keyof Stats, href: '/admin/blog', icon: 'Blog', gradient: 'linear-gradient(135deg, #ec4899, #db2777)' },
  { label: 'Social Accounts', key: 'socialAccounts' as keyof Stats, href: '/admin/social', icon: 'Share2', gradient: 'linear-gradient(135deg, #06b6d4, #0891b2)' },
]

function CircularProgress({ score }: { score: number }) {
  const radius = 40
  const stroke = 6
  const normalizedRadius = radius - stroke
  const circumference = normalizedRadius * 2 * Math.PI
  const offset = circumference - (score / 100) * circumference
  const color = score >= 80 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444'

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={radius * 2} height={radius * 2} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={radius}
          cy={radius}
          r={normalizedRadius}
          fill="none"
          stroke="var(--border)"
          strokeWidth={stroke}
        />
        <circle
          cx={radius}
          cy={radius}
          r={normalizedRadius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
        />
      </svg>
      <div style={{ position: 'absolute', textAlign: 'center' }}>
        <span style={{ fontSize: 22, fontWeight: 700, fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>{score}</span>
        <span style={{ fontSize: 11, color: 'var(--muted-foreground)' }}>/100</span>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({ products: 0, categories: 0, pages: 0, enquiries: 0, blogPosts: 0, socialAccounts: 0 })
  const [recentEnquiries, setRecentEnquiries] = useState<Enquiry[]>([])
  const [recentProducts, setRecentProducts] = useState<Product[]>([])
  const [seoAudit, setSeoAudit] = useState<SeoAudit | null>(null)
  const [visitorStats, setVisitorStats] = useState<VisitorStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/products').then(r => r.json()).catch(() => []),
      fetch('/api/categories').then(r => r.json()).catch(() => []),
      fetch('/api/pages').then(r => r.json()).catch(() => []),
      fetch('/api/enquiries').then(r => r.json()).catch(() => []),
      fetch('/api/blog').then(r => r.json()).catch(() => []),
      fetch('/api/social').then(r => r.json()).catch(() => []),
      fetch('/api/seo/audit').then(r => r.json()).catch(() => ({ score: 0 })),
      fetch('/api/vi/analytics?days=30').then(r => r.json()).catch(() => null),
    ]).then(([products, categories, pages, enquiries, blog, social, seo, vi]) => {
      setStats({
        products: Array.isArray(products) ? products.length : 0,
        categories: Array.isArray(categories) ? categories.length : 0,
        pages: Array.isArray(pages) ? pages.length : 0,
        enquiries: Array.isArray(enquiries) ? enquiries.filter((e: any) => !e.read).length : 0,
        blogPosts: Array.isArray(blog) ? blog.length : 0,
        socialAccounts: Array.isArray(social) ? social.length : 0,
      })
      const sortedEnquiries: Enquiry[] = Array.isArray(enquiries) ? enquiries.slice().sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5) : []
      setRecentEnquiries(sortedEnquiries)
      const sortedProducts: Product[] = Array.isArray(products) ? products.slice().sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5) : []
      setRecentProducts(sortedProducts)
      setSeoAudit(seo)
      if (vi?.overview) setVisitorStats(vi.overview)
      setLoading(false)
    })
  }, [])

  const formatDate = (d: string) => {
    const date = new Date(d)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const truncate = (s: string, n: number) => s && s.length > n ? s.slice(0, n) + '...' : s

  return (
    <div>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)', margin: 0 }}>Dashboard</h1>
        <p style={{ fontSize: 14, marginTop: 4, color: 'var(--muted-foreground)' }}>Overview of your pharmaceutical catalog</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 20, marginBottom: 32 }}>
        {statCards.map(card => (
          <Link key={card.label} href={card.href}
            style={{
              position: 'relative',
              overflow: 'hidden',
              borderRadius: 12,
              background: card.gradient,
              padding: 20,
              color: 'white',
              textDecoration: 'none',
              transition: 'all 0.2s',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ opacity: 0.7 }}>{icons[card.icon as keyof typeof icons]}</span>
              <span style={{ opacity: 0.4 }}>{icons.ExternalLink}</span>
            </div>
            <p style={{ fontSize: 28, fontWeight: 700, fontFamily: 'Outfit, sans-serif', margin: 0, lineHeight: 1 }}>
              {loading ? '--' : stats[card.key]}
            </p>
            <p style={{ fontSize: 13, marginTop: 4, opacity: 0.85, margin: '4px 0 0' }}>{card.label}</p>
          </Link>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20, marginBottom: 32 }}>
        <div style={{ backgroundColor: 'var(--background)', borderRadius: 12, border: '1px solid var(--border)', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)', margin: 0 }}>Recent Enquiries</h2>
            <Link href="/admin/enquiries" style={{ fontSize: 13, color: 'var(--primary)', textDecoration: 'none', fontWeight: 500 }}>View All</Link>
          </div>
          <div style={{ padding: 0 }}>
            {loading ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--muted-foreground)', fontSize: 13 }}>Loading...</div>
            ) : recentEnquiries.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--muted-foreground)', fontSize: 13 }}>No enquiries yet</div>
            ) : (
              recentEnquiries.map((eq, i) => (
                <div key={eq.id} style={{ padding: '14px 24px', borderBottom: i < recentEnquiries.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: 'var(--muted-foreground)' }}>{icons.User}</span>
                      <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--foreground)' }}>{eq.name}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--muted-foreground)', fontSize: 12 }}>
                      {icons.Clock}
                      <span>{formatDate(eq.createdAt)}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 22 }}>
                    <span style={{ color: 'var(--muted-foreground)' }}>{icons.Mail}</span>
                    <span style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>{eq.email}</span>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--muted-foreground)', margin: 0, paddingLeft: 22, lineHeight: 1.5 }}>{truncate(eq.message, 120)}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div style={{ backgroundColor: 'var(--background)', borderRadius: 12, border: '1px solid var(--border)', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)', margin: 0 }}>Recent Products</h2>
            <Link href="/admin/products" style={{ fontSize: 13, color: 'var(--primary)', textDecoration: 'none', fontWeight: 500 }}>View All</Link>
          </div>
          <div>
            {loading ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--muted-foreground)', fontSize: 13 }}>Loading...</div>
            ) : recentProducts.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--muted-foreground)', fontSize: 13 }}>No products yet</div>
            ) : (
              recentProducts.map((p, i) => (
                <div key={p.id} style={{ padding: '14px 24px', borderBottom: i < recentProducts.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--foreground)', margin: 0 }}>{p.name}</p>
                    <p style={{ fontSize: 12, color: 'var(--muted-foreground)', margin: '2px 0 0' }}>{p.category?.name || 'Uncategorized'}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--muted-foreground)', fontSize: 12 }}>
                    {icons.Clock}
                    <span>{formatDate(p.createdAt)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20, marginBottom: 32 }}>
        <div style={{ backgroundColor: 'var(--background)', borderRadius: 12, border: '1px solid var(--border)', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 24px' }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)', margin: '0 0 20px' }}>SEO Score</h2>
          {loading ? (
            <div style={{ color: 'var(--muted-foreground)', fontSize: 13 }}>Loading...</div>
          ) : (
            <CircularProgress score={seoAudit?.score ?? 0} />
          )}
          <Link href="/admin/seo" style={{ marginTop: 20, fontSize: 13, color: 'var(--primary)', textDecoration: 'none', fontWeight: 500 }}>View Full Report</Link>
        </div>

        <div style={{ backgroundColor: 'var(--background)', borderRadius: 12, border: '1px solid var(--border)', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: 'var(--primary)' }}>{icons.Activity}</span>
            <h2 style={{ fontSize: 15, fontWeight: 600, fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)', margin: 0 }}>Site Health</h2>
          </div>
          <div style={{ padding: 8 }}>
            {[
              { label: 'SEO Audit', href: '/admin/seo', icon: icons.Search, desc: 'Check your site SEO performance' },
              { label: 'Social Audit', href: '/admin/social', icon: icons.Share2, desc: 'Review connected social accounts' },
              { label: 'Settings', href: '/admin/settings', icon: icons.Settings, desc: 'Manage site configuration' },
            ].map((item, i, arr) => (
              <Link key={item.label} href={item.href} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', textDecoration: 'none', borderRadius: 8, transition: 'background 0.15s' }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--muted-foreground)') ? undefined : undefined}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <span style={{ color: 'var(--primary)', flexShrink: 0 }}>{item.icon}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--foreground)', margin: 0 }}>{item.label}</p>
                  <p style={{ fontSize: 12, color: 'var(--muted-foreground)', margin: '2px 0 0' }}>{item.desc}</p>
                </div>
                <span style={{ color: 'var(--muted-foreground)', flexShrink: 0 }}>{icons.ExternalLink}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Visitor Intelligence */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)', margin: 0 }}>Visitor Intelligence</h2>
            <p style={{ fontSize: 13, marginTop: 2, color: 'var(--muted-foreground)' }}>Last 30 days overview</p>
          </div>
          <a href="/admin/visitors" style={{ fontSize: 13, color: 'var(--primary)', textDecoration: 'none', fontWeight: 500 }}>View Details</a>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
          {[
            { label: 'Total Sessions', value: visitorStats?.totalSessions ?? '--', color: '#3b82f6' },
            { label: 'Unique Visitors', value: visitorStats?.uniqueVisitors ?? '--', color: '#8b5cf6' },
            { label: 'Page Views', value: visitorStats?.totalPageViews ?? '--', color: '#10b981' },
            { label: 'Avg Duration', value: visitorStats ? `${Math.floor(visitorStats.avgDuration / 60)}m ${visitorStats.avgDuration % 60}s` : '--', color: '#f59e0b' },
            { label: 'Bounce Rate', value: visitorStats ? `${visitorStats.bounceRate.toFixed(1)}%` : '--', color: '#ef4444' },
            { label: 'Avg Lead Score', value: visitorStats ? visitorStats.avgLeadScore.toFixed(1) : '--', color: '#06b6d4' },
          ].map(card => (
            <div key={card.label}
              style={{
                backgroundColor: 'var(--background)',
                borderRadius: 12,
                border: '1px solid var(--border)',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                padding: '18px 20px',
                borderLeft: `3px solid ${card.color}`,
              }}
            >
              <p style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted-foreground)', margin: '0 0 8px' }}>{card.label}</p>
              <p style={{ fontSize: 24, fontWeight: 700, fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)', margin: 0 }}>
                {loading ? '--' : card.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
