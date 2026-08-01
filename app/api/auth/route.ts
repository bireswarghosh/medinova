import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyPassword, createToken, setSession, clearSession, logAudit, getClientIp } from '@/lib/auth'

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json()
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user || !(await verifyPassword(password, user.password))) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }
    if (!user.isActive) {
      return NextResponse.json({ error: 'Account is disabled. Contact administrator.' }, { status: 403 })
    }
    const token = await createToken(user.id, user.role)
    await setSession(token)
    await prisma.user.update({ where: { id: user.id }, data: { lastLogin: new Date() } })
    await logAudit(user.id, 'login', 'auth', String(user.id), `Logged in: ${user.email}`, getClientIp(request))
    return NextResponse.json({ success: true, user: { id: user.id, name: user.name, email: user.email } })
  } catch (error) {
    return NextResponse.json({ error: 'Login failed' }, { status: 500 })
  }
}

export async function DELETE() {
  await clearSession()
  return NextResponse.json({ success: true })
}
