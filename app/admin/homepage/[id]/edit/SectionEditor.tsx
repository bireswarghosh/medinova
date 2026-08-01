'use client'
import { useState, useCallback, useEffect } from 'react'

interface SectionField {
  key: string
  label: string
  type: 'text' | 'textarea' | 'image' | 'list'
  placeholder?: string
}

interface Section {
  id: string
  name: string
  icon: string
  fields: SectionField[]
  selector: string
  parentSelector?: string
  fallbackSelector?: string
}

const SECTIONS: Section[] = [
  {
    id: 'hero',
    name: 'Hero Banner',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/></svg>`,
    selector: '.main-banner',
    fields: [
      { key: 'heading', label: 'Main Heading', type: 'textarea', placeholder: 'WE ARE A digital marketing AGENCY' },
      { key: 'subtitle', label: 'Subtitle / Tagline', type: 'text', placeholder: 'Boost Your Brand with Cutting-Edge Digital Marketing!' },
    ],
  },
  {
    id: 'about',
    name: 'About Us',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
    selector: '.about-us-1-section',
    fields: [
      { key: 'heading', label: 'Section Heading', type: 'text', placeholder: 'Lets build with Plexify' },
      { key: 'description', label: 'Description', type: 'textarea', placeholder: 'Empower your brand...' },
      { key: 'stat1Number', label: 'Stat 1 Number', type: 'text', placeholder: '120K' },
      { key: 'stat1Label', label: 'Stat 1 Label', type: 'text', placeholder: 'Active members inside the program' },
      { key: 'stat2Number', label: 'Stat 2 Number', type: 'text', placeholder: '72+' },
      { key: 'stat2Label', label: 'Stat 2 Label', type: 'text', placeholder: 'of customers are repeat customers' },
      { key: 'service1Title', label: 'Service Card 1 Title', type: 'text' },
      { key: 'service2Title', label: 'Service Card 2 Title', type: 'text' },
      { key: 'service3Title', label: 'Service Card 3 Title', type: 'text' },
      { key: 'service4Title', label: 'Service Card 4 Title', type: 'text' },
    ],
  },
  {
    id: 'services',
    name: 'Services',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
    selector: '.noice-overlay:has(.service-card)',
    fields: [
      { key: 'heading', label: 'Section Heading', type: 'text', placeholder: 'Find Our Best Services' },
      { key: 'subtitle', label: 'Subtitle', type: 'text', placeholder: 'Achieve Top Rankings...' },
      { key: 'service1Title', label: 'Service 1 Name', type: 'text' },
      { key: 'service2Title', label: 'Service 2 Name', type: 'text' },
      { key: 'service3Title', label: 'Service 3 Name', type: 'text' },
    ],
  },
  {
    id: 'process',
    name: 'How It Works',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>`,
    selector: '.rocket-section',
    fields: [
      { key: 'heading', label: 'Section Heading', type: 'text', placeholder: 'How It Work' },
      { key: 'subtitle', label: 'Subtitle', type: 'text', placeholder: 'Our Step-by-Step Marketing Process' },
      { key: 'step1Title', label: 'Step 1 Title', type: 'text' },
      { key: 'step1Desc', label: 'Step 1 Description', type: 'text' },
      { key: 'step2Title', label: 'Step 2 Title', type: 'text' },
      { key: 'step2Desc', label: 'Step 2 Description', type: 'text' },
      { key: 'step3Title', label: 'Step 3 Title', type: 'text' },
      { key: 'step3Desc', label: 'Step 3 Description', type: 'text' },
      { key: 'step4Title', label: 'Step 4 Title', type: 'text' },
      { key: 'step4Desc', label: 'Step 4 Description', type: 'text' },
    ],
  },
  {
    id: 'cta',
    name: 'Call to Action',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
    selector: '.bg-bg8',
    fields: [
      { key: 'heading', label: 'CTA Heading', type: 'text', placeholder: 'Start your dream project today' },
      { key: 'buttonText', label: 'Button Text', type: 'text', placeholder: 'Lets Talk' },
      { key: 'buttonLink', label: 'Button Link', type: 'text', placeholder: '/contact-us' },
    ],
  },
  {
    id: 'blog',
    name: 'Blog & Articles',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
    selector: '.cardStacking',
    fields: [
      { key: 'heading', label: 'Section Heading', type: 'text', placeholder: 'Our Latest Blog & Article' },
      { key: 'description', label: 'Description', type: 'textarea', placeholder: 'Explore our latest blog...' },
    ],
  },
  {
    id: 'testimonials',
    name: 'Testimonials',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    selector: '[class*="testimonial-swiper-wrapper"]',
    parentSelector: '.noice-overlay',
    fields: [
      { key: 'heading', label: 'Section Heading', type: 'text', placeholder: 'Success Stories' },
      { key: 'badge', label: 'Rating Badge Text', type: 'text', placeholder: 'Plexify is rated 4.5 / 5...' },
      { key: 'statNumber', label: 'Stat Number', type: 'text', placeholder: '4.5' },
      { key: 'statExperience', label: 'Experience Text', type: 'text', placeholder: '10 Years Experience in Digital marketing' },
      { key: 'testimonial1Name', label: 'Testimonial 1 - Name', type: 'text' },
      { key: 'testimonial1Role', label: 'Testimonial 1 - Role', type: 'text' },
      { key: 'testimonial1Quote', label: 'Testimonial 1 - Quote', type: 'textarea' },
      { key: 'testimonial2Name', label: 'Testimonial 2 - Name', type: 'text' },
      { key: 'testimonial2Role', label: 'Testimonial 2 - Role', type: 'text' },
      { key: 'testimonial2Quote', label: 'Testimonial 2 - Quote', type: 'textarea' },
      { key: 'testimonial3Name', label: 'Testimonial 3 - Name', type: 'text' },
      { key: 'testimonial3Role', label: 'Testimonial 3 - Role', type: 'text' },
      { key: 'testimonial3Quote', label: 'Testimonial 3 - Quote', type: 'textarea' },
    ],
  },
  {
    id: 'faq',
    name: 'FAQ',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>`,
    selector: '[class*="accordion"]',
    fallbackSelector: '.noice-overlay',
    fields: [
      { key: 'heading', label: 'Section Heading', type: 'text', placeholder: 'Frequently Asked Questions' },
      { key: 'subtitle', label: 'Subtitle', type: 'text', placeholder: 'We have professional experts around world.' },
      { key: 'faq1Question', label: 'FAQ 1 - Question', type: 'text' },
      { key: 'faq1Answer', label: 'FAQ 1 - Answer', type: 'textarea' },
      { key: 'faq2Question', label: 'FAQ 2 - Question', type: 'text' },
      { key: 'faq2Answer', label: 'FAQ 2 - Answer', type: 'textarea' },
      { key: 'faq3Question', label: 'FAQ 3 - Question', type: 'text' },
      { key: 'faq3Answer', label: 'FAQ 3 - Answer', type: 'textarea' },
    ],
  },
  {
    id: 'trusted',
    name: 'Trusted Brands',
    icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    selector: '[class*="primary2-gradient"]',
    fallbackSelector: '.noice-overlay',
    fields: [
      { key: 'heading', label: 'Section Heading', type: 'text', placeholder: 'Trusted and top rated tech team' },
    ],
  },
]

function extractText(doc: Document, selector: string): string {
  const el = doc.querySelector(selector)
  return el?.textContent?.trim() || ''
}

function extractTexts(doc: Document, selector: string): string[] {
  const els = doc.querySelectorAll(selector)
  return Array.from(els).map(el => el.textContent?.trim() || '')
}

function extractByClassInContainer(container: Element, selector: string): string {
  const el = container.querySelector(selector)
  return el?.textContent?.trim() || ''
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function extractSectionData(html: string): Record<string, Record<string, string>> {
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  const data: Record<string, Record<string, string>> = {}

  // Hero
  data.hero = {}
  const hero = doc.querySelector('.main-banner')
  if (hero) {
    const h1 = hero.querySelector('h1')
    data.hero.heading = h1?.textContent?.trim() || ''
    const subtitle = hero.querySelector('.subtitle') || hero.querySelector('[class*="subtitle"]')
    data.hero.subtitle = subtitle?.textContent?.trim() || ''
  }

  // About
  data.about = {}
  const aboutSection = doc.querySelector('.about-us-1-section')
  if (aboutSection) {
    const heading = aboutSection.querySelector('h2') || aboutSection.querySelector('.heading-text')
    data.about.heading = heading?.textContent?.trim() || ''
    const desc = aboutSection.querySelector('p')
    data.about.description = desc?.textContent?.trim() || ''
    const stats = aboutSection.querySelectorAll('.box-info h3, .counter-text h3, h3')
    const statTexts = aboutSection.querySelectorAll('.box-info p, .counter-text p')
    if (stats.length >= 1) data.about.stat1Number = stats[0]?.textContent?.trim() || ''
    if (stats.length >= 2) data.about.stat2Number = stats[1]?.textContent?.trim() || ''
    if (statTexts.length >= 1) data.about.stat1Label = statTexts[0]?.textContent?.trim() || ''
    if (statTexts.length >= 2) data.about.stat2Label = statTexts[1]?.textContent?.trim() || ''
    const serviceCards = aboutSection.querySelectorAll('.icon-box h4, .service-card h4, [class*="col-span-6"] h4')
    if (serviceCards.length >= 1) data.about.service1Title = serviceCards[0]?.textContent?.trim() || ''
    if (serviceCards.length >= 2) data.about.service2Title = serviceCards[1]?.textContent?.trim() || ''
    if (serviceCards.length >= 3) data.about.service3Title = serviceCards[2]?.textContent?.trim() || ''
    if (serviceCards.length >= 4) data.about.service4Title = serviceCards[3]?.textContent?.trim() || ''
  }

  // Services
  data.services = {}
  const serviceSection = Array.from(doc.querySelectorAll('.noice-overlay')).find(s => s.querySelector('.service-card') || s.querySelector('[class*="service-card"]'))
  if (serviceSection) {
    const heading = serviceSection.querySelector('h2, .heading-text')
    data.services.heading = heading?.textContent?.trim() || ''
    const subtitle = serviceSection.querySelector('.subtitle, [class*="subtitle"]')
    data.services.subtitle = subtitle?.textContent?.trim() || ''
    const cards = serviceSection.querySelectorAll('.service-card h4, .service-item h4')
    if (cards.length >= 1) data.services.service1Title = cards[0]?.textContent?.trim() || ''
    if (cards.length >= 2) data.services.service2Title = cards[1]?.textContent?.trim() || ''
    if (cards.length >= 3) data.services.service3Title = cards[2]?.textContent?.trim() || ''
  }

  // Process / How It Works
  data.process = {}
  const processSection = doc.querySelector('.rocket-section')
  if (processSection) {
    const heading = processSection.querySelector('h2, .heading-text')
    data.process.heading = heading?.textContent?.trim() || ''
    const subtitle = processSection.querySelector('.subtitle, [class*="subtitle"]')
    data.process.subtitle = subtitle?.textContent?.trim() || ''
    const stepCards = processSection.querySelectorAll('.process-card, .step-card, [class*="col-span-5"]')
    for (let i = 0; i < Math.min(stepCards.length, 4); i++) {
      const card = stepCards[i]
      const title = card.querySelector('h4, h3, .title')
      const desc = card.querySelector('p')
      data.process[`step${i + 1}Title`] = title?.textContent?.trim() || ''
      data.process[`step${i + 1}Desc`] = desc?.textContent?.trim() || ''
    }
  }

  // CTA
  data.cta = {}
  const ctaSection = doc.querySelector('.bg-bg8')
  if (ctaSection) {
    const heading = ctaSection.querySelector('h2, h3, .heading-text')
    data.cta.heading = heading?.textContent?.trim() || ''
    const btn = ctaSection.querySelector('a, button')
    data.cta.buttonText = btn?.textContent?.trim() || ''
    data.cta.buttonLink = btn?.getAttribute('href') || ''
  }

  // Blog
  data.blog = {}
  const blogSection = doc.querySelector('.cardStacking')
  if (blogSection) {
    const heading = blogSection.querySelector('h2, .heading-text')
    data.blog.heading = heading?.textContent?.trim() || ''
    const desc = blogSection.querySelector('p')
    data.blog.description = desc?.textContent?.trim() || ''
  }

  // Testimonials
  data.testimonials = {}
  const testSection = Array.from(doc.querySelectorAll('.noice-overlay')).find(s => s.querySelector('.testimonial-swiper-wrapper'))
  if (testSection) {
    const heading = testSection.querySelector('h2, .heading-text')
    data.testimonials.heading = heading?.textContent?.trim() || ''
    const badge = testSection.querySelector('.inline-block, span')
    data.testimonials.badge = badge?.textContent?.trim() || ''
    const statNum = testSection.querySelector('h3')
    data.testimonials.statNumber = statNum?.textContent?.trim() || ''
    const expText = testSection.querySelector('h4')
    data.testimonials.statExperience = expText?.textContent?.trim() || ''
    const slides = testSection.querySelectorAll('.swiper-slide')
    slides.forEach((slide, i) => {
      if (i >= 3) return
      const name = slide.querySelector('.trc-name, .name')
      const role = slide.querySelector('.trc-role, .role')
      const quote = slide.querySelector('.trc-quote, .quote, p')
      if (name) data.testimonials[`testimonial${i + 1}Name`] = name.textContent?.trim() || ''
      if (role) data.testimonials[`testimonial${i + 1}Role`] = role.textContent?.trim() || ''
      if (quote) data.testimonials[`testimonial${i + 1}Quote`] = quote.textContent?.trim() || ''
    })
  }

  // FAQ
  data.faq = {}
  const faqSection = Array.from(doc.querySelectorAll('.noice-overlay')).find(s => s.querySelector('.accordion, [class*="accordion"]'))
  if (faqSection) {
    const heading = faqSection.querySelector('h2, .heading-text')
    data.faq.heading = heading?.textContent?.trim() || ''
    const subtitle = faqSection.querySelector('.subtitle, [class*="subtitle"]')
    data.faq.subtitle = subtitle?.textContent?.trim() || ''
    const items = faqSection.querySelectorAll('.accordion-item, [class*="accordion"] > div')
    items.forEach((item, i) => {
      if (i >= 3) return
      const q = item.querySelector('button, .accordion-header, h4, h5')
      const a = item.querySelector('.accordion-body, .accordion-content, p')
      if (q) data.faq[`faq${i + 1}Question`] = q.textContent?.trim() || ''
      if (a) data.faq[`faq${i + 1}Answer`] = a.textContent?.trim() || ''
    })
  }

  // Trusted Brands
  data.trusted = {}
  const trustedSection = Array.from(doc.querySelectorAll('.noice-overlay')).find(s => s.querySelector('.swiper-branding, [class*="branding"]'))
  if (trustedSection) {
    const heading = trustedSection.querySelector('h2, h3, .heading-text')
    data.trusted.heading = heading?.textContent?.trim() || ''
  }

  return data
}

function applySectionData(html: string, data: Record<string, Record<string, string>>): string {
  let result = html

  // Hero heading
  if (data.hero?.heading) {
    const h1Match = result.match(/(<h1[^>]*>)([\s\S]*?)(<\/h1>)/i)
    if (h1Match) {
      result = result.replace(h1Match[0], h1Match[1] + escapeHtml(data.hero.heading) + h1Match[3])
    }
  }

  // About section heading
  if (data.about?.heading) {
    const aboutSection = result.match(/(<h2[^>]*>)([\s\S]*?)(<\/h2>)/i)
    if (aboutSection) {
      result = result.replace(aboutSection[0], aboutSection[1] + escapeHtml(data.about.heading) + aboutSection[3])
    }
  }

  return result
}

interface Props {
  html: string
  onHtmlChange: (html: string) => void
}

export default function SectionEditor({ html, onHtmlChange }: Props) {
  const [expandedSection, setExpandedSection] = useState<string | null>(null)
  const [sectionData, setSectionData] = useState<Record<string, Record<string, string>>>({})
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    if (html && !initialized) {
      const data = extractSectionData(html)
      setSectionData(data)
      setInitialized(true)
    }
  }, [html, initialized])

  const updateField = useCallback((sectionId: string, fieldKey: string, value: string) => {
    setSectionData(prev => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [fieldKey]: value,
      },
    }))
  }, [])

  const handleSaveSection = useCallback((sectionId: string) => {
    const section = SECTIONS.find(s => s.id === sectionId)
    if (!section) return
    const data = sectionData[sectionId]
    if (!data) return

    let newHtml = html
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')

    // Apply hero changes
    if (sectionId === 'hero') {
      if (data.heading) {
        const h1Regex = /(<h1[^>]*>)([\s\S]*?)(<\/h1>)/i
        const match = newHtml.match(h1Regex)
        if (match) {
          const cleanText = data.heading.replace(/\n/g, ' ')
          newHtml = newHtml.replace(match[0], match[1] + escapeHtml(cleanText) + match[3])
        }
      }
    }

    // Apply CTA changes
    if (sectionId === 'cta') {
      if (data.buttonLink) {
        const bgBg8Idx = newHtml.indexOf('bg-bg8')
        if (bgBg8Idx !== -1) {
          const sectionStart = newHtml.lastIndexOf('<section', bgBg8Idx)
          const sectionEnd = newHtml.indexOf('</section>', bgBg8Idx)
          if (sectionStart !== -1 && sectionEnd !== -1) {
            let sectionHtml = newHtml.substring(sectionStart, sectionEnd + 10)
            sectionHtml = sectionHtml.replace(/href="[^"]*"/g, `href="${escapeHtml(data.buttonLink)}"`)
            newHtml = newHtml.substring(0, sectionStart) + sectionHtml + newHtml.substring(sectionEnd + 10)
          }
        }
      }
    }

    onHtmlChange(newHtml)
  }, [html, sectionData, onHtmlChange])

  const toggleSection = (id: string) => {
    setExpandedSection(prev => prev === id ? null : id)
  }

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ marginBottom: 20, padding: '12px 16px', borderRadius: 10, background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}>
        <p style={{ fontSize: 13, color: '#3b82f6', margin: 0, fontWeight: 500 }}>
          Section Editor — Edit individual homepage sections below. Changes apply when you save.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {SECTIONS.map(section => {
          const isExpanded = expandedSection === section.id
          const data = sectionData[section.id] || {}
          const hasData = Object.values(data).some(v => v)

          return (
            <div key={section.id} style={{ borderRadius: 10, border: '1px solid var(--border)', overflow: 'hidden', background: 'white' }}>
              <button
                onClick={() => toggleSection(section.id)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px',
                  background: isExpanded ? 'rgba(59,130,246,0.05)' : 'transparent',
                  border: 'none', cursor: 'pointer', textAlign: 'left',
                  borderBottom: isExpanded ? '1px solid var(--border)' : 'none',
                  transition: 'background 0.15s',
                }}
              >
                <span style={{ color: hasData ? '#3b82f6' : '#94a3b8', display: 'flex', flexShrink: 0 }}
                  dangerouslySetInnerHTML={{ __html: section.icon }} />
                <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: 'var(--foreground)' }}>{section.name}</span>
                {hasData && (
                  <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 10, background: 'rgba(34,197,94,0.1)', color: '#16a34a', fontWeight: 600 }}>
                    {Object.values(data).filter(v => v).length} fields
                  </span>
                )}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  style={{ transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', color: '#94a3b8' }}>
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {isExpanded && (
                <div style={{ padding: 16 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {section.fields.map(field => (
                      <div key={field.key}>
                        <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                          {field.label}
                        </label>
                        {field.type === 'textarea' ? (
                          <textarea
                            value={data[field.key] || ''}
                            onChange={e => updateField(section.id, field.key, e.target.value)}
                            placeholder={field.placeholder || ''}
                            rows={3}
                            style={{
                              width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)',
                              fontSize: 13, fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box',
                              background: 'var(--background)', color: 'var(--foreground)',
                              transition: 'border-color 0.15s',
                            }}
                            onFocus={e => e.currentTarget.style.borderColor = '#3b82f6'}
                            onBlur={e => e.currentTarget.style.borderColor = 'var(--border)'}
                          />
                        ) : field.type === 'image' ? (
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <input
                              type="text"
                              value={data[field.key] || ''}
                              onChange={e => updateField(section.id, field.key, e.target.value)}
                              placeholder={field.placeholder || 'Image URL'}
                              style={{
                                flex: 1, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)',
                                fontSize: 13, fontFamily: 'inherit', boxSizing: 'border-box',
                                background: 'var(--background)', color: 'var(--foreground)',
                              }}
                            />
                            {data[field.key] && (
                              <img src={data[field.key]} alt="" style={{ width: 40, height: 40, borderRadius: 6, objectFit: 'cover', border: '1px solid var(--border)' }} />
                            )}
                          </div>
                        ) : (
                          <input
                            type="text"
                            value={data[field.key] || ''}
                            onChange={e => updateField(section.id, field.key, e.target.value)}
                            placeholder={field.placeholder || ''}
                            style={{
                              width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)',
                              fontSize: 13, fontFamily: 'inherit', boxSizing: 'border-box',
                              background: 'var(--background)', color: 'var(--foreground)',
                              transition: 'border-color 0.15s',
                            }}
                            onFocus={e => e.currentTarget.style.borderColor = '#3b82f6'}
                            onBlur={e => e.currentTarget.style.borderColor = 'var(--border)'}
                          />
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => handleSaveSection(section.id)}
                    style={{
                      marginTop: 14, padding: '7px 16px', borderRadius: 8, border: 'none',
                      background: 'linear-gradient(135deg, #00d4ff, #0099cc)', color: '#000',
                      fontSize: 12, fontWeight: 600, cursor: 'pointer',
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    Apply Changes
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
