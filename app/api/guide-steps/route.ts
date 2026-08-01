import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const DEFAULT_STEPS = [
  { step: 1, title: 'Optimize Google Business Profile', desc: 'Complete every field: business name, address, phone, hours, categories, attributes, services, products. Add 100+ high-quality photos.', difficulty: 'Easy', time: '1-2 hours' },
  { step: 2, title: 'Get Customer Reviews', desc: 'Aim for 50+ reviews with 4.5+ star rating. Respond to every review within 24 hours. Use review shortlinks in emails and receipts.', difficulty: 'Medium', time: 'Ongoing' },
  { step: 3, title: 'Local Citation Building', desc: 'List your business on 50+ directories: JustDial, Sulekha, IndiaMART, TradeIndia, Yellow Pages. Ensure NAP consistency everywhere.', difficulty: 'Medium', time: '1-2 weeks' },
  { step: 4, title: 'Local Schema Markup', desc: 'Add LocalBusiness JSON-LD schema with name, address, phone, geo coordinates, openingHours, priceRange, sameAs links.', difficulty: 'Easy', time: '1 hour' },
  { step: 5, title: 'Location-Specific Content', desc: 'Create pages for each service area: "PCD Pharma Franchise in [City]". Add location keywords in headings, meta tags, and body content.', difficulty: 'Hard', time: '2-4 weeks' },
  { step: 6, title: 'Backlink Building', desc: 'Get backlinks from local news, industry blogs, pharma directories, and partner websites. Guest post on health and pharma blogs.', difficulty: 'Hard', time: 'Ongoing' },
  { step: 7, title: 'Social Media Signals', desc: 'Post consistently on Facebook, Instagram, LinkedIn. Engage with local community groups. Share customer testimonials and product updates.', difficulty: 'Medium', time: 'Ongoing' },
  { step: 8, title: 'Mobile Optimization', desc: 'Ensure site loads in under 3 seconds on mobile. Use responsive design, compressed images, and AMP for blog posts.', difficulty: 'Medium', time: '1 week' },
  { step: 9, title: 'Track & Analyze', desc: 'Set up Google Search Console and Analytics. Monitor rankings weekly. Track GMB insights for views, searches, and actions.', difficulty: 'Easy', time: '1 hour setup' },
  { step: 10, title: 'Content Marketing', desc: 'Publish 2-4 blog posts per month on pharma industry topics. Use target keywords naturally. Add internal links to product pages.', difficulty: 'Hard', time: 'Ongoing' },
]

async function ensureSteps() {
  const count = await prisma.guideStep.count()
  if (count === 0) {
    for (const s of DEFAULT_STEPS) {
      await prisma.guideStep.upsert({
        where: { step: s.step },
        update: {},
        create: s,
      })
    }
  }
  return prisma.guideStep.findMany({ orderBy: { step: 'asc' } })
}

export async function GET() {
  const steps = await ensureSteps()
  return NextResponse.json(steps)
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const { step, status } = body
    if (!step) return NextResponse.json({ error: 'step required' }, { status: 400 })
    const updated = await prisma.guideStep.update({
      where: { step },
      data: { status: status || 'pending' },
    })
    return NextResponse.json(updated)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
