'use client'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState, useRef, useCallback } from 'react'
import { usePermissions } from '../../../usePermissions'

export default function TemplateEditor() {
  const params = useParams()
  const router = useRouter()
  const { can, loading: permsLoading } = usePermissions()
  const id = params.id as string

  useEffect(() => {
    if (!permsLoading && !can('settings:write')) {
      router.replace('/admin')
    }
  }, [permsLoading, can, router])

  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [html, setHtml] = useState('')
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [iframeSrc, setIframeSrc] = useState('')
  const [templateName, setTemplateName] = useState('')
  const [showCode, setShowCode] = useState(true)

  const loadIntoIframe = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [templateRes, scriptRes] = await Promise.all([
        fetch(`/api/homepage-templates/${id}`),
        fetch('/live-editor.js'),
      ])
      if (!templateRes.ok) throw new Error('Failed to load template')
      const template = await templateRes.json()
      const scriptText = await scriptRes.text()

      const rawHtml = template.htmlContent || '<html><body><h1>Empty Template</h1><p>Edit this template to add content.</p></body></html>'
      setHtml(rawHtml)
      setTemplateName(template.name)

      let fixed = rawHtml
      const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'
      fixed = fixed.replace(/(src|href)="(\/[^"]*?)"/gi, `$1="${SITE_URL}$2"`)

      const editorScript = `<script>window.__EDITOR_CONFIG = ${JSON.stringify({ slug: `homepage-template-${id}`, type: 'page' })};<\/script><script>${scriptText}<\/script>`
      if (fixed.toLowerCase().includes('</body>')) {
        fixed = fixed.replace(/<\/body>/i, editorScript + '</body>')
      } else {
        fixed += editorScript
      }

      const blob = new Blob([fixed], { type: 'text/html' })
      const url = URL.createObjectURL(blob)
      setIframeSrc(url)
    } catch (err: any) {
      setError(err.message)
      setLoading(false)
    }
  }, [id])

  useEffect(() => { loadIntoIframe() }, [loadIntoIframe])

  const saveHtml = useCallback(async (newHtml: string) => {
    setSaving(true)
    setError('')
    try {
      const r = await fetch(`/api/homepage-templates/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ htmlContent: newHtml }),
      })
      if (!r.ok) throw new Error('Failed to save')
      setHtml(newHtml)
      setDirty(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      loadIntoIframe()
    } catch (err: any) {
      setError(err.message)
    }
    setSaving(false)
  }, [id, loadIntoIframe])

  const handleSave = useCallback(() => {
    saveHtml(html)
  }, [html, saveHtml])

  const handleHtmlChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setHtml(e.target.value)
    setDirty(true)
  }, [])

  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      if (e.data?.type === 'editor:change') {
        setHtml(e.data.html)
        setDirty(true)
      }
      if (e.data?.type === 'editor:save') {
        saveHtml(e.data.html)
      }
      if (e.data?.type === 'editor:ready') {
        setLoading(false)
      }
      if (e.data?.type === 'editor:cancel') {
        router.push('/admin/homepage')
      }
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [saveHtml, router])

  function reloadIframe() {
    setLoading(true)
    loadIntoIframe()
  }

  if (!permsLoading && !can('settings:write')) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f0f14', color: '#e2e8f0', fontFamily: 'system-ui' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>Access Denied</p>
          <p style={{ fontSize: 14, color: '#94a3b8' }}>You do not have permission to use the live editor.</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#0f0f14' }}>
      <style>{`
        .editor-toolbar {
          display: flex; align-items: center; gap: 12px; padding: 0 16px; height: 52px;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          border-bottom: 1px solid rgba(255,255,255,0.08); flex-shrink: 0; z-index: 100;
        }
        .editor-toolbar .back-btn {
          display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px;
          border-radius: 8px; border: 1px solid rgba(255,255,255,0.12);
          background: rgba(255,255,255,0.05); color: #a0aec0; font-size: 13px;
          font-weight: 500; cursor: pointer; transition: all 0.15s;
        }
        .editor-toolbar .back-btn:hover { background: rgba(255,255,255,0.1); color: white; }
        .editor-toolbar .title-section { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; }
        .editor-toolbar .page-title { font-size: 14px; font-weight: 600; color: #e2e8f0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .editor-toolbar .badge { padding: 2px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; background: rgba(245,158,11,0.15); color: #fbbf24; }
        .editor-toolbar .dirty-dot { width: 8px; height: 8px; border-radius: 50%; background: #f59e0b; animation: pulse-dot 1.5s ease-in-out infinite; }
        .editor-toolbar .saved-check { color: #22c55e; font-size: 12px; font-weight: 500; display: flex; align-items: center; gap: 4px; }
        .editor-toolbar .error-msg { color: #ef4444; font-size: 12px; font-weight: 500; }
        .editor-actions { display: flex; align-items: center; gap: 8px; }
        .editor-actions .btn {
          display: inline-flex; align-items: center; gap: 6px; padding: 7px 16px;
          border-radius: 8px; font-size: 13px; font-weight: 500; cursor: pointer;
          transition: all 0.15s; border: none;
        }
        .btn-save { background: linear-gradient(135deg, #00d4ff, #0099cc); color: #000; }
        .btn-save:hover { opacity: 0.9; transform: translateY(-1px); }
        .btn-save:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
        .btn-preview { background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.12); color: #a0aec0; text-decoration: none; }
        .btn-preview:hover { background: rgba(255,255,255,0.12); color: white; }
        .btn-reload { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #64748b; padding: 7px 10px; }
        .btn-reload:hover { background: rgba(255,255,255,0.1); color: #a0aec0; }
        .btn-toggle-code {
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
          color: #94a3b8; padding: 7px 12px;
        }
        .btn-toggle-code:hover { background: rgba(255,255,255,0.1); color: #e2e8f0; }
        .btn-toggle-code.active { background: rgba(0,212,255,0.1); border-color: rgba(0,212,255,0.3); color: #00d4ff; }
        @keyframes pulse-dot { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        @keyframes spin { to { transform: rotate(360deg); } }
        .iframe-container { flex: 1; position: relative; overflow: hidden; }
        .iframe-container iframe { width: 100%; height: 100%; border: none; }
        .loading-overlay { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: #0f0f14; z-index: 50; flex-direction: column; gap: 12px; }
        .loading-spinner { width: 32px; height: 32px; border: 3px solid rgba(255,255,255,0.1); border-top-color: #00d4ff; border-radius: 50%; animation: spin 0.8s linear infinite; }
        .loading-text { font-size: 13px; color: #64748b; }
        .editor-body { flex: 1; display: flex; overflow: hidden; }
        .code-panel {
          width: 50%; display: flex; flex-direction: column; border-right: 1px solid rgba(255,255,255,0.06);
        }
        .code-panel textarea {
          flex: 1; width: 100%; resize: none; border: none; outline: none;
          background: #0a0a12; color: #e2e8f0; font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
          font-size: 13px; line-height: 1.6; padding: 16px; tab-size: 2;
        }
        .code-panel textarea::placeholder { color: #475569; }
        .preview-panel { flex: 1; position: relative; background: white; }
      `}</style>

      <div className="editor-toolbar">
        <button className="back-btn" onClick={() => router.push('/admin/homepage')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
          Back
        </button>

        <div className="title-section">
          <span className="page-title">{templateName || `Template #${id}`}</span>
          <span className="badge">Homepage</span>
          {dirty && <span className="dirty-dot" title="Unsaved changes" />}
          {saved && <span className="saved-check">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            Saved
          </span>}
          {error && <span className="error-msg">{error}</span>}
        </div>

        <div className="editor-actions">
          <button
            className={`btn btn-toggle-code ${showCode ? 'active' : ''}`}
            onClick={() => setShowCode(!showCode)}
            title={showCode ? 'Hide code editor' : 'Show code editor'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
            {showCode ? 'Hide Code' : 'Show Code'}
          </button>
          <button className="btn btn-reload" onClick={reloadIframe} title="Refresh preview">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
          </button>
          <a href={`{process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'}/?_v=${Date.now()}`} target="_blank" className="btn btn-preview">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            Preview
          </a>
          <button className="btn btn-save" disabled={!dirty || saving} onClick={handleSave}>
            {saving ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 0.8s linear infinite' }}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
            )}
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      <div className="editor-body">
        {showCode && (
          <div className="code-panel">
            <textarea
              value={html}
              onChange={handleHtmlChange}
              spellCheck={false}
              placeholder="Paste or edit HTML here..."
            />
          </div>
        )}
        <div className="preview-panel">
          {loading && (
            <div className="loading-overlay">
              <div className="loading-spinner" />
              <span className="loading-text">Loading preview...</span>
            </div>
          )}
          {iframeSrc && (
            <iframe
              ref={iframeRef}
              src={iframeSrc}
              onLoad={() => setLoading(false)}
              style={{ backgroundColor: 'white', width: '100%', height: '100%', border: 'none' }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
