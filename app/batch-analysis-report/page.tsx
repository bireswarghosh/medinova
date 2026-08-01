'use client'
import { useEffect, useState } from 'react'
import SiteHeader from '../components/SiteHeader'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'
const ADMIN_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

interface Category { id: number; name: string; type: string }
interface Product { id: number; name: string; slug: string; image: string; composition: string; packing: string; categoryId: number | null }
interface BatchFile { id: number; originalName: string; fileUrl: string; fileSize: number }
interface BatchAnalysis {
  id: number; batchNumber: string; expDate: string; hsn: string; mrp: string; notes: string; createdAt: string
  product: Product
  files: BatchFile[]
}

const footerLinks = {
  quick: [
    { label: 'Home', url: '/' },
    { label: 'About Us', url: '/about-us' },
    { label: 'PCD Pharma Franchise', url: '/pcd-franchise-services' },
    { label: 'Third Party Manufacturing', url: '/third-party-manufacturing' },
    { label: 'Partner With Us', url: '/partner-with-us' },
    { label: 'Blog', url: '/blog' },
    { label: 'Contact Us', url: '/contact-us' },
  ],
  products: [
    { label: 'Tablets', url: '/tablets' },
    { label: 'Capsules', url: '/capsules-softgel-capsules' },
    { label: 'Syrups', url: '/syrups-suspension' },
    { label: 'Injections', url: '/injections-infusion' },
    { label: 'Ointments', url: '/ointments-cream-gel-oil' },
    { label: 'Dry Syrups', url: '/dry-syrups' },
  ],
}

const siteStyles = `
  /* ===== Footer ===== */
  .site-footer.style-2.footer-dark { background: linear-gradient(135deg,#05105a 0%,#0a1a40 40%,#0d2818 100%); color: rgba(255,255,255,.8); }
  .site-footer .widget { padding: 0 !important; background-color: transparent !important; }
  .site-footer .widget_about { padding: 0 !important; background-color: transparent !important; }
  .site-footer .widget_services { padding: 0 !important; background-color: transparent !important; }
  .site-footer .footer-title { font-size: 16px; font-weight: 700; color: #fff; text-transform: uppercase; letter-spacing: .5px; margin-bottom: 16px; }
  .site-footer .list-hover1 { list-style: none; padding: 0; margin: 0; }
  .site-footer .list-hover1 li { margin-bottom: 8px; }
  .site-footer .list-hover1 li a { color: rgba(255,255,255,.65); font-size: 14px; text-decoration: none; transition: all .3s; }
  .site-footer .list-hover1 li a:hover { color: #16a34a; padding-left: 4px; }
  .site-footer .footer-social a { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 50%; background: rgba(255,255,255,.1); color: #fff; margin-right: 8px; transition: all .3s; }
  .site-footer .footer-social a:hover { background: #16a34a !important; color: #fff !important; transform: translateY(-2px); }
  .site-footer .footer-head { padding: 20px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
  .site-footer .footer-top { padding: 60px 0 40px; }
  .site-footer .footer-contact-card { display: flex; align-items: center; gap: 12px; padding: 16px 14px; border-radius: 12px; background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.08); text-decoration: none; transition: all .35s cubic-bezier(.4,0,.2,1); cursor: pointer; min-width: 0; }
  .site-footer .footer-contact-card:hover { background: rgba(255,255,255,.08) !important; border-color: rgba(22,163,74,.4) !important; transform: translateY(-4px); box-shadow: 0 8px 30px rgba(22,163,74,.15), 0 0 40px rgba(22,163,74,.08); }
  .site-footer .footer-contact-card:hover .footer-contact-icon-box { background: linear-gradient(135deg,#22c55e,#4ade80) !important; box-shadow: 0 4px 20px rgba(22,163,74,.5) !important; transform: scale(1.1) rotate(-3deg); }
  .site-footer .footer-contact-icon-box { width: 42px; height: 42px; border-radius: 10px; background: linear-gradient(135deg,#16a34a,#22c55e); display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all .35s cubic-bezier(.4,0,.2,1); box-shadow: 0 4px 15px rgba(22,163,74,.3); }
  .site-footer .footer-bottom { border-top: 1px solid rgba(255,255,255,.08); padding: 16px 0; }
  .site-footer .footer-bottom p { margin: 0; color: rgba(255,255,255,.5); font-size: 13px; }
  .site-footer .footer-bottom a { color: #16a34a; text-decoration: none; }
  p, span, h1, h2, h3, h4, h5, h6 { font-family: inherit; }
`

export default function BatchAnalysisReport() {
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [categoryId, setCategoryId] = useState('')
  const [productId, setProductId] = useState('')
  const [batchSearch, setBatchSearch] = useState('')
  const [results, setResults] = useState<BatchAnalysis[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [siteLogo, setSiteLogo] = useState('/storage/photos/yDr0VjqsOur3Ga5Bl8K0bi2Esvv5f27YQLBhGv6M.webp')

  useEffect(() => {
    fetch(`${ADMIN_URL}/api/public/categories`).then(r => r.json()).then(setCategories).catch(() => {})
    fetch(`${ADMIN_URL}/api/public/products`).then(r => r.json()).then(setProducts).catch(() => {})
    fetch('/site-settings.json').then(r => r.ok ? r.json() : null).then(d => {
      if (d?.site_logo) setSiteLogo(d.site_logo)
    }).catch(() => {})
  }, [])



  const filteredProducts = categoryId
    ? products.filter(p => p.categoryId === Number(categoryId))
    : products

  async function handleSearch() {
    setLoading(true); setSearched(true)
    const params = new URLSearchParams()
    if (productId) params.set('productId', productId)
    if (categoryId && !productId) params.set('categoryId', categoryId)
    if (batchSearch.trim()) params.set('batchNumber', batchSearch.trim())
    try {
      const res = await fetch(`${ADMIN_URL}/api/public/batch-analysis?${params.toString()}`)
      const data = await res.json()
      setResults(data)
    } catch { setResults([]) }
    setLoading(false)
  }

  function fmtSize(b: number) { if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'; return (b / 1048576).toFixed(1) + ' MB' }
  function handleKeyDown(e: React.KeyboardEvent) { if (e.key === 'Enter') handleSearch() }

  const dosageCategories = categories.filter(c => c.type === 'dosage_form')
  const therapyCategories = categories.filter(c => c.type === 'therapy_wise')

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: siteStyles }} />
      <link rel="stylesheet" href="/assets/css/app.min.css" />
      <link rel="stylesheet" href="/assets/css/fontawesome.min.css" />
      <link rel="stylesheet" href="/assets/css/style.css" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Poppins:wght@400;600&display=swap" rel="stylesheet" />

      <SiteHeader logo={siteLogo} />
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'linear-gradient(135deg, #ecfdf5 0%, #f8fafc 38%, #f0fdf4 100%)', fontFamily: 'Poppins, Inter, sans-serif' }}>

        {/* Main Content */}
        <main style={{ flex: 1, maxWidth: '960px', width: '100%', margin: '0 auto', padding: '32px 20px 60px' }}>
          {/* Page Title */}
          <div style={{ marginBottom: '28px' }}>
            <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#0f172a', margin: '0 0 8px', fontFamily: 'Outfit, sans-serif' }}>
              Batch Analysis Report
            </h1>
            <p style={{ fontSize: '15px', color: '#64748b', margin: 0 }}>
              Search product batch information and analysis PDFs
            </p>
          </div>

          {/* Search Box */}
          <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '24px', marginBottom: '28px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '12px', alignItems: 'end' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#64748b', marginBottom: '6px', textTransform: 'uppercase' }}>Category</label>
                <select value={categoryId} onChange={e => { setCategoryId(e.target.value); setProductId('') }}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px', color: '#1e293b', outline: 'none', backgroundColor: 'white' }}>
                  <option value="">All Categories</option>
                  {dosageCategories.length > 0 && <optgroup label="Dosage Form">{dosageCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>}
                  {therapyCategories.length > 0 && <optgroup label="Therapy Wise">{therapyCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#64748b', marginBottom: '6px', textTransform: 'uppercase' }}>Product Name</label>
                <select value={productId} onChange={e => setProductId(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px', color: '#1e293b', outline: 'none', backgroundColor: 'white' }}>
                  <option value="">All Products</option>
                  {filteredProducts.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#64748b', marginBottom: '6px', textTransform: 'uppercase' }}>Batch Number</label>
                <input value={batchSearch} onChange={e => setBatchSearch(e.target.value)} onKeyDown={handleKeyDown}
                  placeholder="Enter batch number..."
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px', color: '#1e293b', outline: 'none' }}
                  onFocus={e => { e.currentTarget.style.borderColor = '#16a34a'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(22,163,74,0.1)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = '#d1d5db'; e.currentTarget.style.boxShadow = 'none' }} />
              </div>
              <button onClick={handleSearch} disabled={loading}
                style={{ padding: '10px 28px', borderRadius: '8px', backgroundColor: '#16a34a', color: 'white', fontSize: '14px', fontWeight: '600', border: 'none', cursor: loading ? 'wait' : 'pointer', whiteSpace: 'nowrap', opacity: loading ? 0.7 : 1, transition: 'background .2s' }}
                onMouseEnter={e => { if (!loading) e.currentTarget.style.backgroundColor = '#15803d' }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#16a34a' }}>
                {loading ? 'Searching...' : 'Search'}
              </button>
            </div>
          </div>

          {/* Empty State */}
          {searched && results.length === 0 && !loading && (
            <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '48px', textAlign: 'center' }}>
              <i className="fal fa-search" style={{ fontSize: '48px', color: '#cbd5e1', marginBottom: '16px', display: 'block' }}></i>
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#1e293b', margin: '0 0 4px' }}>No Results Found</h3>
              <p style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>Try adjusting your search filters</p>
            </div>
          )}

          {!searched && (
            <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '48px', textAlign: 'center' }}>
              <i className="fal fa-flask" style={{ fontSize: '48px', color: '#bbf7d0', marginBottom: '16px', display: 'block' }}></i>
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#1e293b', margin: '0 0 4px' }}>Search for Batch Information</h3>
              <p style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>Select a product and/or enter a batch number to view analysis reports</p>
            </div>
          )}

          {/* Results */}
          {results.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {results.map(batch => (
                <div key={batch.id} style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '20px', flexWrap: 'wrap' }}>
                    <div style={{ width: '80px', height: '80px', borderRadius: '10px', overflow: 'hidden', border: '1px solid #e2e8f0', backgroundColor: '#f0fdf4', flexShrink: 0 }}>
                      {batch.product.image ? (
                        <img src={batch.product.image.startsWith('http') ? batch.product.image : SITE_URL + batch.product.image}
                          alt={batch.product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', fontWeight: '700', color: '#86efac' }}>
                          {batch.product.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: '200px' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: '0 0 4px', fontFamily: 'Outfit, sans-serif' }}>{batch.product.name}</h3>
                      {batch.product.composition && <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 2px' }}>{batch.product.composition}</p>}
                      {batch.product.packing && <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>{batch.product.packing}</p>}
                    </div>
                    <div style={{ display: 'flex', gap: '12px', flexShrink: 0, flexWrap: 'wrap' }}>
                      <div style={{ textAlign: 'center' }}>
                        <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: '6px', fontSize: '13px', fontWeight: '700', backgroundColor: '#dcfce7', color: '#166534' }}>{batch.batchNumber}</span>
                        <p style={{ fontSize: '11px', color: '#94a3b8', margin: '4px 0 0' }}>Batch</p>
                      </div>
                      {batch.expDate && <div style={{ textAlign: 'center' }}>
                        <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: '6px', fontSize: '13px', fontWeight: '600', backgroundColor: '#fef3c7', color: '#92400e' }}>{batch.expDate}</span>
                        <p style={{ fontSize: '11px', color: '#94a3b8', margin: '4px 0 0' }}>Exp</p>
                      </div>}
                      {batch.hsn && <div style={{ textAlign: 'center' }}>
                        <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: '6px', fontSize: '13px', fontWeight: '600', backgroundColor: '#f0fdf4', color: '#166534' }}>{batch.hsn}</span>
                        <p style={{ fontSize: '11px', color: '#94a3b8', margin: '4px 0 0' }}>HSN</p>
                      </div>}
                      {batch.mrp && <div style={{ textAlign: 'center' }}>
                        <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: '6px', fontSize: '13px', fontWeight: '700', backgroundColor: '#fef2f2', color: '#991b1b' }}>₹{batch.mrp}</span>
                        <p style={{ fontSize: '11px', color: '#94a3b8', margin: '4px 0 0' }}>MRP</p>
                      </div>}
                    </div>
                  </div>

                  {batch.files.length > 0 && (
                    <div style={{ borderTop: '1px solid #f1f5f9', padding: '16px 20px', backgroundColor: '#f0fdf4' }}>
                      <p style={{ fontSize: '12px', fontWeight: '600', color: '#166534', textTransform: 'uppercase', margin: '0 0 10px' }}>
                        <i className="fas fa-file-pdf" style={{ marginRight: '6px' }}></i>
                        Analysis PDFs ({batch.files.length})
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {batch.files.map(f => (
                          <a key={f.id} href={f.fileUrl} target="_blank" rel="noopener noreferrer"
                            style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', textDecoration: 'none', transition: 'background-color 0.15s', backgroundColor: '#fff' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#f0fdf4' }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#fff' }}>
                            <div style={{ width: '32px', height: '32px', borderRadius: '6px', backgroundColor: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <i className="fas fa-file-pdf" style={{ color: '#ef4444', fontSize: '16px' }}></i>
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <p style={{ fontSize: '13px', fontWeight: '600', color: '#1e293b', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.originalName}</p>
                              <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0 }}>{fmtSize(f.fileSize)}</p>
                            </div>
                            <i className="fas fa-download" style={{ color: '#94a3b8', fontSize: '14px', flexShrink: 0 }}></i>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="site-footer style-2 footer-dark background-blend-luminosity" style={{ background: 'linear-gradient(135deg,#05105a 0%,#0a1a40 40%,#0d2818 100%)' }}>
          <div className="footer-head">
            <div className="container">
              <div>
                <div className="row align-items-center">
                  <div className="col-lg-12 col-md-12 text-center">
                    <div className="footer-logo logo-white">
                      <a href="/"><img src="/images/uploads/1783929968715-hwnse0.png" alt="Ethics Medinova" style={{ maxHeight: '60px' }} /></a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="footer-top">
            <div className="container">
              <div className="row">
                <div className="col-xl-3 col-lg-6 col-sm-12">
                  <div className="widget widget_about me-2">
                    <h2 className="footer-title" style={{ fontSize: '20px', fontWeight: 700, color: '#fff', marginBottom: '12px' }}>Ethics Medinova</h2>
                    <p style={{ color: 'rgba(255,255,255,.7)', lineHeight: '1.7', fontSize: '14px' }}>Trusted ISO certified Pharma Company in India. A decade of experience delivering high-quality pharmaceutical products as leading manufacturers and suppliers.</p>
                    <div className="footer-social" style={{ marginTop: '20px' }}>
                      <a href="https://www.facebook.com/ethicsmedinova" target="_blank" rel="noopener noreferrer"><i className="fab fa-facebook-f"></i></a>
                      <a href="https://www.instagram.com/ethicsmedinova" target="_blank" rel="noopener noreferrer"><i className="fab fa-instagram"></i></a>
                      <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer"><i className="fab fa-linkedin-in"></i></a>
                      <a href="https://wa.me/919855986633" target="_blank" rel="noopener noreferrer"><i className="fab fa-whatsapp"></i></a>
                    </div>
                  </div>
                </div>

                <div className="col-xl-9 col-sm-12">
                  <div className="row">
                    <div className="col-xl-3 col-md-3 col-6">
                      <div className="widget widget_services">
                        <h2 className="footer-title">Our Services</h2>
                        <ul className="list-hover1">
                          <li><a href="/pcd-franchise-services"><span>PCD Franchise</span></a></li>
                          <li><a href="/third-party-manufacturing"><span>Third Party Manufacturing</span></a></li>
                          <li><a href="/ethical-promotion"><span>Ethical Promotion</span></a></li>
                          <li><a href="/partner-with-us"><span>Partner With Us</span></a></li>
                        </ul>
                      </div>
                    </div>

                    <div className="col-xl-3 col-md-3 col-6">
                      <div className="widget widget_services">
                        <h2 className="footer-title">Quick Links</h2>
                        <ul className="list-hover1">
                          {footerLinks.quick.map(l => <li key={l.label}><a href={l.url}><span>{l.label}</span></a></li>)}
                        </ul>
                      </div>
                    </div>

                    <div className="col-xl-3 col-md-3 col-6">
                      <div className="widget widget_services">
                        <h2 className="footer-title">Our Products</h2>
                        <ul className="list-hover1">
                          {footerLinks.products.map(l => <li key={l.label}><a href={l.url}><span>{l.label}</span></a></li>)}
                        </ul>
                      </div>
                    </div>

                    <div className="col-xl-3 col-md-3 col-6">
                      <div className="widget widget_services">
                        <h2 className="footer-title">Our Divisions</h2>
                        <ul className="list-hover1">
                          <li><a href="https://ethicsmedinova.com/" target="_blank"><span>Ethics Medinova</span></a></li>
                          <li><a href="http://www.edlarkdermacare.com/" target="_blank"><span>Edlark Derma Care</span></a></li>
                          <li><a href="https://norchemhealthcare.com/" target="_blank"><span>Norchem Healthcare</span></a></li>
                          <li><a href="http://redniruscardio.com/" target="_blank"><span>Rednirus Cardio Care</span></a></li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="footer-middle" style={{ padding: '40px 0', borderTop: '1px solid rgba(255,255,255,.08)', borderBottom: '1px solid rgba(255,255,255,.08)' }}>
            <div className="container">
              <div className="row g-4 align-items-center">
                <div className="col-xl-4 col-lg-12 col-md-12">
                  <div className="footer-touch-title">
                    <h3 style={{ color: '#fff', fontSize: '22px', fontWeight: 700, margin: '0 0 6px' }}>Get in Touch with us</h3>
                    <p style={{ color: 'rgba(255,255,255,.5)', fontSize: '14px', margin: 0 }}>We'd love to hear from you. Reach out anytime!</p>
                  </div>
                </div>
                <div className="col-xl-8 col-lg-12 col-md-12">
                  <div className="row g-3">
                    <div className="col-lg-4 col-md-4 col-sm-4">
                      <a href="tel:+919855986633" className="footer-contact-card">
                        <div className="footer-contact-icon-box"><i className="fas fa-phone-alt" style={{ color: '#fff', fontSize: '16px' }}></i></div>
                        <div>
                          <h5 style={{ color: 'rgba(255,255,255,.5)', fontSize: '10px', fontWeight: 600, margin: '0 0 3px', textTransform: 'uppercase', letterSpacing: '.8px' }}>Call Us</h5>
                          <span style={{ color: '#fff', fontSize: '13px', fontWeight: 500 }}>+91-98559 86633</span>
                        </div>
                      </a>
                    </div>
                    <div className="col-lg-4 col-md-4 col-sm-4">
                      <a href="mailto:info@ethicsmedinova.com" className="footer-contact-card">
                        <div className="footer-contact-icon-box"><i className="fas fa-envelope" style={{ color: '#fff', fontSize: '16px' }}></i></div>
                        <div>
                          <h5 style={{ color: 'rgba(255,255,255,.5)', fontSize: '10px', fontWeight: 600, margin: '0 0 3px', textTransform: 'uppercase', letterSpacing: '.8px' }}>Email Us</h5>
                          <span style={{ color: '#fff', fontSize: '12px', fontWeight: 500 }}>info@ethicsmedinova.com</span>
                        </div>
                      </a>
                    </div>
                    <div className="col-lg-4 col-md-4 col-sm-4">
                      <div className="footer-contact-card" style={{ cursor: 'default' }}>
                        <div className="footer-contact-icon-box"><i className="fas fa-clock" style={{ color: '#fff', fontSize: '16px' }}></i></div>
                        <div>
                          <h5 style={{ color: 'rgba(255,255,255,.5)', fontSize: '10px', fontWeight: 600, margin: '0 0 3px', textTransform: 'uppercase', letterSpacing: '.8px' }}>Working Hours</h5>
                          <span style={{ color: '#fff', fontSize: '13px', fontWeight: 500 }}>Mon - Sat: 10 - 19:30</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <div className="container">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <p className="copyright-text">&copy; 2026 <a href="/">Ethics Medinova</a>. All Rights Reserved.</p>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <a href="/privacy-policy" style={{ color: 'rgba(255,255,255,.5)', textDecoration: 'none', fontSize: '13px', transition: 'color .3s' }}>Privacy Policy</a>
                  <a href="/terms-and-conditions" style={{ color: 'rgba(255,255,255,.5)', textDecoration: 'none', fontSize: '13px', transition: 'color .3s' }}>Terms &amp; Conditions</a>
                  <a href="/disclaimer" style={{ color: 'rgba(255,255,255,.5)', textDecoration: 'none', fontSize: '13px', transition: 'color .3s' }}>Disclaimer</a>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  )
}
