import { NextResponse } from 'next/server'
import { getSession, getUserPermissions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, isActive: true, userRole: { select: { id: true, name: true } } },
  })
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (!user.isActive) return NextResponse.json({ error: 'Account disabled' }, { status: 403 })
  const permissions = await getUserPermissions(user.id)
  return NextResponse.json({ ...user, permissions })
}
