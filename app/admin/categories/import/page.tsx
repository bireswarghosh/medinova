'use client'
import { useState, useRef, useCallback } from 'react'
import Link from 'next/link'
import { usePermissions } from '../../usePermissions'

interface ImportResult {
  imported: number
  errors: string[]
}

export default function ImportCategoriesPage() {
  const [csvText, setCsvText] = useState('')
  const [rows, setRows] = useState<string[][]>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [fileName, setFileName] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const { can } = usePermissions()

  const parseCSV = useCallback((text: string) => {
    const allRows: string[][] = []
    let current: string[] = []
    let field = ''
    let inQuotes = false

    for (let i = 0; i < text.length; i++) {
      const ch = text[i]
      const next = text[i + 1]

      if (inQuotes) {
        if (ch === '"' && next === '"') { field += '"'; i++ }
        else if (ch === '"') inQuotes = false
        else field += ch
      } else {
        if (ch === '"') inQuotes = true
        else if (ch === ',') { current.push(field.trim()); field = '' }
        else if (ch === '\r' && next === '\n') { current.push(field.trim()); field = ''; allRows.push(current); current = []; i++ }
        else if (ch === '\n') { current.push(field.trim()); field = ''; allRows.push(current); current = [] }
        else field += ch
      }
    }

    current.push(field.trim())
    if (current.length > 1 || current[0] !== '') allRows.push(current)

    return allRows
  }, [])

  const handleFile = useCallback((file: File) => {
    if (!file.name.endsWith('.csv')) return
    setFileName(file.name)
    setResult(null)
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = (e.target?.result as string) || ''
      setCsvText(text)
      const parsed = parseCSV(text)
      if (parsed.length > 0) {
        setHeaders(parsed[0])
        setRows(parsed.slice(1, 11))
      } else {
        setHeaders([])
        setRows([])
      }
    }
    reader.readAsText(file)
  }, [parseCSV])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(true)
  }, [])

  const onDragLeave = useCallback(() => setDragging(false), [])

  const onFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }, [handleFile])

  async function doImport() {
    setImporting(true)
    setResult(null)
    try {
      const r = await fetch('/api/categories/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv: csvText }),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Import failed')
      setResult(data)
    } catch (err: any) {
      setResult({ imported: 0, errors: [err.message] })
    }
    setImporting(false)
  }

  const totalRows = rows.length > 0 ? (() => {
    const parsed = parseCSV(csvText)
    return parsed.length - 1
  })() : 0

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/categories"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border transition-colors hover:bg-gray-50"
          style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          Categories
        </Link>
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>
          Import Categories
        </h1>
      </div>

      {!csvText ? (
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => inputRef.current?.click()}
          className="cursor-pointer rounded-xl border-2 border-dashed p-12 text-center transition-all duration-200"
          style={{
            borderColor: dragging ? 'var(--primary)' : 'var(--border)',
            backgroundColor: dragging ? 'color-mix(in srgb, var(--primary), transparent 95%)' : 'white',
          }}
        >
          <input ref={inputRef} type="file" accept=".csv" onChange={onFileInput} className="hidden" />
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 90%)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
            </div>
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                Drop your CSV file here or click to browse
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>
                Expected columns: name, slug (optional), type (dosage_form or therapy_wise)
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium" style={{ backgroundColor: 'color-mix(in srgb, var(--primary), transparent 90%)', color: 'var(--primary)' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
                {fileName}
              </span>
              <span className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                {rows.length}{totalRows > 10 ? ` of ${totalRows}` : ''} rows shown
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => { setCsvText(''); setRows([]); setHeaders([]); setFileName(''); setResult(null) }}
                className="px-3 py-1.5 text-sm font-medium rounded-lg border transition-colors hover:bg-gray-50"
                style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}
              >
                Choose Another File
              </button>
              {can('categories:write') && (
                <button onClick={doImport} disabled={importing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg transition-all duration-150 hover:opacity-90 disabled:opacity-50"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  {importing ? (
                    <>
                      <svg className="animate-spin" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                      Importing...
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                      Import {totalRows} Categories
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {result ? (
            <div className="rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
              {result.errors.length === 0 ? (
                <div className="p-6 text-center">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{ backgroundColor: 'color-mix(in srgb, #22c55e, transparent 88%)' }}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <p className="text-lg font-semibold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>
                    {result.imported} categories imported successfully
                  </p>
                  <Link href="/admin/categories" className="inline-block mt-3 text-sm font-medium hover:underline" style={{ color: 'var(--primary)' }}>
                    View all categories
                  </Link>
                </div>
              ) : (
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: 'color-mix(in srgb, #f59e0b, transparent 88%)' }}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
                    </div>
                    <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                      {result.imported} imported, {result.errors.length} error{result.errors.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {result.errors.map((err, i) => (
                      <div key={i} className="text-xs px-3 py-2 rounded-lg" style={{ backgroundColor: 'color-mix(in srgb, var(--destructive), transparent 92%)', color: 'var(--destructive)' }}>
                        {err}
                      </div>
                    ))}
                  </div>
                  {result.imported > 0 && (
                    <Link href="/admin/categories" className="inline-block mt-3 text-sm font-medium hover:underline" style={{ color: 'var(--primary)' }}>
                      View imported categories
                    </Link>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ backgroundColor: 'var(--secondary)', color: 'var(--secondary-foreground)' }}>
                      <th className="text-left p-3 font-medium">#</th>
                      {headers.map((h, i) => (
                        <th key={i} className="text-left p-3 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => (
                      <tr key={i} className="border-t transition-colors hover:bg-gray-50/50" style={{ borderColor: 'var(--border)' }}>
                        <td className="p-3" style={{ color: 'var(--muted-foreground)' }}>{i + 1}</td>
                        {row.map((cell, j) => (
                          <td key={j} className="p-3 max-w-[200px] truncate" style={{ color: 'var(--foreground)' }}>
                            {cell || <span style={{ color: 'var(--muted-foreground)' }}>—</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
