'use client'
import { useEffect, useState } from 'react'
import { usePermissions } from '../usePermissions'

const SECTIONS = [
  { key: 'products', label: 'Products', perms: ['read', 'write', 'delete'] },
  { key: 'categories', label: 'Categories', perms: ['read', 'write', 'delete'] },
  { key: 'pages', label: 'Pages', perms: ['read', 'write', 'delete'] },
  { key: 'blog', label: 'Blog', perms: ['read', 'write', 'delete'] },
  { key: 'enquiries', label: 'Enquiries', perms: ['read', 'write', 'delete'] },
  { key: 'menu', label: 'Menu', perms: ['read', 'write', 'delete'] },
  { key: 'visual_aids', label: 'Visual Aids', perms: ['read', 'write', 'delete'] },
  { key: 'visitors', label: 'Visitors', perms: ['read', 'delete'] },
  { key: 'seo', label: 'SEO', perms: ['read', 'write'] },
  { key: 'settings', label: 'Settings', perms: ['read', 'write'] },
  { key: 'users', label: 'Users', perms: ['read', 'write', 'delete'] },
  { key: 'roles', label: 'Roles', perms: ['read', 'write', 'delete'] },
  { key: 'audit', label: 'Audit Log', perms: ['read'] },
]

interface UserRole { id: number; name: string; permissions: string }
interface User { id: number; email: string; name: string; role: string; roleId: number | null; isActive: boolean; lastLogin: string | null; createdAt: string; userRole: UserRole | null }
interface Role { id: number; name: string; description: string; permissions: string; isDefault: boolean; _count: { users: number }; users?: { id: number; name: string; email: string }[] }
interface RoleListItem { id: number; name: string }

export default function UsersRolesPage() {
  const { can, loading: permsLoading } = usePermissions()
  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users')

  const [users, setUsers] = useState<User[]>([])
  const [roles, setRoles] = useState<RoleListItem[]>([])
  const [allRoles, setAllRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(true)

  // Users state
  const [showUserModal, setShowUserModal] = useState(false)
  const [editUser, setEditUser] = useState<User | null>(null)
  const [userForm, setUserForm] = useState({ email: '', name: '', password: '', roleId: '', isActive: true })
  const [userError, setUserError] = useState('')
  const [userSaving, setUserSaving] = useState(false)

  // Roles state
  const [showRoleModal, setShowRoleModal] = useState(false)
  const [editRole, setEditRole] = useState<Role | null>(null)
  const [roleForm, setRoleForm] = useState({ name: '', description: '', isDefault: false })
  const [selectedPerms, setSelectedPerms] = useState<Set<string>>(new Set())
  const [roleError, setRoleError] = useState('')
  const [roleSaving, setRoleSaving] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch('/api/users').then(r => r.ok ? r.json() : []),
      fetch('/api/roles').then(r => r.ok ? r.json() : []),
    ])
      .then(([u, r]) => {
        setUsers(Array.isArray(u) ? u : [])
        const roleList = Array.isArray(r) ? r : []
        setRoles(roleList.map((rl: any) => ({ id: rl.id, name: rl.name })))
        setAllRoles(roleList)
      })
      .finally(() => setLoading(false))
  }, [])

  // ── Users ──
  function openCreateUser() {
    setEditUser(null)
    setUserForm({ email: '', name: '', password: '', roleId: roles.find(r => r.name === 'Viewer')?.id?.toString() || '', isActive: true })
    setUserError('')
    setShowUserModal(true)
  }

  function openEditUser(u: User) {
    setEditUser(u)
    setUserForm({ email: u.email, name: u.name, password: '', roleId: u.roleId?.toString() || '', isActive: u.isActive })
    setUserError('')
    setShowUserModal(true)
  }

  async function handleUserSave() {
    setUserSaving(true); setUserError('')
    try {
      const body: Record<string, unknown> = { email: userForm.email, name: userForm.name, roleId: userForm.roleId ? Number(userForm.roleId) : null, isActive: userForm.isActive }
      if (userForm.password) body.password = userForm.password
      const url = editUser ? `/api/users/${editUser.id}` : '/api/users'
      const method = editUser ? 'PUT' : 'POST'
      const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (!r.ok) { const d = await r.json(); setUserError(d.error || 'Failed'); setUserSaving(false); return }
      const updated = await r.json()
      if (editUser) { setUsers(users.map(u => u.id === editUser.id ? { ...u, ...updated } : u)) }
      else { setUsers([...users, updated]) }
      setShowUserModal(false)
    } catch { setUserError('Network error') }
    setUserSaving(false)
  }

  async function handleUserDelete(id: number) {
    if (!confirm('Delete this user?')) return
    const r = await fetch(`/api/users/${id}`, { method: 'DELETE' })
    if (r.ok) setUsers(users.filter(u => u.id !== id))
  }

  function formatDate(d: string | null) {
    if (!d) return 'Never'
    return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  // ── Roles ──
  function openCreateRole() {
    setEditRole(null)
    setRoleForm({ name: '', description: '', isDefault: false })
    setSelectedPerms(new Set())
    setRoleError('')
    setShowRoleModal(true)
  }

  function openEditRole(r: Role) {
    setEditRole(r)
    setRoleForm({ name: r.name, description: r.description, isDefault: r.isDefault })
    try { setSelectedPerms(new Set(JSON.parse(r.permissions))) } catch { setSelectedPerms(new Set()) }
    setRoleError('')
    setShowRoleModal(true)
  }

  function togglePerm(perm: string) {
    const next = new Set(selectedPerms)
    if (next.has(perm)) next.delete(perm); else next.add(perm)
    setSelectedPerms(next)
  }

  function toggleSection(section: string, perms: string[]) {
    const fullPerms = perms.map(p => `${section}:${p}`)
    const allSelected = fullPerms.every(p => selectedPerms.has(p))
    const next = new Set(selectedPerms)
    fullPerms.forEach(p => { if (allSelected) next.delete(p); else next.add(p) })
    setSelectedPerms(next)
  }

  async function handleRoleSave() {
    setRoleSaving(true); setRoleError('')
    try {
      const body = { ...roleForm, permissions: Array.from(selectedPerms) }
      const url = editRole ? `/api/roles/${editRole.id}` : '/api/roles'
      const method = editRole ? 'PUT' : 'POST'
      const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (!r.ok) { const d = await r.json(); setRoleError(d.error || 'Failed'); setRoleSaving(false); return }
      const updated = await r.json()
      if (editRole) { setAllRoles(allRoles.map(rl => rl.id === editRole.id ? { ...rl, ...updated, permissions: JSON.stringify(body.permissions) } : rl)) }
      else { setAllRoles([...allRoles, { ...updated, permissions: JSON.stringify(body.permissions), _count: { users: 0 } }]) }
      const refreshed = await fetch('/api/roles').then(r => r.ok ? r.json() : [])
      setRoles(Array.isArray(refreshed) ? refreshed.map((rl: any) => ({ id: rl.id, name: rl.name })) : [])
      setShowRoleModal(false)
    } catch { setRoleError('Network error') }
    setRoleSaving(false)
  }

  async function handleRoleDelete(id: number) {
    const r = await fetch(`/api/roles/${id}`, { method: 'DELETE' })
    if (r.ok) {
      setAllRoles(allRoles.filter(rl => rl.id !== id))
      const refreshed = await fetch('/api/roles').then(r => r.ok ? r.json() : [])
      setRoles(Array.isArray(refreshed) ? refreshed.map((rl: any) => ({ id: rl.id, name: rl.name })) : [])
    } else { const d = await r.json(); alert(d.error || 'Cannot delete') }
  }

  if (loading || permsLoading) return <div className="flex items-center justify-center h-64" style={{ color: 'var(--muted-foreground)' }}>Loading...</div>

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>Users & Roles</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>Manage users and their role-based permissions</p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'users' && can('users:write') && (
            <button onClick={openCreateUser} className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all" style={{ backgroundColor: 'var(--primary)' }}>
              + Add User
            </button>
          )}
          {activeTab === 'roles' && can('roles:write') && (
            <button onClick={openCreateRole} className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all" style={{ backgroundColor: 'var(--primary)' }}>
              + Add Role
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b mb-6" style={{ borderColor: 'var(--border)' }}>
        <button
          onClick={() => setActiveTab('users')}
          className="px-5 py-3 text-sm font-medium border-b-2 transition-all"
          style={{
            borderColor: activeTab === 'users' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'users' ? 'var(--primary)' : 'var(--muted-foreground)',
          }}
        >
          <span className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            Users
            <span className="px-1.5 py-0.5 rounded-full text-xs" style={{ backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>{users.length}</span>
          </span>
        </button>
        <button
          onClick={() => setActiveTab('roles')}
          className="px-5 py-3 text-sm font-medium border-b-2 transition-all"
          style={{
            borderColor: activeTab === 'roles' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'roles' ? 'var(--primary)' : 'var(--muted-foreground)',
          }}
        >
          <span className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>
            Roles & Permissions
            <span className="px-1.5 py-0.5 rounded-full text-xs" style={{ backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>{allRoles.length}</span>
          </span>
        </button>
      </div>

      {/* ── Users Tab ── */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ backgroundColor: 'var(--muted)' }}>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'var(--muted-foreground)' }}>User</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'var(--muted-foreground)' }}>Role</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'var(--muted-foreground)' }}>Status</th>
                  <th className="text-left px-4 py-3 font-medium" style={{ color: 'var(--muted-foreground)' }}>Last Login</th>
                  <th className="text-right px-4 py-3 font-medium" style={{ color: 'var(--muted-foreground)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className="border-t hover:bg-gray-50 transition-colors" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0" style={{ backgroundColor: u.role === 'super_admin' ? '#7c3aed' : 'var(--primary)' }}>
                          {u.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium" style={{ color: 'var(--foreground)' }}>{u.name}</div>
                          <div className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block px-2.5 py-1 rounded-full text-xs font-medium" style={{
                        backgroundColor: u.userRole ? 'rgba(124,58,237,0.1)' : u.role === 'super_admin' ? 'rgba(124,58,237,0.1)' : 'rgba(59,130,246,0.1)',
                        color: u.userRole ? '#7c3aed' : u.role === 'super_admin' ? '#7c3aed' : '#3b82f6',
                      }}>
                        {u.userRole?.name || u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: u.isActive ? '#16a34a' : '#dc2626' }}>
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: u.isActive ? '#16a34a' : '#dc2626' }} />
                        {u.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs" style={{ color: 'var(--muted-foreground)' }}>{formatDate(u.lastLogin)}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {can('users:write') && (
                        <button onClick={() => openEditUser(u)} className="text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors" style={{ color: 'var(--primary)' }}>Edit</button>
                      )}
                      {can('users:delete') && (
                        <button onClick={() => handleUserDelete(u.id)} className="text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors text-red-600 ml-1">Delete</button>
                      )}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-12 text-center text-sm" style={{ color: 'var(--muted-foreground)' }}>No users found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Roles Tab ── */}
      {activeTab === 'roles' && (
        <div className="grid gap-4">
          {allRoles.map(r => {
            let perms: string[] = []
            try { perms = JSON.parse(r.permissions) } catch {}
            const sections = SECTIONS.filter(s => perms.some(p => p.startsWith(s.key + ':')))
            return (
              <div key={r.id} className="bg-white rounded-xl border p-5" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold" style={{ color: 'var(--foreground)' }}>{r.name}</h3>
                      {r.isDefault && <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-600">Default</span>}
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>{r._count.users} user{r._count.users !== 1 ? 's' : ''}</span>
                    </div>
                    <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>{r.description}</p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {sections.map(s => (
                        <span key={s.key} className="px-2 py-1 rounded-md text-xs font-medium" style={{ backgroundColor: 'rgba(59,130,246,0.08)', color: '#3b82f6' }}>
                          {s.label}: {perms.filter(p => p.startsWith(s.key + ':')).map(p => p.split(':')[1]).join(', ')}
                        </span>
                      ))}
                      {perms.includes('*') && <span className="px-2 py-1 rounded-md text-xs font-medium bg-purple-50 text-purple-600">All permissions</span>}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0 ml-4">
                    {can('roles:write') && (
                      <button onClick={() => openEditRole(r)} className="text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors" style={{ color: 'var(--primary)' }}>Edit</button>
                    )}
                    {can('roles:delete') && (
                      <button onClick={() => handleRoleDelete(r.id)} className="text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors text-red-600">Delete</button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
          {allRoles.length === 0 && (
            <div className="bg-white rounded-xl border p-12 text-center" style={{ borderColor: 'var(--border)' }}>
              <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>No roles found. Create roles to assign permissions to users.</p>
            </div>
          )}
        </div>
      )}

      {/* ── User Modal ── */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowUserModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
              <h3 className="text-lg font-semibold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>{editUser ? 'Edit User' : 'Create User'}</h3>
            </div>
            <div className="px-6 py-4 space-y-4">
              {userError && <div className="px-3 py-2 rounded-lg text-sm bg-red-50 text-red-700 border border-red-200">{userError}</div>}
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--foreground)' }}>Name</label>
                <input value={userForm.name} onChange={e => setUserForm({ ...userForm, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500" style={{ borderColor: 'var(--border)' }} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--foreground)' }}>Email</label>
                <input type="email" value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500" style={{ borderColor: 'var(--border)' }} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--foreground)' }}>{editUser ? 'New Password (leave blank to keep)' : 'Password'}</label>
                <input type="password" value={userForm.password} onChange={e => setUserForm({ ...userForm, password: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500" style={{ borderColor: 'var(--border)' }} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--foreground)' }}>Role</label>
                <select value={userForm.roleId} onChange={e => setUserForm({ ...userForm, roleId: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500" style={{ borderColor: 'var(--border)' }}>
                  <option value="">No role (no permissions)</option>
                  {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="isActive" checked={userForm.isActive} onChange={e => setUserForm({ ...userForm, isActive: e.target.checked })} className="rounded" />
                <label htmlFor="isActive" className="text-sm" style={{ color: 'var(--foreground)' }}>Active</label>
              </div>
            </div>
            <div className="px-6 py-4 border-t flex justify-end gap-2" style={{ borderColor: 'var(--border)' }}>
              <button onClick={() => setShowUserModal(false)} className="px-4 py-2 rounded-lg text-sm font-medium border hover:bg-gray-50 transition-colors" style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>Cancel</button>
              <button onClick={handleUserSave} disabled={userSaving || !userForm.email || !userForm.name || (!editUser && !userForm.password)} className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all disabled:opacity-50" style={{ backgroundColor: 'var(--primary)' }}>
                {userSaving ? 'Saving...' : editUser ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Role Modal ── */}
      {showRoleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowRoleModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b shrink-0" style={{ borderColor: 'var(--border)' }}>
              <h3 className="text-lg font-semibold" style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--foreground)' }}>{editRole ? 'Edit Role' : 'Create Role'}</h3>
            </div>
            <div className="px-6 py-4 space-y-4 overflow-y-auto flex-1">
              {roleError && <div className="px-3 py-2 rounded-lg text-sm bg-red-50 text-red-700 border border-red-200">{roleError}</div>}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--foreground)' }}>Role Name</label>
                  <input value={roleForm.name} onChange={e => setRoleForm({ ...roleForm, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500" style={{ borderColor: 'var(--border)' }} placeholder="e.g. Content Manager" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--foreground)' }}>Description</label>
                  <input value={roleForm.description} onChange={e => setRoleForm({ ...roleForm, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500" style={{ borderColor: 'var(--border)' }} placeholder="Brief description" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--foreground)' }}>Permissions</label>
                <div className="border rounded-xl overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                  <table className="w-full text-sm">
                    <thead>
                      <tr style={{ backgroundColor: 'var(--muted)' }}>
                        <th className="text-left px-4 py-2.5 font-medium" style={{ color: 'var(--muted-foreground)' }}>Section</th>
                        <th className="text-center px-3 py-2.5 font-medium w-20" style={{ color: 'var(--muted-foreground)' }}>Read</th>
                        <th className="text-center px-3 py-2.5 font-medium w-20" style={{ color: 'var(--muted-foreground)' }}>Write</th>
                        <th className="text-center px-3 py-2.5 font-medium w-20" style={{ color: 'var(--muted-foreground)' }}>Delete</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SECTIONS.map(s => {
                        const sectionPerms = s.perms.map(p => `${s.key}:${p}`)
                        const selectedCount = sectionPerms.filter(p => selectedPerms.has(p)).length
                        const allSelected = sectionPerms.length > 0 && selectedCount === sectionPerms.length
                        return (
                          <tr key={s.key} className="border-t" style={{ borderColor: 'var(--border)' }}>
                            <td className="px-4 py-2">
                              <div className="flex items-center gap-2">
                                <input type="checkbox" checked={allSelected} onChange={() => toggleSection(s.key, s.perms)} className="rounded" />
                                <span className="font-medium" style={{ color: 'var(--foreground)' }}>{s.label}</span>
                              </div>
                            </td>
                            {['read', 'write', 'delete'].map(p => (
                              <td key={p} className="text-center px-3 py-2">
                                {s.perms.includes(p) ? (
                                  <input type="checkbox" checked={selectedPerms.has(`${s.key}:${p}`)} onChange={() => togglePerm(`${s.key}:${p}`)} className="rounded" />
                                ) : <span className="text-gray-300">-</span>}
                              </td>
                            ))}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="isDefault" checked={roleForm.isDefault} onChange={e => setRoleForm({ ...roleForm, isDefault: e.target.checked })} className="rounded" />
                <label htmlFor="isDefault" className="text-sm" style={{ color: 'var(--foreground)' }}>Assign to new users by default</label>
              </div>
            </div>
            <div className="px-6 py-4 border-t flex justify-end gap-2 shrink-0" style={{ borderColor: 'var(--border)' }}>
              <button onClick={() => setShowRoleModal(false)} className="px-4 py-2 rounded-lg text-sm font-medium border hover:bg-gray-50 transition-colors" style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>Cancel</button>
              <button onClick={handleRoleSave} disabled={roleSaving || !roleForm.name} className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-all disabled:opacity-50" style={{ backgroundColor: 'var(--primary)' }}>
                {roleSaving ? 'Saving...' : editRole ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
