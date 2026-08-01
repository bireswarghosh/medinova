import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PUT(request: Request) {
  try {
    const { orders } = await request.json()
    if (!Array.isArray(orders)) return NextResponse.json({ error: 'orders array required' }, { status: 400 })

    await prisma.$transaction(
      orders.map((item: { id: number; boxOrder: number }) =>
        prisma.homePageSection.update({
          where: { id: item.id },
          data: { boxOrder: item.boxOrder },
        })
      )
    )
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
