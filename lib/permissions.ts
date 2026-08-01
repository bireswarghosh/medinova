export const PERMISSIONS = {
  products: { read: 'products:read', write: 'products:write', delete: 'products:delete' },
  categories: { read: 'categories:read', write: 'categories:write', delete: 'categories:delete' },
  pages: { read: 'pages:read', write: 'pages:write', delete: 'pages:delete' },
  blog: { read: 'blog:read', write: 'blog:write', delete: 'blog:delete' },
  enquiries: { read: 'enquiries:read', write: 'enquiries:write', delete: 'enquiries:delete' },
  menu: { read: 'menu:read', write: 'menu:write', delete: 'menu:delete' },
  visualAids: { read: 'visual_aids:read', write: 'visual_aids:write', delete: 'visual_aids:delete' },
  visitors: { read: 'visitors:read', delete: 'visitors:delete' },
  seo: { read: 'seo:read', write: 'seo:write' },
  settings: { read: 'settings:read', write: 'settings:write' },
  users: { read: 'users:read', write: 'users:write', delete: 'users:delete' },
  roles: { read: 'roles:read', write: 'roles:write', delete: 'roles:delete' },
  audit: { read: 'audit:read' },
  aiChat: { read: 'ai_chat:read', write: 'ai_chat:write', delete: 'ai_chat:delete' },
  batchAnalysis: { read: 'batch_analysis:read', write: 'batch_analysis:write', delete: 'batch_analysis:delete' },
} as const

export type Permission = string

export function allPermissions(): string[] {
  const perms: string[] = []
  for (const section of Object.values(PERMISSIONS)) {
    for (const perm of Object.values(section)) {
      perms.push(perm)
    }
  }
  return perms
}

export function sectionPermissions(section: keyof typeof PERMISSIONS): string[] {
  return Object.values(PERMISSIONS[section])
}

const SUPER_ADMIN_PERMS = allPermissions()

const ADMIN_PERMS = allPermissions().filter(p => !p.startsWith('users:') && !p.startsWith('roles:') && !p.startsWith('audit:'))

const EDITOR_PERMS = [
  'products:read', 'products:write', 'products:delete',
  'categories:read', 'categories:write',
  'pages:read', 'pages:write', 'pages:delete',
  'blog:read', 'blog:write', 'blog:delete',
  'enquiries:read',
  'menu:read', 'menu:write',
  'visual_aids:read', 'visual_aids:write', 'visual_aids:delete',
  'visitors:read',
  'seo:read',
  'ai_chat:read', 'ai_chat:write',
]

const VIEWER_PERMS = [
  'products:read', 'categories:read', 'pages:read', 'blog:read',
  'enquiries:read', 'menu:read', 'visual_aids:read', 'visitors:read',
  'seo:read', 'settings:read', 'ai_chat:read',
]

export const DEFAULT_ROLES: { name: string; description: string; permissions: string[]; isDefault: boolean }[] = [
  { name: 'Super Admin', description: 'Full access to everything', permissions: SUPER_ADMIN_PERMS, isDefault: false },
  { name: 'Admin', description: 'Full access except user/role management', permissions: ADMIN_PERMS, isDefault: false },
  { name: 'Editor', description: 'Manage products, pages, blog, and content', permissions: EDITOR_PERMS, isDefault: false },
  { name: 'Viewer', description: 'Read-only access to all sections', permissions: VIEWER_PERMS, isDefault: true },
]

export function hasPermission(userPermissions: string[], required: string): boolean {
  if (userPermissions.includes('*')) return true
  return userPermissions.includes(required)
}
