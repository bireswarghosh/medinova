import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, requirePermission, logAudit, getClientIp } from '@/lib/auth'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const denied = await requirePermission(session.userId, 'enquiries:read')
  if (denied) return denied

  const enquiries = await prisma.enquiry.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json(enquiries)
}

export async function POST(request: Request) {
  try {
    const json = await request.json()
    const enquiry = await prisma.enquiry.create({
      data: { name: json.name, email: json.email, phone: json.phone, city: json.city || '', message: json.message || '', organization: json.organization || '', requestType: json.request_type || json.requestType || '', source: json.source || 'website', cvUrl: json.cvUrl || '' },
    })
    const session = await getSession()
    if (session) {
      await logAudit(session.userId, 'enquiry.create', 'enquiry', String(enquiry.id), `Created by: ${json.name}`, getClientIp(request))
    }
    return NextResponse.json(enquiry, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
