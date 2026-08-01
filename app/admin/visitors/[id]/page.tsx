'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePermissions } from '../../usePermissions';

interface PageView {
  createdAt: string;
  url: string;
  path: string;
  title: string;
  scrollDepth: number;
}

interface ClickEvent {
  createdAt: string;
  element: string;
  text: string;
  href: string;
  x: number;
  y: number;
}

interface Session {
  id: string;
  visitorId: string;
  ip: string;
  city: string;
  country: string;
  region: string;
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  device: string;
  deviceType: string;
  language: string;
  timezone: string;
  screenWidth: number;
  screenHeight: number;
  isReturning: boolean;
  isBot: boolean;
  fingerprint: string;
  loginEmail?: string;
  companyName?: string;
  createdAt: string;
  totalDuration: number;
  pagesViewed: number;
  maxScrollDepth: number;
  leadScore: number;
  intentLabel: string;
  interests: string;
  pageViews: PageView[];
  clickEvents: ClickEvent[];
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  referrer?: string;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m < 60) return `${m}m ${s}s`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return `${h}h ${rm}m ${s}s`;
}

function getLeadScoreColor(score: number): string {
  if (score >= 80) return 'bg-green-100 text-green-800 border-green-200';
  if (score >= 60) return 'bg-blue-100 text-blue-800 border-blue-200';
  if (score >= 40) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
  if (score >= 20) return 'bg-orange-100 text-orange-800 border-orange-200';
  return 'bg-red-100 text-red-800 border-red-200';
}

function getIntentColor(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes('hot') || lower.includes('high')) return 'bg-red-100 text-red-700';
  if (lower.includes('warm') || lower.includes('medium')) return 'bg-amber-100 text-amber-700';
  if (lower.includes('cold') || lower.includes('low')) return 'bg-slate-100 text-slate-600';
  return 'bg-indigo-100 text-indigo-700';
}

function getInterestColor(interest: string): string {
  const colors = [
    'bg-sky-100 text-sky-700',
    'bg-violet-100 text-violet-700',
    'bg-emerald-100 text-emerald-700',
    'bg-rose-100 text-rose-700',
    'bg-amber-100 text-amber-700',
    'bg-cyan-100 text-cyan-700',
    'bg-fuchsia-100 text-fuchsia-700',
    'bg-lime-100 text-lime-700',
  ];
  let hash = 0;
  for (let i = 0; i < interest.length; i++) {
    hash = interest.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export default function VisitorSessionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { can } = usePermissions();
  const id = params.id as string;

  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function fetchSession() {
      try {
        const res = await fetch(`/api/vi/sessions/${id}`);
        if (!res.ok) throw new Error('Failed to fetch session');
        const data = await res.json();
        setSession(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load session');
      } finally {
        setLoading(false);
      }
    }
    fetchSession();
  }, [id]);

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/vi/sessions/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete session');
      router.push('/admin/visitors');
    } catch (err: any) {
      alert(err.message || 'Failed to delete session');
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-gray-200 rounded" />
          <div className="h-32 bg-gray-200 rounded-lg" />
          <div className="h-64 bg-gray-200 rounded-lg" />
        </div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="p-8">
        <Link
          href="/admin/visitors"
          className="text-sm text-gray-500 hover:text-gray-700 inline-flex items-center gap-1 mb-4"
        >
          ← Back to Visitors
        </Link>
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <p className="text-gray-500">{error || 'Session not found'}</p>
        </div>
      </div>
    );
  }

  const shortId = session.visitorId?.slice(0, 12) || session.id.slice(0, 12);
  const utmEntries: [string, string][] = [
    session.utmSource ? ['utm_source', session.utmSource] : null,
    session.utmMedium ? ['utm_medium', session.utmMedium] : null,
    session.utmCampaign ? ['utm_campaign', session.utmCampaign] : null,
    session.utmTerm ? ['utm_term', session.utmTerm] : null,
    session.utmContent ? ['utm_content', session.utmContent] : null,
  ].filter(Boolean) as [string, string][];
  const interestsArr: string[] = (() => { try { return typeof session.interests === 'string' ? JSON.parse(session.interests) : (session.interests || []); } catch { return []; } })();

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-4">
        <Link
          href="/admin/visitors"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </Link>

        <h1 className="text-2xl font-bold text-gray-900">Session {shortId}…</h1>

        <span
          className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border ${getLeadScoreColor(
            session.leadScore
          )}`}
        >
          Score: {session.leadScore}
        </span>

        {session.intentLabel && (
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getIntentColor(
              session.intentLabel
            )}`}
          >
            {session.intentLabel}
          </span>
        )}

        <div className="ml-auto">
          {can('visitors:delete') && (showDeleteConfirm ? (
            <span className="inline-flex items-center gap-2">
              <span className="text-sm text-gray-500">Delete this session?</span>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Yes, delete'}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 py-1.5 bg-gray-100 text-gray-700 text-sm rounded-md hover:bg-gray-200"
              >
                Cancel
              </button>
            </span>
          ) : (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-600 border border-red-200 rounded-md hover:bg-red-50 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
              Delete
            </button>
          ))}
        </div>
      </div>

      {/* Visitor Info Card */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Visitor Information</h2>
        </div>
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <InfoField label="IP Address" value={session.ip || '—'} />
          <InfoField
            label="Location"
            value={[session.city, session.region, session.country]
              .filter(Boolean)
              .join(', ') || '—'}
          />
          <InfoField
            label="Browser"
            value={
              session.browser
                ? `${session.browser}${session.browserVersion ? ` ${session.browserVersion}` : ''}`
                : '—'
            }
          />
          <InfoField
            label="OS"
            value={
              session.os
                ? `${session.os}${session.osVersion ? ` ${session.osVersion}` : ''}`
                : '—'
            }
          />
          <InfoField
            label="Device"
            value={
              session.device
                ? `${session.device}${session.deviceType ? ` (${session.deviceType})` : ''}`
                : '—'
            }
          />
          <InfoField label="Language" value={session.language || '—'} />
          <InfoField label="Timezone" value={session.timezone || '—'} />
          <InfoField label="Screen Resolution" value={session.screenWidth && session.screenHeight ? `${session.screenWidth}x${session.screenHeight}` : '—'} />
          <InfoField
            label="Returning Visitor"
            value={session.isReturning ? 'Yes' : 'No'}
            highlight={session.isReturning}
          />
          <InfoField
            label="Bot"
            value={session.isBot ? 'Yes' : 'No'}
            highlight={session.isBot}
          />
          <InfoField label="Fingerprint" value={session.fingerprint || '—'} mono />
          <InfoField label="Login Email" value={session.loginEmail || '—'} />
          <InfoField label="Company Name" value={session.companyName || '—'} />
          <InfoField label="First Seen" value={session.createdAt ? formatDate(session.createdAt) : '—'} />
          <InfoField label="Total Duration" value={session.totalDuration ? formatDuration(session.totalDuration) : '—'} />
          <InfoField label="Pages Viewed" value={session.pagesViewed?.toString() || '—'} />
          <InfoField
            label="Max Scroll Depth"
            value={session.maxScrollDepth != null ? `${session.maxScrollDepth}%` : '—'}
          />
        </div>
      </div>

      {/* Interest Tags */}
      {interestsArr.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">Interests</h2>
          </div>
          <div className="p-6 flex flex-wrap gap-2">
            {interestsArr.map((interest, i) => (
              <span
                key={i}
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getInterestColor(
                  interest
                )}`}
              >
                {interest}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Page Views Timeline */}
      {session.pageViews && session.pageViews.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">
              Page Views
              <span className="ml-2 text-sm font-normal text-gray-400">
                ({session.pageViews.length})
              </span>
            </h2>
          </div>
          <div className="divide-y divide-gray-100">
            {session.pageViews.map((pv, i) => (
              <div key={i} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs text-gray-400 whitespace-nowrap">
                        {formatDate(pv.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {pv.path || pv.url}
                    </p>
                    {pv.title && (
                      <p className="text-xs text-gray-500 truncate mt-0.5">{pv.title}</p>
                    )}
                  </div>
                </div>
                {pv.scrollDepth != null && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-400 rounded-full transition-all"
                        style={{ width: `${Math.min(pv.scrollDepth, 100)}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-gray-400 w-8 text-right">
                      {pv.scrollDepth}%
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Click Events */}
      {session.clickEvents && session.clickEvents.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">
              Click Events
              <span className="ml-2 text-sm font-normal text-gray-400">
                ({session.clickEvents.length})
              </span>
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <th className="px-6 py-3">Time</th>
                  <th className="px-6 py-3">Text</th>
                  <th className="px-6 py-3">Element</th>
                  <th className="px-6 py-3">Link</th>
                  <th className="px-6 py-3 text-right">X, Y</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {session.clickEvents.map((click, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-xs text-gray-400 whitespace-nowrap">
                      {formatDate(click.createdAt)}
                    </td>
                    <td className="px-6 py-3 text-gray-900 max-w-[200px] truncate">
                      {click.text || '—'}
                    </td>
                    <td className="px-6 py-3 text-gray-500 font-mono text-xs max-w-[250px] truncate">
                      {click.element || '—'}
                    </td>
                    <td className="px-6 py-3 max-w-[200px] truncate">
                      {click.href ? (
                        <span className="text-indigo-600 text-xs">{click.href}</span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-xs text-gray-400 text-right whitespace-nowrap">
                      {click.x != null && click.y != null ? `${click.x}, ${click.y}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* UTM Parameters */}
      {utmEntries.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">UTM Parameters</h2>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {utmEntries.map(([key, value]) => (
              <div key={key}>
                <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                  {key}
                </dt>
                <dd className="text-sm text-gray-900 break-all">{value}</dd>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Referrer */}
      {session.referrer && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">Referrer</h2>
          </div>
          <div className="p-6">
            <span className="text-sm text-indigo-600 break-all">{session.referrer}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoField({
  label,
  value,
  mono,
  highlight,
}: {
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
        {label}
      </dt>
      <dd
        className={`text-sm ${mono ? 'font-mono text-xs' : ''} ${
          highlight ? 'text-emerald-600 font-medium' : 'text-gray-900'
        } break-all`}
      >
        {value}
      </dd>
    </div>
  );
}
