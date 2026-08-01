'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import dynamic from 'next/dynamic';

const LeafletMap = dynamic(() => import('@/app/components/LeafletMap'), { ssr: false })

interface Session {
  id: string;
  ip: string;
  city: string;
  country: string;
  browser: string;
  browserVersion: string;
  device: string;
  deviceType: string;
  pagesViewed: number;
  totalDuration: number;
  leadScore: number;
  interests: string;
  createdAt: string;
  isBot: boolean;
  isReturning: boolean;
  intentLabel: string;
  loginEmail?: string;
  companyName?: string;
  _count?: { pageViews: number; clickEvents: number };
}

interface Stats {
  totalSessions: number;
  uniqueVisitors: number;
  highIntentVisitors: number;
  avgLeadScore: number;
  returningVisitors: number;
  bounceRate: number;
}

interface SessionsResponse {
  sessions: Session[];
  total: number;
  page: number;
  pages: number;
  stats?: {
    totalSessions: number;
    totalRealVisitors: number;
    avgLeadScore: number;
    highIntentCount: number;
    returningCount: number;
  };
}

export default function VisitorsPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [totalSessions, setTotalSessions] = useState(0);
  const [stats, setStats] = useState<Stats>({
    totalSessions: 0,
    uniqueVisitors: 0,
    highIntentVisitors: 0,
    avgLeadScore: 0,
    returningVisitors: 0,
    bounceRate: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [intent, setIntent] = useState('all');
  const [device, setDevice] = useState('all');
  const [botFilter, setBotFilter] = useState(false);
  const [returningFilter, setReturningFilter] = useState('all');
  const [dateRange, setDateRange] = useState(30);
  const [leadScoreRange, setLeadScoreRange] = useState([0, 100]);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [mapMarkers, setMapMarkers] = useState<any[]>([]);
  const [mapLoading, setMapLoading] = useState(true);
  const [showMap, setShowMap] = useState(true);
  const [geolocating, setGeolocating] = useState(false);
  const [geolocateResult, setGeolocateResult] = useState('');

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(pageSize));
    if (search) params.set('search', search);
    if (intent !== 'all') params.set('intent', intent);
    if (device !== 'all') params.set('deviceType', device);
    if (botFilter) params.set('isBot', 'false');
    if (returningFilter !== 'all') params.set('isReturning', returningFilter === 'returning' ? 'true' : 'false');
    params.set('days', String(dateRange));
    params.set('leadScoreMin', String(leadScoreRange[0]));
    params.set('leadScoreMax', String(leadScoreRange[1]));
    return params.toString();
  }, [search, intent, device, botFilter, returningFilter, dateRange, leadScoreRange, page]);

  useEffect(() => {
    setPage(1);
  }, [search, intent, device, botFilter, returningFilter, dateRange, leadScoreRange]);

  useEffect(() => {
    let cancelled = false;
    async function fetchSessions() {
      setLoading(true);
      try {
        const qs = buildQueryString();
        const res = await fetch(`/api/vi/sessions?${qs}`);
        if (!res.ok) throw new Error('Failed to fetch sessions');
        const data: SessionsResponse = await res.json();
        if (!cancelled) {
          setSessions(data.sessions);
          setTotalSessions(data.total);
        }
      } catch {
        if (!cancelled) {
          setSessions([]);
          setTotalSessions(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchSessions();
    return () => { cancelled = true; };
  }, [buildQueryString]);

  useEffect(() => {
    let cancelled = false;
    async function fetchStats() {
      setStatsLoading(true);
      try {
        const res = await fetch(`/api/vi/analytics?days=${dateRange}`);
        if (!res.ok) throw new Error('Failed to fetch stats');
        const data = await res.json();
        const ov = data.overview || {};
        if (!cancelled) setStats({
          totalSessions: ov.totalSessions || 0,
          uniqueVisitors: ov.uniqueVisitors || 0,
          highIntentVisitors: (data.byIntent || []).find((i: { intentLabel: string }) => i.intentLabel === 'high')?.count || 0,
          avgLeadScore: ov.avgLeadScore || 0,
          returningVisitors: ov.uniqueVisitors || 0,
          bounceRate: ov.bounceRate || 0,
        });
      } catch {
        if (!cancelled) {
          setStats({
            totalSessions: 0,
            uniqueVisitors: 0,
            highIntentVisitors: 0,
            avgLeadScore: 0,
            returningVisitors: 0,
            bounceRate: 0,
          });
        }
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    }
    fetchStats();
    return () => { cancelled = true; };
  }, [dateRange]);

  useEffect(() => {
    let cancelled = false;
    async function fetchMapData() {
      setMapLoading(true);
      try {
        const res = await fetch(`/api/vi/map?days=${dateRange}`);
        if (!res.ok) throw new Error('Failed');
        const data = await res.json();
        if (!cancelled) setMapMarkers(data.markers || []);
      } catch {
        if (!cancelled) setMapMarkers([]);
      } finally {
        if (!cancelled) setMapLoading(false);
      }
    }
    fetchMapData();
    return () => { cancelled = true; };
  }, [dateRange]);

  async function runGeolocate() {
    setGeolocating(true);
    setGeolocateResult('');
    try {
      const res = await fetch('/api/vi/geolocate', { method: 'POST' });
      const data = await res.json();
      setGeolocateResult(`Done! ${data.updated} updated, ${data.failed} failed out of ${data.processed}`);
      // Refresh map data
      const mapRes = await fetch(`/api/vi/map?days=${dateRange}`);
      const mapData = await mapRes.json();
      setMapMarkers(mapData.markers || []);
    } catch {
      setGeolocateResult('Geolocation failed. Try again.');
    }
    setGeolocating(false);
  }

  function formatDuration(seconds: number): string {
    if (seconds < 60) return `${seconds}s`;
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  }

  function formatRelativeTime(dateStr: string): string {
    const now = Date.now();
    const then = new Date(dateStr).getTime();
    const diffSec = Math.max(0, Math.floor((now - then) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    return `${diffDay}d ago`;
  }

  function getScoreBadge(score: number) {
    if (score > 70) return 'bg-emerald-100 text-emerald-700';
    if (score >= 40) return 'bg-amber-100 text-amber-700';
    return 'bg-red-100 text-red-700';
  }

  function getIntentDot(intent: string) {
    switch (intent) {
      case 'high': return 'bg-emerald-500';
      case 'medium': return 'bg-amber-400';
      case 'bot': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  }

  function getDeviceIcon(device: string): string {
    switch (device.toLowerCase()) {
      case 'desktop': return 'M4 6h16M4 14h16M4 22h16';
      case 'mobile': return 'M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2zm5 18h0';
      case 'tablet': return 'M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2z';
      default: return 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z';
    }
  }

  const totalPages = Math.ceil(totalSessions / pageSize);

  const statsCards = [
    { label: 'Total Sessions', value: stats.totalSessions.toLocaleString(), color: 'border-blue-500', bg: 'bg-blue-50' },
    { label: 'Unique Visitors', value: stats.uniqueVisitors.toLocaleString(), color: 'border-violet-500', bg: 'bg-violet-50' },
    { label: 'High Intent', value: stats.highIntentVisitors.toLocaleString(), color: 'border-emerald-500', bg: 'bg-emerald-50' },
    { label: 'Avg Lead Score', value: stats.avgLeadScore.toFixed(1), color: 'border-amber-500', bg: 'bg-amber-50' },
    { label: 'Returning', value: stats.returningVisitors.toLocaleString(), color: 'border-cyan-500', bg: 'bg-cyan-50' },
    { label: 'Bounce Rate', value: `${stats.bounceRate.toFixed(1)}%`, color: 'border-rose-500', bg: 'bg-rose-50' },
  ];

  return (
    <div className="min-h-screen bg-gray-50/50 font-['Inter',system-ui,sans-serif]">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Visitor Intelligence</h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor real-time visitor sessions, intent signals, and engagement patterns.
          </p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          {statsCards.map((card) => (
            <div
              key={card.label}
              className={`bg-white rounded-xl border-l-4 ${card.color} shadow-sm p-4 transition hover:shadow-md`}
            >
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{card.label}</p>
              {statsLoading ? (
                <div className="mt-2 h-7 w-16 bg-gray-100 rounded animate-pulse" />
              ) : (
                <p className="mt-2 text-2xl font-bold text-gray-900">{card.value}</p>
              )}
            </div>
          ))}
        </div>

        {/* Live Map Toggle + Map */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-3 flex-wrap">
            <button onClick={() => setShowMap(!showMap)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" />
              </svg>
              {showMap ? 'Hide Map' : 'Show Map'}
              {mapMarkers.length > 0 && (
                <span className="ml-1 px-2 py-0.5 text-xs font-semibold bg-blue-100 text-blue-700 rounded-full">{mapMarkers.length}</span>
              )}
            </button>
            <button onClick={runGeolocate} disabled={geolocating}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition disabled:opacity-50">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
              </svg>
              {geolocating ? 'Geolocating...' : 'Geolocate All Visitors'}
            </button>
            {geolocateResult && (
              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg">{geolocateResult}</span>
            )}
          </div>
          {showMap && (
            <div className="relative">
              <LeafletMap markers={mapMarkers} loading={mapLoading} />
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6">
          <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center">

            {/* Search */}
            <div className="relative flex-1 min-w-0 w-full lg:w-auto">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search IP, city, country, email, company..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-gray-50"
              />
            </div>

            {/* Intent */}
            <select
              value={intent}
              onChange={(e) => setIntent(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            >
              <option value="all">All Intent</option>
              <option value="high">High Intent</option>
              <option value="medium">Medium Intent</option>
              <option value="low">Low Intent</option>
            </select>

            {/* Device */}
            <select
              value={device}
              onChange={(e) => setDevice(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            >
              <option value="all">All Devices</option>
              <option value="desktop">Desktop</option>
              <option value="mobile">Mobile</option>
              <option value="tablet">Tablet</option>
            </select>

            {/* Bot Filter */}
            <button
              onClick={() => setBotFilter(!botFilter)}
              className={`px-3 py-2 text-sm font-medium rounded-lg border transition ${
                botFilter
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {botFilter ? 'Hide Bots' : 'Show All'}
            </button>

            {/* Returning */}
            <select
              value={returningFilter}
              onChange={(e) => setReturningFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            >
              <option value="all">All Visitors</option>
              <option value="returning">Returning</option>
              <option value="new">New</option>
            </select>

            {/* Date Range */}
            <select
              value={dateRange}
              onChange={(e) => setDateRange(Number(e.target.value))}
              className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </div>

          {/* Lead Score Range */}
          <div className="mt-3 flex items-center gap-3">
            <span className="text-xs font-medium text-gray-500 whitespace-nowrap">Lead Score</span>
            <span className="text-xs font-semibold text-gray-700 w-8">{leadScoreRange[0]}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={leadScoreRange[0]}
              onChange={(e) => {
                const val = Number(e.target.value);
                setLeadScoreRange([Math.min(val, leadScoreRange[1] - 1), leadScoreRange[1]]);
              }}
              className="flex-1 h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-blue-500"
            />
            <span className="text-xs text-gray-400">to</span>
            <span className="text-xs font-semibold text-gray-700 w-8">{leadScoreRange[1]}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={leadScoreRange[1]}
              onChange={(e) => {
                const val = Number(e.target.value);
                setLeadScoreRange([leadScoreRange[0], Math.max(val, leadScoreRange[0] + 1)]);
              }}
              className="flex-1 h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-blue-500"
            />
          </div>
        </div>

        {/* Sessions Table — Desktop */}
        <div className="hidden lg:block bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/80">
                  <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider w-8"></th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">IP / Location</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Browser</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Pages</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Duration</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Lead Score</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Interests</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Last Seen</th>
                  <th className="text-right px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={`skeleton-${i}`}>
                      <td className="px-4 py-3"><div className="h-3 w-3 bg-gray-100 rounded-full animate-pulse" /></td>
                      <td className="px-4 py-3"><div className="h-4 w-36 bg-gray-100 rounded animate-pulse" /></td>
                      <td className="px-4 py-3"><div className="h-4 w-24 bg-gray-100 rounded animate-pulse" /></td>
                      <td className="px-4 py-3"><div className="h-4 w-8 bg-gray-100 rounded animate-pulse mx-auto" /></td>
                      <td className="px-4 py-3"><div className="h-4 w-12 bg-gray-100 rounded animate-pulse mx-auto" /></td>
                      <td className="px-4 py-3"><div className="h-5 w-10 bg-gray-100 rounded-full animate-pulse mx-auto" /></td>
                      <td className="px-4 py-3"><div className="h-4 w-28 bg-gray-100 rounded animate-pulse" /></td>
                      <td className="px-4 py-3"><div className="h-4 w-14 bg-gray-100 rounded animate-pulse" /></td>
                      <td className="px-4 py-3"><div className="h-7 w-16 bg-gray-100 rounded animate-pulse ml-auto" /></td>
                    </tr>
                  ))
                ) : sessions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-16 text-center text-gray-400">
                      <div className="flex flex-col items-center">
                        <svg className="h-12 w-12 mb-3 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <p className="font-medium">No sessions found</p>
                        <p className="text-xs mt-1">Try adjusting your filters</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-4 py-3">
                        <span className={`block h-2.5 w-2.5 rounded-full ${getIntentDot(s.isBot ? 'bot' : s.intentLabel)}`} title={`${s.isBot ? 'bot' : s.intentLabel} intent`} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <span className="font-medium text-gray-900">{s.ip || '—'}</span>
                          <span className="text-xs text-gray-500">
                            {s.city || '—'}, {s.country || '—'}
                            {s.isReturning && (
                              <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium bg-cyan-50 text-cyan-600 rounded">R</span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <svg className="h-4 w-4 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d={getDeviceIcon(s.device || s.deviceType)} />
                          </svg>
                          <div className="flex flex-col">
                            <span className="text-gray-900">{s.browser}{s.browserVersion ? ` ${s.browserVersion}` : ''}</span>
                            <span className="text-xs text-gray-500 capitalize">{s.device || s.deviceType}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-gray-700 font-medium">{s.pagesViewed}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-gray-600">{formatDuration(s.totalDuration)}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center justify-center min-w-[3rem] px-2 py-1 text-xs font-bold rounded-full ${getScoreBadge(s.leadScore)}`}>
                          {s.leadScore}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {((): string[] => {
                            try { return typeof s.interests === 'string' ? JSON.parse(s.interests) : (s.interests || []); } catch { return []; }
                          })().map((tag: string) => (
                            <span key={tag} className="inline-flex items-center px-2 py-0.5 text-[11px] font-medium bg-indigo-50 text-indigo-600 rounded-md whitespace-nowrap">
                              {tag}
                            </span>
                          ))}
                          {(((): string[] => {
                            try { return typeof s.interests === 'string' ? JSON.parse(s.interests) : (s.interests || []); } catch { return []; }
                          })()).length === 0 && (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-gray-500 whitespace-nowrap">{formatRelativeTime(s.createdAt)}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <a
                          href={`/admin/visitors/${s.id}`}
                          className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition"
                        >
                          View
                        </a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination — Desktop */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50/50">
              <p className="text-xs text-gray-500">
                Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, totalSessions)} of {totalSessions.toLocaleString()} sessions
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Previous
                </button>
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 7) {
                    pageNum = i + 1;
                  } else if (page <= 4) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 3) {
                    pageNum = totalPages - 6 + i;
                  } else {
                    pageNum = page - 3 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPage(pageNum)}
                      className={`w-8 h-8 text-xs font-medium rounded-lg transition ${
                        page === pageNum
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sessions Cards — Mobile */}
        <div className="lg:hidden space-y-3">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={`skeleton-m-${i}`} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-3 w-3 bg-gray-100 rounded-full animate-pulse" />
                  <div className="h-4 w-32 bg-gray-100 rounded animate-pulse" />
                  <div className="ml-auto h-5 w-10 bg-gray-100 rounded-full animate-pulse" />
                </div>
                <div className="space-y-2">
                  <div className="h-3 w-48 bg-gray-100 rounded animate-pulse" />
                  <div className="h-3 w-24 bg-gray-100 rounded animate-pulse" />
                </div>
              </div>
            ))
          ) : sessions.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center text-gray-400">
              <p className="font-medium">No sessions found</p>
              <p className="text-xs mt-1">Try adjusting your filters</p>
            </div>
          ) : (
            sessions.map((s) => {
              const interestsArr: string[] = (() => { try { return typeof s.interests === 'string' ? JSON.parse(s.interests) : (s.interests || []); } catch { return []; } })();
              return (
              <div key={s.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:shadow-md transition">
                <div className="flex items-center gap-3 mb-2">
                  <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${getIntentDot(s.isBot ? 'bot' : s.intentLabel)}`} />
                  <span className="font-medium text-gray-900 text-sm truncate">{s.ip || '—'}</span>
                  {s.isReturning && (
                    <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium bg-cyan-50 text-cyan-600 rounded shrink-0">Returning</span>
                  )}
                  <span className={`ml-auto inline-flex items-center justify-center min-w-[2.5rem] px-2 py-0.5 text-xs font-bold rounded-full ${getScoreBadge(s.leadScore)}`}>
                    {s.leadScore}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mb-2">
                  {s.city || '—'}, {s.country || '—'}
                  <span className="mx-1.5 text-gray-300">|</span>
                  {s.browser}{s.browserVersion ? ` ${s.browserVersion}` : ''}
                  <span className="mx-1.5 text-gray-300">|</span>
                  {s.device || s.deviceType}
                </p>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center gap-3">
                    <span>{s.pagesViewed} pages</span>
                    <span>{formatDuration(s.totalDuration)}</span>
                    <span>{formatRelativeTime(s.createdAt)}</span>
                  </div>
                  <a
                    href={`/admin/visitors/${s.id}`}
                    className="inline-flex items-center px-2.5 py-1 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition"
                  >
                    View
                  </a>
                </div>
                {interestsArr.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {interestsArr.map((tag: string) => (
                      <span key={tag} className="inline-flex items-center px-2 py-0.5 text-[10px] font-medium bg-indigo-50 text-indigo-600 rounded-md">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )})
          )}

          {/* Pagination — Mobile */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-1 py-3">
              <p className="text-xs text-gray-500">
                {page}/{totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Prev
                </button>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}