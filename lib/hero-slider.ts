export interface SlideData {
  id: string
  bgImage: string
  bgColor: string
  subtitle: string
  heading: string
  description: string
  buttonText: string
  buttonLink: string
  rightImage: string
  stat1Value: string
  stat1Label: string
  stat2Value: string
  stat2Label: string
  videoUrl: string
  isActive: boolean
}

function makeId(): string {
  return Math.random().toString(36).substring(2, 9)
}

export function parseSlidesFromHtml(html: string): SlideData[] {
  const slides: SlideData[] = []
  const slideRe = /<div\s+class="swiper-slide">[\s\S]*?<div\s+class="swiper-slide">/gi
  const slideMatches: string[] = html.match(slideRe) || []

  if (slideMatches.length === 0 && html.includes('swiper-slide')) {
    const singleRe = /<div\s+class="swiper-slide">([\s\S]*?)<\/div>\s*<\/div>/i
    const m = html.match(singleRe)
    if (m) {
      slideMatches.push(m[0])
    }
  }

  const texts = slideMatches.length > 0 ? slideMatches : [html]

  for (const slideHtml of texts) {
    const bgImage = slideHtml.match(/<img\s+src="([^"]*)"[^>]*style="[^"]*object-fit:cover[^"]*"/)?.[1] || ''
    const subtitle = slideHtml.match(/<span[^>]*style="[^"]*padding:8px 20px[^"]*">([\s\S]*?)<\/span>/)?.[1]?.trim() || ''
    const heading = slideHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]?.trim() || ''
    const description = slideHtml.match(/<p[^>]*style="[^"]*font-size:16px[^"]*">([\s\S]*?)<\/p>/)?.[1]?.trim() || ''
    const buttonText = slideHtml.match(/<a\s+href="[^"]*" style="[^"]*background:#85BF18[^"]*">([\s\S]*?)<svg/)?.[1]?.trim() || ''
    const buttonLink = slideHtml.match(/<a\s+href="([^"]*)" style="[^"]*background:#85BF18[^"]*"/)?.[1] || ''
    const rightImage = slideHtml.match(/<img[^>]*style="[^"]*max-width:100%;height:auto;border-radius:8px[^"]*" src="([^"]*)"/)?.[1] || ''
    const bgColorMatch = slideHtml.match(/style="position:relative;min-height:600px;display:flex;align-items:center;overflow:hidden;([^"]*)"/)
    const bgColor = bgColorMatch?.[1] || ''
    const statRe = />(\d[\d+.KMk]*)\s*<\/div>\s*<div[^>]*>([^<]+)<\/div>/g
    const stats: { value: string; label: string }[] = []
    let sm
    while ((sm = statRe.exec(slideHtml)) !== null) {
      stats.push({ value: sm[1].trim(), label: sm[2].trim() })
    }
    const stat1Value = stats[0]?.value || ''
    const stat1Label = stats[0]?.label || ''
    const stat2Value = stats[1]?.value || ''
    const stat2Label = stats[1]?.label || ''
    const videoMatch = slideHtml.match(/onclick="openVideo\('([^']*)'\)"/)
    const videoUrl = videoMatch?.[1] || ''

    slides.push({
      id: makeId(),
      bgImage,
      bgColor,
      subtitle,
      heading,
      description,
      buttonText,
      buttonLink,
      rightImage,
      stat1Value,
      stat1Label,
      stat2Value,
      stat2Label,
      videoUrl,
      isActive: true,
    })
  }
  return slides
}

export function generateHeroHtml(slides: SlideData[]): string {
  const activeSlides = slides.filter(s => s.isActive)
  if (activeSlides.length === 0) {
    return '<section class="hero-slider-active-1"><div class="swiper heroSwiper"><div class="swiper-wrapper"></div></div></section>'
  }

  const slideHtml = activeSlides.map(slide => {
    const bgStyle = slide.bgColor || 'background:linear-gradient(135deg,#0d1b2a 0%,#1b2838 40%,#1a237e 100%);'

    const bgImageHtml = slide.bgImage
      ? `\n                    <img src="${slide.bgImage}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.4;">`
      : ''

    const buttonHtml = slide.buttonText
      ? `\n                                    <a href="${slide.buttonLink}" style="display:inline-flex;align-items:center;gap:8px;padding:14px 28px;background:#85BF18;color:#001F17;border-radius:6px;font-weight:600;text-decoration:none;font-size:15px;transition:all 0.3s;">
                                        ${slide.buttonText}
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                                    </a>`
      : ''

    const buttonsHtml = buttonHtml

    const rightImageHtml = slide.rightImage
      ? `\n                            <div style="flex:0 0 auto;max-width:40%;min-width:250px;text-align:center;">
                                <img src="${slide.rightImage}" alt="" style="max-width:100%;height:auto;border-radius:8px;">
                            </div>`
      : ''

    const stat1Html = slide.stat1Value
      ? `\n                                    <div>
                                        <div style="font-size:32px;font-weight:700;color:#fff;line-height:1;">${slide.stat1Value}</div>
                                        <div style="color:rgba(255,255,255,0.6);font-size:13px;margin-top:4px;">${slide.stat1Label}</div>
                                    </div>`
      : ''

    const stat2Html = slide.stat2Value
      ? `\n                                    <div>
                                        <div style="font-size:32px;font-weight:700;color:#85BF18;line-height:1;">${slide.stat2Value}</div>
                                        <div style="color:rgba(255,255,255,0.6);font-size:13px;margin-top:4px;">${slide.stat2Label}</div>
                                    </div>`
      : ''

    const statsHtml = [stat1Html, stat2Html].filter(Boolean).join('\n')
    const statsSection = statsHtml
      ? `\n                                <div style="display:flex;gap:30px;margin-top:40px;padding-top:20px;border-top:1px solid rgba(255,255,255,0.1);">${statsHtml}
                                </div>`
      : ''

    return `            <div class="swiper-slide">
                <div style="position:relative;min-height:600px;display:flex;align-items:center;overflow:hidden;${bgStyle}">${bgImageHtml}
                    <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,0.65) 0%,rgba(0,0,0,0.2) 100%);"></div>
                    <div class="container" style="position:relative;z-index:2;width:100%;padding:80px 15px;">
                        <div style="display:flex;align-items:center;gap:40px;flex-wrap:wrap;">
                            <div style="flex:1;min-width:300px;">
                                <span style="display:inline-block;padding:8px 20px;border-radius:6px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.1);color:#fff;font-size:14px;font-weight:500;margin-bottom:20px;letter-spacing:0.5px;">
                                    ${slide.subtitle}
                                </span>
                                <h1 style="font-size:clamp(32px,4vw,52px);font-weight:700;color:#fff;line-height:1.15;margin:0 0 16px 0;">
                                    ${slide.heading}
                                </h1>
                                <p style="font-size:16px;color:rgba(255,255,255,0.8);margin:0 0 28px 0;max-width:520px;line-height:1.6;">
                                    ${slide.description}
                                </p>
                                <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">${buttonsHtml}
                                </div>${statsSection}
                            </div>${rightImageHtml}
                        </div>
                    </div>
                </div>
            </div>`
  }).join('\n')

  return `<section class="hero-slider-active-1" style="position:relative;">
    <div class="swiper heroSwiper">
        <div class="swiper-wrapper">
${slideHtml}
        </div>
    </div>
</section>`
}
