'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

interface Enquiry { id: number; name: string; email: string; phone: string; city: string; message: string; organization: string; requestType: string; source: string; read: boolean; createdAt: string }

const sourceConfig: Record<string, { label: string; bg: string; color: string }> = {
  product_info: { label: 'Product Info', bg: '#dcfce7', color: '#166534' },
  product_list: { label: 'Product List', bg: '#dbeafe', color: '#1d4ed8' },
  website: { label: 'Website', bg: '#f1f5f9', color: '#475569' },
}

export default function ViewEnquiry() {
  const params = useParams()
  const router = useRouter()
  const [enquiry, setEnquiry] = useState<Enquiry | null>(null)

  useEffect(() => {
    fetch(`/api/enquiries/${params.id}`).then(r => r.json()).then(d => {
      setEnquiry(d)
      if (!d.read) fetch(`/api/enquiries/${params.id}`, { method: 'PATCH' })
    })
  }, [params.id])

  if (!enquiry) return <p style={{ color: 'var(--muted-foreground)' }}>Loading...</p>

  const srcCfg = sourceConfig[enquiry.source] || { label: enquiry.source || 'Unknown', bg: '#f1f5f9', color: '#475569' }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Enquiry Details</h1>
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6 max-w-2xl" style={{ borderColor: 'var(--border)' }}>
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <label className="text-xs font-medium uppercase tracking-wider mb-1 block" style={{ color: 'var(--muted-foreground)' }}>Name</label>
            <p className="font-medium" style={{ color: 'var(--foreground)' }}>{enquiry.name}</p>
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wider mb-1 block" style={{ color: 'var(--muted-foreground)' }}>Date</label>
            <p className="font-medium" style={{ color: 'var(--foreground)' }}>{new Date(enquiry.createdAt).toLocaleString()}</p>
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wider mb-1 block" style={{ color: 'var(--muted-foreground)' }}>Source</label>
            <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 600, backgroundColor: srcCfg.bg, color: srcCfg.color }}>
              {srcCfg.label}
            </span>
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wider mb-1 block" style={{ color: 'var(--muted-foreground)' }}>Email</label>
            <p className="font-medium"><a href={`mailto:${enquiry.email}`} className="transition-colors hover:underline" style={{ color: 'var(--primary)' }}>{enquiry.email}</a></p>
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wider mb-1 block" style={{ color: 'var(--muted-foreground)' }}>Phone</label>
            <p className="font-medium"><a href={`tel:${enquiry.phone}`} className="transition-colors hover:underline" style={{ color: 'var(--primary)' }}>{enquiry.phone}</a></p>
          </div>
          {enquiry.city && (
            <div>
              <label className="text-xs font-medium uppercase tracking-wider mb-1 block" style={{ color: 'var(--muted-foreground)' }}>City</label>
              <p className="font-medium" style={{ color: 'var(--foreground)' }}>{enquiry.city}</p>
            </div>
          )}
          {enquiry.organization && (
            <div>
              <label className="text-xs font-medium uppercase tracking-wider mb-1 block" style={{ color: 'var(--muted-foreground)' }}>Organization</label>
              <p className="font-medium" style={{ color: 'var(--foreground)' }}>{enquiry.organization}</p>
            </div>
          )}
          {enquiry.requestType && (
            <div>
              <label className="text-xs font-medium uppercase tracking-wider mb-1 block" style={{ color: 'var(--muted-foreground)' }}>Inquiry Type</label>
              <p className="font-medium" style={{ color: 'var(--foreground)' }}>{enquiry.requestType}</p>
            </div>
          )}
        </div>

        <div className="flex gap-3 mb-6">
          <a href={`https://wa.me/${enquiry.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-150"
            style={{ backgroundColor: '#25D366', color: '#fff' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            WhatsApp
          </a>
          <a href={`tel:${enquiry.phone}`}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-150"
            style={{ backgroundColor: '#16a34a', color: '#fff' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>
            Call
          </a>
        </div>

        {enquiry.message && (
          <div className="mb-6">
            <label className="text-xs font-medium uppercase tracking-wider mb-2 block" style={{ color: 'var(--muted-foreground)' }}>Message</label>
            <div className="p-4 rounded-lg whitespace-pre-wrap text-sm" style={{ backgroundColor: 'var(--secondary)', color: 'var(--foreground)' }}>
              {enquiry.message}
            </div>
          </div>
        )}

        <button onClick={() => router.back()}
          className="px-5 py-2.5 text-sm font-medium rounded-lg border transition-all duration-150"
          style={{ borderColor: 'var(--border)', color: 'var(--secondary-foreground)' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--secondary)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent' }}
        >
          Back
        </button>
      </div>
    </div>
  )
}
