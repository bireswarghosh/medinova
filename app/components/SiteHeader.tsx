'use client'
import { useEffect, useState } from 'react'

interface MenuItem {
  label: string
  url: string
  icon?: string
  target?: string
  children?: MenuItem[]
}

const headerCss = `
  .popup-search-box, .simple-icon.searchBoxToggler, button.searchBoxToggler { display: none !important; }
  .site-logo-img, .header-logo img, #site-logo img, .logo img { max-width: 161px !important; height: auto !important; }
  .header-button:empty { display: none !important; }
  .sticky-wrapper, .menu-area { position: relative !important; z-index: 1000 !important; overflow: visible !important; }

  .th-header.header-layout1 { position: fixed !important; top: 0; left: 0; width: 100%; background: #fff !important; box-shadow: 0 2px 10px rgba(0,0,0,.08); z-index: 99999 !important; isolation: isolate !important; }
  body { padding-top: 80px !important; }

  .th-menu-wrapper {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 100% !important;
    height: 100% !important;
    z-index: 99999 !important;
    display: block !important;
    visibility: hidden !important;
    pointer-events: none !important;
    transition: visibility 0.3s !important;
  }
  .th-menu-wrapper.active {
    visibility: visible !important;
    pointer-events: auto !important;
  }
  .th-menu-wrapper::before {
    content: '' !important;
    position: absolute !important;
    inset: 0 !important;
    background: rgba(0,0,0,0.5) !important;
    opacity: 0 !important;
    transition: opacity 0.3s !important;
  }
  .th-menu-wrapper.active::before {
    opacity: 1 !important;
  }
  .th-menu-wrapper .th-menu-area {
    position: absolute !important;
    top: 0 !important;
    left: 0 !important;
    width: 300px !important;
    max-width: 85vw !important;
    height: 100% !important;
    background: #fff !important;
    overflow-y: auto !important;
    transform: translateX(-100%) !important;
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
    box-shadow: 2px 0 20px rgba(0,0,0,0.15) !important;
    text-align: left !important;
    padding: 0 !important;
  }
  .th-menu-wrapper.active .th-menu-area {
    transform: translateX(0) !important;
  }
  .th-menu-wrapper .th-menu-toggle {
    position: absolute !important;
    top: 12px !important;
    right: 12px !important;
    width: 36px !important;
    height: 36px !important;
    border-radius: 50% !important;
    border: none !important;
    background: #f0fdf4 !important;
    color: #16a34a !important;
    font-size: 16px !important;
    cursor: pointer !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    z-index: 2 !important;
    transition: all 0.2s !important;
  }
  .th-menu-wrapper .th-menu-toggle:hover {
    background: #16a34a !important;
    color: #fff !important;
  }
  .th-menu-wrapper .mobile-logo {
    padding: 20px 20px 10px !important;
    border-bottom: 1px solid #e5e7eb !important;
    text-align: center;
  }
  .th-menu-wrapper .th-mobile-menu {
    padding: 10px 0 !important;
  }
  .th-menu-wrapper .th-mobile-menu ul {
    list-style: none !important;
    padding: 0 !important;
    margin: 0 !important;
  }
  .th-menu-wrapper .th-mobile-menu > ul > li {
    border-bottom: 1px solid #f3f4f6 !important;
  }
  .th-menu-wrapper .th-mobile-menu ul li a {
    display: block !important;
    padding: 12px 20px !important;
    color: #1f2937 !important;
    font-size: 14px !important;
    font-weight: 500 !important;
    text-decoration: none !important;
    transition: background 0.15s !important;
  }
  .th-menu-wrapper .th-mobile-menu ul li a:hover {
    background: #f9fafb !important;
  }
  .th-menu-wrapper .th-mobile-menu ul li.menu-item-has-children > a::after {
    content: "+" !important;
    float: right !important;
    font-size: 16px !important;
    font-weight: 700 !important;
    color: #9ca3af !important;
    transition: transform 0.2s !important;
  }
  .th-menu-wrapper .th-mobile-menu ul li.menu-item-has-children.sub-menu-open > a::after {
    content: "-" !important;
  }
  .th-menu-wrapper .th-mobile-menu ul li ul.sub-menu {
    display: none !important;
    max-height: none !important;
    overflow: visible !important;
    background: #f9fafb !important;
    padding-left: 16px !important;
  }
  .th-menu-wrapper .th-mobile-menu ul li.sub-menu-open > ul.sub-menu {
    display: block !important;
  }
  .th-menu-wrapper .th-mobile-menu ul li ul.sub-menu li {
    border-bottom: 1px solid #f3f4f6 !important;
  }
  .th-menu-wrapper .th-mobile-menu ul li ul.sub-menu li a {
    padding: 10px 20px !important;
    font-size: 13px !important;
    font-weight: 400 !important;
    color: #4b5563 !important;
  }
  .th-menu-toggle-open {
    display: none !important;
    width: 40px !important;
    height: 40px !important;
    border: none !important;
    background: transparent !important;
    color: #14182b !important;
    font-size: 22px !important;
    cursor: pointer !important;
    align-items: center !important;
    justify-content: center !important;
    padding: 0 !important;
    transition: color 0.2s !important;
  }
  .th-menu-toggle-open:hover {
    color: #16a34a !important;
  }

  .th-header .sticky-wrapper.sticky { background: rgba(255,255,255,.97) !important; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); box-shadow: 0 1px 12px rgba(0,0,0,.06) !important; }
  .th-header .menu-area { border-bottom: 1px solid rgba(0,0,0,.05); }
  .th-header .menu-area .container { max-width: 1280px; }

  .menu-area .container > .row { justify-content: center !important; }
  .menu-area .container > .row > .col-auto:first-child { position: absolute !important; left: 0 !important; z-index: 10; }
  .menu-area .container > .row > .col-auto:last-child { position: absolute !important; right: 0 !important; z-index: 10; }
  @media(max-width:991px) {
    .menu-area .container > .row > .col-auto:first-child,
    .menu-area .container > .row > .col-auto:last-child { position: static !important; }
  }
  .main-menu, .main-menu > ul { position: relative !important; overflow: visible !important; }
  .main-menu > ul { display: flex !important; align-items: center !important; gap: 0 !important; position: static !important; justify-content: center !important; }
  .main-menu > ul > li { position: relative !important; margin: 0 !important; }
  .main-menu > ul > li > a { display: inline-flex !important; align-items: center !important; padding: 26px 14px !important; font-size: 14px !important; font-weight: 600 !important; color: #14182b !important; text-decoration: none !important; white-space: nowrap !important; position: relative; }
  .main-menu > ul > li > a > i { margin-right: 6px !important; font-size: 14px !important; color: #16a34a !important; }
  .main-menu > ul > li > a:hover { color: #14182b !important; }
  .main-menu ul li.menu-item-has-children > a { position: relative !important; }
  .main-menu ul li.menu-item-has-children > a::after { content: "+" !important; font-family: inherit !important; margin-left: 6px !important; font-size: 14px !important; font-weight: 700 !important; display: inline-block !important; opacity: .6 !important; line-height: 1 !important; }
  .main-menu ul li.menu-item-has-children:hover > a::after { content: "-" !important; opacity: .9 !important; }
  .main-menu > ul > li > ul.sub-menu { display: block !important; visibility: hidden !important; opacity: 0 !important; max-height: none !important; overflow: visible !important; position: absolute !important; top: 100% !important; left: 0 !important; right: auto !important; width: auto !important; min-width: 220px !important; max-width: 280px !important; background: #fff !important; border: 1px solid rgba(0,0,0,0.06) !important; border-top: 3px solid #16a34a !important; border-radius: 0 0 10px 10px !important; box-shadow: 0 10px 36px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.04) !important; padding: 8px 0 !important; margin: 0 !important; z-index: 99999 !important; transition: opacity .2s ease, visibility .2s !important; pointer-events: none !important; float: none !important; }
  .main-menu > ul > li:hover > ul.sub-menu { visibility: visible !important; opacity: 1 !important; pointer-events: auto !important; }
  .main-menu > ul > li > ul.sub-menu:has(> li.menu-item-has-children) { min-width: 480px !important; max-width: none !important; width: auto !important; padding: 14px 16px !important; display: flex !important; flex-wrap: nowrap !important; gap: 24px !important; }
  .main-menu > ul > li > ul.sub-menu:has(> li.menu-item-has-children) > li { flex: 1 1 0 !important; min-width: 0 !important; padding: 0 !important; }
  .main-menu > ul > li > ul.sub-menu:has(> li.menu-item-has-children) > li.menu-item-has-children > a { font-weight: 700 !important; font-size: 14px !important; color: #16a34a !important; padding: 0 8px 6px !important; border-bottom: 2px solid #16a34a !important; margin-bottom: 4px !important; display: block !important; pointer-events: none !important; white-space: normal !important; }
  .main-menu > ul > li > ul.sub-menu:has(> li.menu-item-has-children) > li > ul.sub-menu { position: static !important; left: auto !important; right: auto !important; top: auto !important; width: 100% !important; min-width: 0 !important; max-width: none !important; display: block !important; visibility: visible !important; opacity: 1 !important; pointer-events: auto !important; background: none !important; border: none !important; border-top: none !important; border-radius: 0 !important; box-shadow: none !important; padding: 0 !important; margin: 0 !important; transform: none !important; float: none !important; }
  .main-menu > ul > li > ul.sub-menu:has(> li.menu-item-has-children) > li > ul.sub-menu > li > a { display: block !important; padding: 4px 8px !important; font-size: 13px !important; color: #555 !important; line-height: 1.8 !important; white-space: normal !important; word-wrap: break-word !important; border-radius: 4px !important; transition: background .15s, color .15s, padding-left .15s !important; }
  .main-menu > ul > li > ul.sub-menu:has(> li.menu-item-has-children) > li > ul.sub-menu > li > a:hover { background: #f0fdf4 !important; color: #16a34a !important; padding-left: 14px !important; }
  .main-menu > ul > li > ul.sub-menu > li { display: block !important; padding: 0 !important; margin: 0 !important; background: none !important; box-shadow: none !important; border-radius: 0 !important; }
  .main-menu > ul > li > ul.sub-menu > li > a { display: block !important; padding: 8px 20px !important; color: #333 !important; font-size: 13.5px !important; font-weight: 400 !important; line-height: 1.7 !important; text-decoration: none !important; white-space: nowrap !important; transition: background .15s, color .15s !important; }
  .main-menu > ul > li > ul.sub-menu > li > a > i { margin-right: 8px !important; font-size: 12px !important; color: #16a34a !important; opacity: 0.8 !important; }
  .main-menu > ul > li > ul.sub-menu > li > a:hover { background: #f0fdf4 !important; color: #16a34a !important; }
  .main-menu ul.sub-menu li a:before { display: none !important; }
  .main-menu > ul > li > ul.sub-menu > li > ul.sub-menu { left: calc(100% + 8px) !important; top: 0 !important; margin-left: 0 !important; transform-origin: top left; border-radius: 10px !important; border-top: 3px solid #16a34a !important; padding: 8px 0 !important; }
  .th-header .header-button { display: flex; align-items: center; }
  @media (max-width: 1500px) { .main-menu > ul > li > a { padding: 26px 10px !important; font-size: 13px !important; } }
  @media (max-width: 1199px) { .main-menu > ul > li > a { padding: 26px 8px !important; font-size: 12px !important; } }
  @media(max-width:991px) { .main-menu > ul > li > ul.sub-menu { display: none !important; visibility: hidden !important; opacity: 0 !important; } }
  @media (max-width: 991px) { .main-menu.d-none.d-lg-inline-block { display: none !important; } .th-menu-toggle-open { display: inline-flex !important; } .menu-area .container > .row { flex-wrap: nowrap !important; } }
`

export default function SiteHeader({ logo }: { logo?: string }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openSubmenus, setOpenSubmenus] = useState<string[]>([])
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])

  useEffect(() => {
    fetch('/menu-data.json')
      .then(r => r.json())
      .then(data => setMenuItems(data))
      .catch(() => setMenuItems([]))
  }, [])

  const toggleSubmenu = (label: string) => {
    setOpenSubmenus(prev => prev.includes(label) ? prev.filter(l => l !== label) : [...prev, label])
  }

  useEffect(() => {
    if (mobileOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  useEffect(() => {
    const onScroll = () => {
      const w = document.querySelector('.sticky-wrapper')
      if (w) {
        if (window.scrollY > 100) w.classList.add('sticky')
        else w.classList.remove('sticky')
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // searchBoxToggler / popup-search-box removed — matches GLOBAL_HEADER_INNER

  const logoSrc = logo || '/storage/photos/yDr0VjqsOur3Ga5Bl8K0bi2Esvv5f27YQLBhGv6M.webp'

  function renderDesktopMenu(items: MenuItem[]): React.ReactNode {
    return items.map(link => {
      const hasSub = !!(link.children && link.children.length > 0)
      return (
        <li key={link.label} className={hasSub ? 'menu-item-has-children' : ''}>
          <a href={link.url}>{link.icon && <i className={link.icon} />}{link.label}</a>
          {hasSub && (
            <ul className="sub-menu">
              {renderDesktopMenu(link.children!)}
            </ul>
          )}
        </li>
      )
    })
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: headerCss }} />
      <div className={`th-menu-wrapper ${mobileOpen ? 'active' : ''}`}>
        <div className="th-menu-area">
          <button className="th-menu-toggle" onClick={() => setMobileOpen(false)}>
            <i className="fas fa-times"></i>
          </button>
          <div className="mobile-logo">
            <a href="/"><img className="site-logo-img" src={logoSrc} style={{ height: '100px' }} alt="Ethics Medinova" /></a>
          </div>
          <div className="th-mobile-menu">
            <ul>
              {menuItems.map(link => (
                <li key={link.label} className={`${link.children ? 'menu-item-has-children' : ''} ${openSubmenus.includes(link.label) ? 'sub-menu-open' : ''}`}>
                  {link.children ? (
                    <>
                      <a href="#" onClick={e => { e.preventDefault(); toggleSubmenu(link.label) }}>
                        <span>{link.icon && <i className={link.icon} />}{link.label}</span>
                      </a>
                      <ul className="sub-menu">
                        {link.children.map(child => (
                          <li key={child.label} className={`${child.children ? 'menu-item-has-children' : ''} ${openSubmenus.includes(child.label) ? 'sub-menu-open' : ''}`}>
                            {child.children ? (
                              <>
                                <a href="#" onClick={e => { e.preventDefault(); toggleSubmenu(child.label) }}>
                                  <span>{child.icon && <i className={child.icon} />}{child.label}</span>
                                </a>
                                <ul className="sub-menu">
                                  {child.children.map(sub => (
                                    <li key={sub.label}><a href={sub.url} onClick={() => setMobileOpen(false)}>{sub.icon && <i className={sub.icon} />}{sub.label}</a></li>
                                  ))}
                                </ul>
                              </>
                            ) : (
                              <a href={child.url} onClick={() => setMobileOpen(false)}>{child.icon && <i className={child.icon} />}{child.label}</a>
                            )}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <a href={link.url} onClick={() => setMobileOpen(false)}>{link.icon && <i className={link.icon} />}{link.label}</a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <header className="th-header header-layout1">
        <div className="sticky-wrapper">
          <div className="menu-area">
            <div className="container">
              <div className="row align-items-center justify-content-between">
                <div className="col-auto">
                  <div className="header-logo">
                    <a href="/">
                      <img className="site-logo-img" src={logoSrc} alt="Ethics Medinova" style={{ maxWidth: '110px' }} />
                    </a>
                  </div>
                </div>
                <div className="col-auto d-none d-lg-inline-block">
                  <nav className="main-menu d-none d-lg-inline-block">
                    <ul>
                      {renderDesktopMenu(menuItems)}
                    </ul>
                  </nav>
                </div>
                <div className="col-auto">
                  <div className="header-button">
                    <button type="button" className="th-menu-toggle-open d-lg-none" aria-label="Open Menu" onClick={() => setMobileOpen(true)}>
                      <i className="fas fa-bars"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
    </>
  )
}
