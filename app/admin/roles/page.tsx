'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function RolesRedirect() {
  const router = useRouter()
  useEffect(() => { router.replace('/admin/users') }, [router])
  return <div className="flex items-center justify-center h-64" style={{ color: 'var(--muted-foreground)' }}>Redirecting to Users & Roles...</div>
}
