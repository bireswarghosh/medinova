'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: 'LayoutDashboard', perm: '' },
  { href: '/admin/homepage', label: 'Home Page', icon: 'Home', perm: 'settings:read' },
  { href: '/admin/products', label: 'Products', icon: 'Pill', perm: 'products:read' },
  { href: '/admin/product-templates', label: 'Product Templates', icon: 'FileJson', perm: 'settings:read' },
  { href: '/admin/categories', label: 'Categories', icon: 'FolderTree', perm: 'categories:read' },
  { href: '/admin/batch-analysis', label: 'Batch Analysis', icon: 'FlaskConical', perm: 'products:read' },
  { href: '/admin/visual-aids', label: 'Visual Aids', icon: 'ImageIcon', perm: 'visual_aids:read' },
  { href: '/admin/pages', label: 'Pages', icon: 'FileText', perm: 'pages:read' },
  { href: '/admin/blog', label: 'Blog', icon: 'PenTool', perm: 'blog:read' },
  { href: '/admin/blog-templates', label: 'Blog Templates', icon: 'FileJson', perm: 'settings:read' },
  { href: '/admin/enquiries', label: 'Enquiries', icon: 'MessageSquare', perm: 'enquiries:read' },
  { href: '/admin/visitors', label: 'Visitor Intel', icon: 'Eye', perm: 'visitors:read' },
  { href: '/admin/seo', label: 'SEO Audit', icon: 'Search', perm: 'seo:read' },
  { href: '/admin/menu', label: 'Menu', icon: 'MenuIcon', perm: 'menu:read' },
  { href: '/admin/settings', label: 'Settings', icon: 'Settings', perm: 'settings:read' },
  { href: '/admin/ai-chat', label: 'AI Chat', icon: 'Bot', perm: 'ai_chat:read' },
  { href: '/admin/users', label: 'Users & Roles', icon: 'Users', perm: 'users:read' },
  { href: '/admin/audit', label: 'Audit Log', icon: 'ClipboardList', perm: 'audit:read' },
]

const icons: Record<string, React.ReactNode> = {
  LayoutDashboard: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>,
  Home: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  Pill: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>,
  FolderTree: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 10h7a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1z"/><path d="M3 2h7a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z"/><path d="M9 22V10"/><path d="M3 10V8"/><path d="M3 16h6"/></svg>,
  FileText: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>,
  MessageSquare: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  LogOut: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>,
  ChevronDown: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>,
  X: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>,
  Search: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>,
  Settings: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>,
  Bot: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>,
  PenTool: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>,
  Eye: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>,
  MenuIcon: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>,
  ImageIcon: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>,
  FlaskConical: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16.5h10"/></svg>,
  Users: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  Shield: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>,
  ClipboardList: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg>,
  FileJson: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M10 12.5a.5.5 0 0 1 .5-.5h3a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1"/><path d="M13 14v2a.5.5 0 0 1-.5.5h-1"/><path d="M9.5 17h.5"/></svg>,
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<{ name: string; email: string; permissions: string[] } | null>(null)
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [siteLogo, setSiteLogo] = useState('')
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.ok ? r.json().then(setUser) : router.push('/login')).finally(() => setLoading(false))
  }, [router])

  useEffect(() => {
    fetch('/api/settings').then(r => r.ok ? r.json() : null).then(d => {
      if (d?.site_logo) setSiteLogo(d.site_logo)
      if (d?.primary_color) {
        document.documentElement.style.setProperty('--primary', d.primary_color)
        const r = parseInt(d.primary_color.slice(1, 3), 16)
        const g = parseInt(d.primary_color.slice(3, 5), 16)
        const b = parseInt(d.primary_color.slice(5, 7), 16)
        document.documentElement.style.setProperty('--sidebar-active', `rgba(${r},${g},${b},0.12)`)
        document.documentElement.style.setProperty('--sidebar-accent', `rgba(${r},${g},${b},0.08)`)
      }
      if (d?.secondary_color) {
        document.documentElement.style.setProperty('--sidebar-accent', d.secondary_color)
      }
    })
  }, [])

  useEffect(() => { setMobileSidebarOpen(false) }, [pathname])

  async function handleLogout() {
    await fetch('/api/auth', { method: 'DELETE' })
    router.push('/login')
  }

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const target = e.target as HTMLElement
      if (!target.closest('.user-menu')) setUserMenuOpen(false)
    }
    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [])

  function isActive(href: string) {
    if (href === '/admin') return pathname === '/admin'
    return pathname.startsWith(href)
  }

  function can(perm: string) {
    if (!user || !perm) return true
    if (user.permissions.includes('*')) return true
    return user.permissions.includes(perm)
  }

  const visibleNav = navItems.filter(item => can(item.perm))

  if (loading) return <div className="min-h-screen flex items-center justify-center" style={{ color: 'var(--muted-foreground)', fontFamily: 'Inter, sans-serif' }}>Loading...</div>
  if (!user) return null

  const sidebarContent = (
    <>
      <div className="h-16 flex items-center gap-3 px-5 border-b shrink-0" style={{ borderColor: 'var(--sidebar-border)' }}>
        <Link href="/admin" className="flex items-center gap-3 overflow-hidden">
          {siteLogo ? (
            <img src={siteLogo} alt="Logo" className="h-10 w-auto object-contain" style={{ maxWidth: '160px' }} />
          ) : (
            <>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ backgroundColor: 'var(--primary)' }}>M</div>
              <div className="overflow-hidden">
                <h1 className="text-base font-semibold whitespace-nowrap" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--sidebar-foreground)' }}>Medinova</h1>
                <p className="text-xs whitespace-nowrap" style={{ color: 'var(--sidebar-muted)' }}>Admin Panel</p>
              </div>
            </>
          )}
        </Link>
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {visibleNav.map(item => (
          <Link key={item.href} href={item.href}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap"
            style={{
              backgroundColor: isActive(item.href) ? 'var(--primary)' : 'transparent',
              color: isActive(item.href) ? 'white' : 'var(--sidebar-foreground)',
            }}
            onMouseEnter={e => {
              if (!isActive(item.href)) {
                ;(e.currentTarget as HTMLElement).style.backgroundColor = 'var(--sidebar-accent)'
                ;(e.currentTarget as HTMLElement).style.color = 'var(--sidebar-accent-foreground)'
              }
            }}
            onMouseLeave={e => {
              if (!isActive(item.href)) {
                ;(e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
                ;(e.currentTarget as HTMLElement).style.color = 'var(--sidebar-foreground)'
              }
            }}
          >
            <span className="shrink-0">{icons[item.icon]}</span>
            <span className="sidebar-label">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="p-3 border-t shrink-0" style={{ borderColor: 'var(--sidebar-border)' }}>
        <button onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap"
          style={{ color: 'var(--sidebar-muted)' }}
          onMouseEnter={e => { ;(e.currentTarget as HTMLElement).style.backgroundColor = 'var(--sidebar-accent)'; ;(e.currentTarget as HTMLElement).style.color = 'var(--destructive)' }}
          onMouseLeave={e => { ;(e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; ;(e.currentTarget as HTMLElement).style.color = 'var(--sidebar-muted)' }}
        >
          <span className="shrink-0">{icons['LogOut']}</span>
          <span className="sidebar-label">Logout</span>
        </button>
      </div>
    </>
  )

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--background)' }}>
      {/* Mobile backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden transition-opacity"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Mobile sidebar (overlay) */}
      <aside
        className="fixed top-0 left-0 h-full z-50 flex flex-col border-r transition-transform duration-300 lg:hidden"
        style={{
          width: '16rem',
          backgroundColor: 'var(--sidebar)',
          borderColor: 'var(--sidebar-border)',
          transform: mobileSidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
        }}
      >
        <div className="flex items-center justify-between h-16 px-5 border-b shrink-0" style={{ borderColor: 'var(--sidebar-border)' }}>
          <Link href="/admin" className="flex items-center gap-3">
            {siteLogo ? (
              <img src={siteLogo} alt="Logo" className="h-10 w-auto object-contain" style={{ maxWidth: '160px' }} />
            ) : (
              <>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ backgroundColor: 'var(--primary)' }}>M</div>
                <div>
                  <h1 className="text-base font-semibold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--sidebar-foreground)' }}>Medinova</h1>
                  <p className="text-xs" style={{ color: 'var(--sidebar-muted)' }}>Admin Panel</p>
                </div>
              </>
            )}
          </Link>
          <button onClick={() => setMobileSidebarOpen(false)} className="p-1 rounded-lg hover:bg-gray-100 transition-colors" style={{ color: 'var(--muted-foreground)' }}>
            {icons['X']}
          </button>
        </div>
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {visibleNav.map(item => (
            <Link key={item.href} href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150"
              style={{
                backgroundColor: isActive(item.href) ? 'var(--primary)' : 'transparent',
                color: isActive(item.href) ? 'white' : 'var(--sidebar-foreground)',
              }}
              onMouseEnter={e => {
                if (!isActive(item.href)) { ;(e.currentTarget as HTMLElement).style.backgroundColor = 'var(--sidebar-accent)'; ;(e.currentTarget as HTMLElement).style.color = 'var(--sidebar-accent-foreground)' }
              }}
              onMouseLeave={e => {
                if (!isActive(item.href)) { ;(e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; ;(e.currentTarget as HTMLElement).style.color = 'var(--sidebar-foreground)' }
              }}
            >
              <span className="shrink-0">{icons[item.icon]}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t shrink-0" style={{ borderColor: 'var(--sidebar-border)' }}>
          <button onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150"
            style={{ color: 'var(--sidebar-muted)' }}
            onMouseEnter={e => { ;(e.currentTarget as HTMLElement).style.backgroundColor = 'var(--sidebar-accent)'; ;(e.currentTarget as HTMLElement).style.color = 'var(--destructive)' }}
            onMouseLeave={e => { ;(e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; ;(e.currentTarget as HTMLElement).style.color = 'var(--sidebar-muted)' }}
          >
            <span className="shrink-0">{icons['LogOut']}</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Desktop sidebar (collapsible, sticky) */}
      <aside
        className="hidden lg:flex flex-col border-r transition-all duration-300 shrink-0 sticky top-0 h-screen"
        style={{
          width: sidebarOpen ? '16rem' : '4.5rem',
          backgroundColor: 'var(--sidebar)',
          borderColor: 'var(--sidebar-border)',
        }}
      >
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-4 sm:px-6 bg-white border-b shrink-0 sticky top-0 z-30" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-3">
            <button onClick={() => isMobile ? setMobileSidebarOpen(true) : setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors" style={{ color: 'var(--muted-foreground)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" x2="21" y1="6" y2="6"/><line x1="3" x2="21" y1="12" y2="12"/><line x1="3" x2="21" y1="18" y2="18"/></svg>
            </button>
            <h2 className="text-lg font-semibold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>
              {navItems.find(i => isActive(i.href))?.label || 'Dashboard'}
            </h2>
          </div>
          <div className="relative user-menu">
            <button onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold" style={{ backgroundColor: 'var(--primary)' }}>
                {user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <span className="text-sm font-medium hidden sm:block" style={{ color: 'var(--foreground)' }}>{user.name}</span>
              <span className="text-xs hidden sm:block" style={{ color: 'var(--sidebar-muted)' }}>{icons['ChevronDown']}</span>
            </button>
            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border shadow-lg py-1 z-50" style={{ borderColor: 'var(--border)' }}>
                <div className="px-4 py-2.5 border-b" style={{ borderColor: 'var(--border)' }}>
                  <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>{user.name}</p>
                  <p className="text-xs" style={{ color: 'var(--sidebar-muted)' }}>{user.email}</p>
                </div>
                <button onClick={handleLogout} className="flex items-center gap-2 w-full px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors" style={{ color: 'var(--destructive)' }}>
                  {icons['LogOut']} Logout
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
