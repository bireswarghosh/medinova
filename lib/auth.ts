import jwt from 'jsonwebtoken'
import { cookies } from 'next/headers'
import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'
import { prisma } from './prisma'
import { hasPermission } from './permissions'

const SECRET = process.env.JWT_SECRET || 'medinova-admin-secret-key-2026'

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash)
}

export async function createToken(userId: number, role: string) {
  return jwt.sign({ userId, role }, SECRET, { expiresIn: '24h' })
}

export async function verifyToken(token: string) {
  try {
    return jwt.verify(token, SECRET) as { userId: number; role: string }
  } catch {
    return null
  }
}

export async function getSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get('token')?.value
  if (!token) return null
  return verifyToken(token)
}

export async function setSession(token: string) {
  const cookieStore = await cookies()
  cookieStore.set('token', token, {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24,
  })
}

export async function clearSession() {
  const cookieStore = await cookies()
  cookieStore.delete('token')
}

export async function getUserPermissions(userId: number): Promise<string[]> {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { userRole: true } })
  if (!user) return []
  if (user.role === 'super_admin') return ['*']
  if (user.userRole) {
    try {
      return JSON.parse(user.userRole.permissions)
    } catch {
      return []
    }
  }
  return []
}

export async function requirePermission(userId: number, permission: string): Promise<NextResponse | null> {
  const perms = await getUserPermissions(userId)
  if (hasPermission(perms, permission)) return null
  return NextResponse.json({ error: 'Forbidden', required: permission }, { status: 403 })
}

export async function logAudit(
  userId: number,
  action: string,
  entity: string = '',
  entityId: string = '',
  details: string = '',
  ip: string = ''
) {
  try {
    await prisma.auditLog.create({
      data: { userId, action, entity, entityId, details, ip },
    })
  } catch {
    // audit logging should never block the main operation
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return '127.0.0.1'
}
