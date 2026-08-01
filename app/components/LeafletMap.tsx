'use client'

import { useEffect, useRef, useState } from 'react'

interface Marker {
  id: string
  lat: number
  lng: number
  city: string
  country: string
  region: string
  ip: string
  browser: string
  device: string
  pages: number
  duration: number
  score: number
  intent: string
  returning: boolean
  interests: string
  time: string
}

interface Props {
  markers: Marker[]
  loading: boolean
}

function getScoreColor(score: number): string {
  if (score > 70) return '#10b981'
  if (score >= 40) return '#f59e0b'
  return '#ef4444'
}

function getIntentColor(intent: string): string {
  switch (intent) {
    case 'high': return '#10b981'
    case 'medium': return '#f59e0b'
    case 'bot': return '#ef4444'
    default: return '#94a3b8'
  }
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function formatTime(dateStr: string): string {
  const d = new Date(dateStr)
  const now = Date.now()
  const diff = Math.floor((now - d.getTime()) / 1000)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export default function LeafletMap({ markers, loading }: Props) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<any>(null)
  const markersLayerRef = useRef<any>(null)
  const [mapReady, setMapReady] = useState(false)

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return

    let cancelled = false

    async function initMap() {
      const L = (await import('leaflet')).default

      if (cancelled || !mapRef.current) return

      // Fix default marker icon paths for bundled builds
      delete (L.Icon.Default.prototype as any)._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      })

      const map = L.map(mapRef.current, {
        center: [20.5937, 78.9629],
        zoom: 5,
        zoomControl: true,
        scrollWheelZoom: true,
      })

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map)

      markersLayerRef.current = L.layerGroup().addTo(map)
      mapInstanceRef.current = map
      setMapReady(true)
    }

    initMap()

    return () => {
      cancelled = true
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !markersLayerRef.current) return

    let cancelled = false

    async function updateMarkers() {
      const L = (await import('leaflet')).default
      if (cancelled) return

      markersLayerRef.current.clearLayers()

      if (markers.length === 0) return

      const bounds: any[] = []

      markers.forEach(m => {
        const color = getIntentColor(m.intent)

        // Red pulsing marker
        const icon = L.divIcon({
          className: '',
          html: `<div style="position:relative;width:32px;height:32px;">
            <div class="vi-pulse" style="position:absolute;inset:0;border-radius:50%;background:rgba(239,68,68,0.3);animation:vi-pulse 2s infinite;"></div>
            <div style="position:absolute;top:4px;left:4px;width:24px;height:24px;border-radius:50%;background:#ef4444;border:3px solid white;box-shadow:0 2px 10px rgba(239,68,68,0.6);display:flex;align-items:center;justify-content:center;z-index:1;">
              <span style="color:white;font-size:9px;font-weight:700;">${m.score}</span>
            </div>
          </div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          popupAnchor: [0, -18],
        })

        // 50m radius circle
        const circle = L.circle([m.lat, m.lng], {
          radius: 50,
          color: '#ef4444',
          fillColor: '#ef4444',
          fillOpacity: 0.08,
          weight: 1,
          opacity: 0.4,
        })

        const interests = (() => {
          try { return typeof m.interests === 'string' ? JSON.parse(m.interests) : (m.interests || []) } catch { return [] }
        })()

        const popup = `
          <div style="min-width:220px;font-family:Inter,system-ui,sans-serif;padding:2px;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
              <div style="width:36px;height:36px;border-radius:50%;background:${color};display:flex;align-items:center;justify-content:center;">
                <span style="color:white;font-size:13px;font-weight:700;">${m.score}</span>
              </div>
              <div>
                <div style="font-weight:600;font-size:13px;color:#0f172a;">${m.city}${m.region ? ', ' + m.region : ''}</div>
                <div style="font-size:11px;color:#64748b;">${m.country}</div>
              </div>
              ${m.returning ? '<span style="font-size:9px;background:#ecfeff;color:#0891b2;padding:1px 6px;border-radius:4px;font-weight:600;margin-left:auto;">RETURNING</span>' : ''}
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;font-size:11px;color:#475569;margin-bottom:6px;">
              <div><span style="color:#94a3b8;">IP:</span> ${m.ip || '—'}</div>
              <div><span style="color:#94a3b8;">Browser:</span> ${m.browser}</div>
              <div><span style="color:#94a3b8;">Device:</span> ${m.device}</div>
              <div><span style="color:#94a3b8;">Pages:</span> ${m.pages}</div>
              <div><span style="color:#94a3b8;">Duration:</span> ${formatDuration(m.duration)}</div>
              <div><span style="color:#94a3b8;">Seen:</span> ${formatTime(m.time)}</div>
              <div style="grid-column:span 2;"><span style="color:#94a3b8;">Coords:</span> ${m.lat.toFixed(4)}, ${m.lng.toFixed(4)}</div>
            </div>
            ${interests.length > 0 ? `<div style="display:flex;flex-wrap:wrap;gap:3px;margin-bottom:6px;">${interests.slice(0, 5).map((i: string) => `<span style="font-size:9px;background:#eef2ff;color:#6366f1;padding:1px 6px;border-radius:4px;">${i}</span>`).join('')}</div>` : ''}
            <div style="display:flex;gap:6px;">
              <a href="/admin/visitors/${m.id}" style="flex:1;text-align:center;font-size:11px;font-weight:600;color:#2563eb;background:#eff6ff;padding:5px 0;border-radius:6px;text-decoration:none;">View Session</a>
              <a href="https://www.google.com/maps?q=${m.lat},${m.lng}" target="_blank" style="flex:1;text-align:center;font-size:11px;font-weight:600;color:#16a34a;background:#f0fdf4;padding:5px 0;border-radius:6px;text-decoration:none;">Google Maps</a>
            </div>
          </div>
        `

        const marker = L.marker([m.lat, m.lng], { icon }).bindPopup(popup, { maxWidth: 300 })
        markersLayerRef.current.addLayer(circle)
        markersLayerRef.current.addLayer(marker)
        bounds.push([m.lat, m.lng])
      })

      if (bounds.length > 0) {
        mapInstanceRef.current.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 })
      }
    }

    updateMarkers()

    return () => { cancelled = true }
  }, [markers, mapReady])

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 bg-gray-50/80">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-blue-50">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Live Visitor Map</h3>
            <p className="text-xs text-gray-500">
              {loading ? 'Loading...' : `${markers.length} visitor${markers.length !== 1 ? 's' : ''} with location data`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-gray-500">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500 inline-block border border-white shadow" /> Visitor (50m radius)</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-cyan-500 inline-block border border-white" /> Returning</span>
        </div>
      </div>
      <div ref={mapRef} style={{ height: '420px', width: '100%', background: '#e2e8f0' }} />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/60 z-[1000]" style={{ pointerEvents: 'none' }}>
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-lg">
            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-gray-600">Loading map...</span>
          </div>
        </div>
      )}
    </div>
  )
}
