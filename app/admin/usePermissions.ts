'use client'
import { useEffect, useState } from 'react'

export function usePermissions() {
  const [permissions, setPermissions] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.permissions) setPermissions(d.permissions) })
      .finally(() => setLoading(false))
  }, [])

  function can(perm: string): boolean {
    if (permissions.includes('*')) return true
    return permissions.includes(perm)
  }

  return { permissions, can, loading }
}
