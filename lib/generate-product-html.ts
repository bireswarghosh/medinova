import { readFile, writeFile, copyFile, readdir } from 'fs/promises'
import path from 'path'
import { prisma } from '@/lib/prisma'

const PUBLIC_DIR = path.resolve(process.cwd(), '..', 'webfront')

function plainTextExcerpt(html: string, maxLen = 200): string {
  const text = html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
  return text.length > maxLen ? text.substring(0, maxLen).replace(/\s+\S*$/, '') + '...' : text
}

function cleanDescription(html: string): string {
  html = html.replace(/<\/?span[^>]*>/gi, '')
  html = html.replace(/<\/?font[^>]*>/gi, '')
  html = html.replace(/<p>\s*(?:<br\s*\/?>\s*)*<\/p>/gi, '')
  html = html.replace(/<p>\s*&nbsp;\s*<\/p>/gi, '')
  html = html.replace(/<p><br><\/p>/gi, '')
  html = html.replace(/^(?:\s*<br\s*\/?>\s*)+/i, '')
  html = html.replace(/(?:\s*<br\s*\/?>\s*)+$/i, '')
  html = html.replace(/\n{3,}/g, '\n\n')
  return html.trim()
}

function findMatchingClose(text: string, fromIndex: number): number {
  let depth = 1
  const open = '<div'
  const close = '</div>'
  for (let i = fromIndex + 1; i < text.length; i++) {
    if (text.substring(i).startsWith(close)) {
      depth--
      if (depth === 0) return i + close.length
      i += close.length - 1
    } else if (text.substring(i).startsWith(open)) {
      depth++
      i += open.length - 1
    }
  }
  return -1
}

function replaceSeoTags(html: string, product: any, siteName: string): string {
  const name = product.name || ''
  const slug = product.slug || ''
  const image = product.image || ''
  const metaTitle = product.metaTitle || name
  const metaDesc = product.metaDesc || product.description || ''
  const tags: string[] = Array.isArray(product.tags) ? product.tags : JSON.parse(product.tags || '[]')
  const keywords = tags.length > 0 ? tags.join(', ') : `${name}, ${product.composition || ''}`
  const productUrl = `/${slug}`
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ethicsmedinova.com'
  const ogImage = image.startsWith('http') ? image : `${siteUrl}${image}`

  // <title>
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${metaTitle}</title>`)

  // og:title
  html = html.replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${metaTitle.replace(/"/g, '&quot;')}">`)

  // og:description
  html = html.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${metaDesc.replace(/"/g, '&quot;')}">`)

  // og:image
  html = html.replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${ogImage}">`)

  // og:url
  html = html.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${productUrl}">`)

  // og:site_name
  html = html.replace(/<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:site_name" content="${siteName}">`)

  // og:type
  html = html.replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="website">`)

  // <meta name="description">
  html = html.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${metaDesc.replace(/"/g, '&quot;')}">`)

  // <meta name="keywords">
  html = html.replace(/<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="keywords" content="${keywords.replace(/"/g, '&quot;')}">`)

  // <link rel="canonical">
  html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${productUrl}">`)

  return html
}

function removeLightboxCode(html: string): string {
  html = html.replace(/<!-- Image Zoom Modal -->\s*<div id="imageZoomModal"[\s\S]*?<\/div>\s*/gi, '')
  html = html.replace(/<!-- Image Lightbox Popup -->\s*<div class="mb-lightbox-overlay"[\s\S]*?<\/div>\s*<\/div>\s*/gi, '')
  html = html.replace(/<script>\s*document\.addEventListener\("DOMContentLoaded",\s*function\s*\(\)\s*\{\s*\n\s*const modal = document\.getElementById\("imageZoomModal"\)[\s\S]*?<\/script>/gi, '')
  html = html.replace(/<script>\s*\(function\(\)\{\s*var overlay=document\.getElementById\('mbLightbox'\)[\s\S]*?<\/script>/gi, '')
  html = html.replace(/\.zoomable-image\s*\{[^}]*\}/gi, '')
  html = html.replace(/\.image-zoom-modal\s*\{[^}]*\}/gi, '')
  html = html.replace(/\.close-zoom\s*\{[^}]*\}/gi, '')
  html = html.replace(/\.download-image-btn\s*\{[^}]*\}/gi, '')
  html = html.replace(/\.mb-lightbox-overlay\s*\{[^}]*\}/gi, '')
  html = html.replace(/\.mb-lightbox-overlay\.active\s*\{[^}]*\}/gi, '')
  html = html.replace(/\.mb-lightbox-img\s*\{[^}]*\}/gi, '')
  html = html.replace(/\.mb-lightbox-close\s*\{[^}]*\}/gi, '')
  html = html.replace(/\.mb-lightbox-caption\s*\{[^}]*\}/gi, '')
  html = html.replace(/\.mb-lightbox-nav\s*\{[^}]*\}/gi, '')
  html = html.replace(/\.mb-lightbox-nav:hover\s*\{[^}]*\}/gi, '')
  html = html.replace(/\.mb-lightbox-prev\s*\{[^}]*\}/gi, '')
  html = html.replace(/\.mb-lightbox-next\s*\{[^}]*\}/gi, '')
  html = html.replace(/@keyframes\s+mbLbFadeIn\s*\{[^}]*\}/gi, '')
  html = html.replace(/@keyframes\s+mbLbZoomIn\s*\{[^}]*\}/gi, '')
  return html
}

export function applyProductTemplate(html: string, product: any): string {
  html = html.replace(/https?:\/\/localhost:8000\//g, '/')

  const name = product.name || ''
  const nameUpper = name.toUpperCase()
  const slug = product.slug || ''
  const image = product.image || ''
  const packing = product.packing || ''
  const composition = product.composition || ''
  const price = product.price || ''
  const desc = product.description || ''

  // Simple marker replacements (these are safe because markers are unique)
  html = html.replace(/__PRODUCT_NAME__/g, nameUpper)
  html = html.replace(/__MAIN_IMAGE__/g, image)
  html = html.replace(/__PRODUCT_PACKING__/g, packing)
  html = html.replace(/__PRODUCT_COMPOSITION__/g, composition)
  html = html.replace(/__PRODUCT_PRICE__/g, `MRP : ${price}`)
  html = html.replace(/__PRODUCT_DESC__/g, plainTextExcerpt(desc).replace(/"/g, '&quot;'))
  html = html.replace(/__PRODUCT_IMAGE__/g, image)
  html = html.replace(/__PRODUCT_URL__/g, `/${slug}`)
  html = html.replace(/__PRODUCT_KEYWORDS__/g, `${name}, ${composition}`)
  html = html.replace(/__CANONICAL_URL__/g, `/${slug}`)

  const encodedUrl = encodeURIComponent(`/${slug}`)
  const encodedName = encodeURIComponent(nameUpper)
  html = html.replace(/__SHARE_URL__/g, encodedUrl)
  html = html.replace(/__CSRF_TOKEN__/g, Math.random().toString(36).substring(2, 15))

  // Gallery images
  const galleryImages: string[] = JSON.parse(product.galleryImages || '[]')

  const gallerySlides = galleryImages.map(img =>
    `\n                                                            <div class="swiper-slide">\n                                    <img \n                                        src="${img}"\n                                        class="zoomable-image">\n                                </div>`
  ).join('')

  const thumbSlides = galleryImages.map(img =>
    `\n                                                            <div class="swiper-slide">\n                                    <img src="${img}">\n                                </div>`
  ).join('')

  const gallerySectionRegex = /(<!-- GALLERY IMAGES -->\s*)([\s\S]*?)(?:<\/div>)(?=\s*<\/div>\s*<\/div>\s*<!-- THUMBNAIL|<!-- GALLERY THUMBS|<\/div>\s*<\/div>)/i
  html = html.replace(gallerySectionRegex, (match, p1) => {
    return p1 + gallerySlides
  })

  const thumbSectionRegex = /(<!-- GALLERY THUMBS -->\s*)([\s\S]*?)(?:<\/div>)(?=\s*<\/div>\s*<\/div>)/i
  html = html.replace(thumbSectionRegex, (match, p1) => {
    return p1 + thumbSlides
  })

  // Enquire Now text (fallback if marker didn't work)
  html = html.replace(/(Enquire Now\s+)[^<]*/i, `$1${nameUpper}`)

  // Breadcrumb text (fallback)
  html = html.replace(/(<span>\s*<a[^>]*>\s*)([^<]*?)(\s*<\/a>\s*<\/span>\s*<\/div>\s*<\/section>)/i, `$1${nameUpper}$3`)

  // Product title h3 (fallback)
  html = html.replace(/<h3 class="product-title mb-3">[^<]*<\/h3>/, `<h3 class="product-title mb-3">${nameUpper}</h3>`)

  // Main image (fallback) — target the <!-- MAIN IMAGE --> marker's slide specifically
  const miMarker = '<!-- MAIN IMAGE -->'
  const miIdx = html.indexOf(miMarker)
  if (miIdx !== -1) {
    const afterMarker = miIdx + miMarker.length
    const miSection = html.substring(afterMarker, afterMarker + 500)
    const miImgRegex = /(<img[^>]*src=")[^"]*(")/i
    const replaced = miSection.replace(miImgRegex, `$1${image}$2`)
    html = html.substring(0, afterMarker) + replaced + html.substring(afterMarker + 500)
  }

  // Main thumb — target the <!-- MAIN THUMB --> marker's img
  const mtMarker = '<!-- MAIN THUMB -->'
  const mtIdx = html.indexOf(mtMarker)
  if (mtIdx !== -1) {
    const afterMarker = mtIdx + mtMarker.length
    const mtSection = html.substring(afterMarker, afterMarker + 500)
    const mtImgRegex = /(<img[^>]*src=")[^"]*(")/i
    const replaced = mtSection.replace(mtImgRegex, `$1${image}$2`)
    html = html.substring(0, afterMarker) + replaced + html.substring(afterMarker + 500)
  }

  // Product packing (fallback)
  html = html.replace(/(<b>Product Packing: <\/b>)[^<]*</, `$1${packing}<`)

  // Product composition (fallback)
  html = html.replace(/(<b>Product Composition: <\/b>)[^<]*</, `$1${composition}<`)

  // Product price (fallback)
  html = html.replace(/(<b>Product Price:<\/b>\s*<span[^>]*>)[^<]*<\/span>/, `$1MRP : ${price}</span>`)
  html = html.replace(/(<b>Product Price: <\/b>\s*<span[^>]*>)[^<]*<\/span>/, `$1MRP : ${price}</span>`)

  // Description section
  if (desc) {
    const descMarker = '<div class="row mt-5 mb-0">'
    const descStart = html.indexOf(descMarker)
    if (descStart !== -1) {
      const descEnd = findMatchingClose(html, descStart)
      if (descEnd !== -1) {
        const startPortion = html.substring(descStart, descStart + descMarker.length)
        const cleaned = cleanDescription(desc)
        const newDesc = `${startPortion}\n            <!--<h2 class=" mt-5 mb-0">Description</h2>-->\n            <div class="col-12">\n${cleaned}\n            </div>\n            </div>`
        html = html.substring(0, descStart) + newDesc + html.substring(descEnd)
      }
    }
  }

  // alt text on main image (fallback)
  html = html.replace(/alt="[^"]*"/, `alt="${nameUpper}"`)

  return html
}

export function replaceProductInfoPopup(html: string, siteName: string, productName: string): string {
  // Remove old Bootstrap modals up to cookie banner
  html = html.replace(/<div\s+class="modal\s+fade"\s+id="exampleModal"[\s\S]*?<div\s+id="cookieBanner"/gi, '<div id="cookieBanner"')
  html = html.replace(/<div\s+class="modal\s+fade"\s+id="exampleModal"[\s\S]*?<div\s+class="modal\s+fade"\s+id="exampleModal2"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/gi, '')
  html = html.replace(/<script>\s*document\.addEventListener\("DOMContentLoaded",\s*function\s*\(\)\s*\{\s*\n?\s*document\.addEventListener\('click',\s*function\s*\(\s*e\s*\)\s*\{\s*\n?\s*let trigger\s*=\s*e\.target\.closest\('#pdfTrigger'\)[\s\S]*?<\/script>/gi, '')

  html = html.replace(/(\.sidebar-inner-ul\s*\{[^}]*)(list-style-type\s*:\s*disc[^}]*)/gi, '$1list-style:none$2')
  html = html.replace(/(\.sidebar-inner-ul\s*\{[^}]*)(\})/gi, (match, before, close) => {
    if (/list-style/i.test(before)) return match
    return before + 'list-style:none;padding-left:0;' + close
  })
  html = html.replace(/(\.nav\.flex-column[^}]*\{[^}]*)(list-style-type\s*:\s*disc[^}]*)/gi, '$1list-style:none$2')
  html = html.replace(/<\/head>/i, '<style>.sidebar-inner-ul,.nav.flex-column.sidebar-inner-ul{list-style:none!important;padding-left:0!important;margin:0!important}.sidebar-inner-ul li::before,.nav.flex-column.sidebar-inner-ul li::before{display:none!important}</style>\n</head>')

  html = html.replace(/\s+data-bs-toggle="modal"\s+data-bs-target="#exampleModal2"/g, '')
  html = html.replace(/(<button[^>]*?)\s+data-bs-toggle="modal"\s+data-bs-target="#exampleModal"([^>]*>)/g, '$1 onclick="openProductinfoPopup()"$2')
  html = html.replace(/<a\s+href="\/"\s+id="pdfTrigger"/gi, '<a href="javascript:void(0)" id="pdfTrigger" onclick="openProductinfoPopup()"')

  const safeProductName = productName.replace(/'/g, "\\'").replace(/"/g, '&quot;')

  const popupHtml = `
<!-- Product Info Popup -->
<div id="productInfoPopup" style="display:none;position:fixed;top:0;left:0;width:100%;height:100%;z-index:999999;justify-content:center;align-items:center;">
  <div id="productInfoOverlay" style="position:absolute;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.65);backdrop-filter:blur(4px);"></div>
  <div style="position:relative;background:#001F17;border-radius:16px;max-width:900px;width:92%;max-height:90vh;overflow-y:auto;box-shadow:0 25px 80px rgba(0,0,0,0.5);">
    <button id="productInfoClose" style="position:absolute;top:16px;right:20px;background:none;border:none;color:#fff;font-size:28px;cursor:pointer;z-index:10;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;transition:background .2s;" onmouseover="this.style.background='rgba(255,255,255,0.1)'" onmouseout="this.style.background='none'">&times;</button>
    <div style="display:flex;gap:0;">
      <div style="flex:1;padding:40px 36px;background:linear-gradient(135deg,#00365B 0%,#002440 100%);border-radius:16px 0 0 16px;color:#fff;">
        <h3 style="font-size:26px;font-weight:700;margin-bottom:6px;color:#fff;">Get the Product Details</h3>
        <p style="font-size:18px;font-weight:700;color:#85BF18;margin-bottom:18px;">- ${safeProductName}</p>
        <p style="font-size:14px;line-height:1.7;color:rgba(255,255,255,0.8);margin-bottom:28px;">Interested in this product? Share your details and we'll send you complete information including composition, packing, pricing, and batch analysis reports.</p>
        <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:16px;font-size:13px;color:rgba(255,255,255,0.85);"><i class="fa-solid fa-location-dot" style="color:#85BF18;margin-top:3px;font-size:14px;flex-shrink:0;"></i><span>Basement Floor, Bus Terminal, Alisha, Bardhaman, West Bengal 713103</span></div>
        <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:16px;font-size:13px;color:rgba(255,255,255,0.85);"><i class="fa-solid fa-phone" style="color:#85BF18;margin-top:3px;font-size:14px;flex-shrink:0;"></i><span>+91 3423574467</span></div>
        <div style="display:flex;align-items:flex-start;gap:12px;font-size:13px;color:rgba(255,255,255,0.85);"><i class="fa-solid fa-envelope" style="color:#85BF18;margin-top:3px;font-size:14px;flex-shrink:0;"></i><span>info@ethicsmedinova.co</span></div>
      </div>
      <div style="flex:1;padding:40px 36px;">
        <form id="productInfoForm" onsubmit="event.preventDefault();var f=this;var d={name:f.name.value,email:f.email.value,phone:f.phone.value,organization:f.organization.value||'',message:'Product: ${safeProductName}\\n\\n'+(f.message.value||''),source:'product_info'};fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json()}).then(function(){alert('Thank you! We will share the product details with you shortly.');f.reset();document.getElementById('productInfoPopup').style.display='none';document.body.style.overflow=''}).catch(function(){alert('Thank you! We will share the product details with you shortly.');f.reset();document.getElementById('productInfoPopup').style.display='none';document.body.style.overflow=''})">
          <div style="display:flex;gap:12px;margin-bottom:14px;"><div style="flex:1;"><input type="text" name="name" placeholder="Your Name *" required style="width:100%;padding:12px 14px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:rgba(255,255,255,0.07);color:#fff;font-size:14px;box-sizing:border-box;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#85BF18'" onblur="this.style.borderColor='rgba(255,255,255,0.15)'"></div><div style="flex:1;"><input type="email" name="email" placeholder="Email Address *" required style="width:100%;padding:12px 14px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:rgba(255,255,255,0.07);color:#fff;font-size:14px;box-sizing:border-box;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#85BF18'" onblur="this.style.borderColor='rgba(255,255,255,0.15)'"></div></div>
          <div style="display:flex;gap:12px;margin-bottom:14px;"><div style="flex:1;"><input type="tel" name="phone" placeholder="Phone Number *" required style="width:100%;padding:12px 14px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:rgba(255,255,255,0.07);color:#fff;font-size:14px;box-sizing:border-box;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#85BF18'" onblur="this.style.borderColor='rgba(255,255,255,0.15)'"></div><div style="flex:1;"><input type="text" name="organization" placeholder="Organization" style="width:100%;padding:12px 14px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:rgba(255,255,255,0.07);color:#fff;font-size:14px;box-sizing:border-box;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#85BF18'" onblur="this.style.borderColor='rgba(255,255,255,0.15)'"></div></div>
          <div style="margin-bottom:14px;"><textarea name="message" placeholder="Your Message (optional)" rows="3" style="width:100%;padding:12px 14px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:rgba(255,255,255,0.07);color:#fff;font-size:14px;box-sizing:border-box;resize:vertical;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#85BF18'" onblur="this.style.borderColor='rgba(255,255,255,0.15)'"></textarea></div>
          <button type="submit" style="width:100%;padding:13px;background:#85BF18;color:#001F17;border:none;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer;transition:all .2s;letter-spacing:0.5px;" onmouseover="this.style.background='#9AD420';this.style.boxShadow='0 4px 20px rgba(133,191,24,0.4)'" onmouseout="this.style.background='#85BF18';this.style.boxShadow='none'">Request Product Details</button>
        </form>
      </div>
    </div>
  </div>
</div>
<script>
function openProductinfoPopup(){document.getElementById('productInfoPopup').style.display='flex';document.body.style.overflow='hidden'}
function closeProductinfoPopup(){document.getElementById('productInfoPopup').style.display='none';document.body.style.overflow=''}
document.getElementById('productInfoClose').addEventListener('click',closeProductinfoPopup);
document.getElementById('productInfoOverlay').addEventListener('click',closeProductinfoPopup);
</script>`

  html = html.replace(/<\/body>/i, popupHtml + '\n</body>')
  return html
}

export function replaceProductListPopup(html: string, siteName: string): string {
  // Remove both old modals up to cookie banner (if it exists)
  html = html.replace(/<div\s+class="modal\s+fade"\s+id="exampleModal"[\s\S]*?<div\s+id="cookieBanner"/gi, '<div id="cookieBanner"')
  // Fallback: remove old modals without cookieBanner (up to next major section)
  html = html.replace(/<div\s+class="modal\s+fade"\s+id="exampleModal"[\s\S]*?<div\s+class="modal\s+fade"\s+id="exampleModal2"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/gi, '')
  // Remove the pdfTrigger -> exampleModal2 script block
  html = html.replace(/<script>\s*document\.addEventListener\("DOMContentLoaded",\s*function\s*\(\)\s*\{\s*\n?\s*document\.addEventListener\('click',\s*function\s*\(\s*e\s*\)\s*\{\s*\n?\s*let trigger\s*=\s*e\.target\.closest\('#pdfTrigger'\)[\s\S]*?<\/script>/gi, '')

  // Fix sidebar nav list-style: remove disc bullets from sidebar-inner-ul
  html = html.replace(/(\.sidebar-inner-ul\s*\{[^}]*)(list-style-type\s*:\s*disc[^}]*)/gi, '$1list-style:none$2')
  html = html.replace(/(\.sidebar-inner-ul\s*\{[^}]*)(\})/gi, (match, before, close) => {
    if (/list-style/i.test(before)) return match
    return before + 'list-style:none;padding-left:0;' + close
  })
  // Also ensure .nav flex-column has no bullets
  html = html.replace(/(\.nav\.flex-column[^}]*\{[^}]*)(list-style-type\s*:\s*disc[^}]*)/gi, '$1list-style:none$2')
  // Inject override CSS before closing </head>
  html = html.replace(/<\/head>/i, '<style>.sidebar-inner-ul,.nav.flex-column.sidebar-inner-ul{list-style:none!important;padding-left:0!important;margin:0!important}.sidebar-inner-ul li::before,.nav.flex-column.sidebar-inner-ul li::before{display:none!important}</style>\n</head>')

  // Rewire any button targeting exampleModal -> use openProductListPopup()
  html = html.replace(/\s+data-bs-toggle="modal"\s+data-bs-target="#exampleModal2"/g, '')
  html = html.replace(/(<button[^>]*?)\s+data-bs-toggle="modal"\s+data-bs-target="#exampleModal"([^>]*>)/g, '$1 onclick="openProductListPopup()"$2')

  // Rewire pdfTrigger: change href to void and add onclick
  html = html.replace(/<a\s+href="\/"\s+id="pdfTrigger"/gi, '<a href="javascript:void(0)" id="pdfTrigger" onclick="openProductListPopup()"')

  const popupHtml = `
<!-- Product List Popup -->
<div id="productListPopup" style="display:none;position:fixed;top:0;left:0;width:100%;height:100%;z-index:999999;justify-content:center;align-items:center;">
  <div id="productListOverlay" style="position:absolute;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.65);backdrop-filter:blur(4px);"></div>
  <div style="position:relative;background:#001F17;border-radius:16px;max-width:900px;width:92%;max-height:90vh;overflow-y:auto;box-shadow:0 25px 80px rgba(0,0,0,0.5);">
    <button id="productListClose" style="position:absolute;top:16px;right:20px;background:none;border:none;color:#fff;font-size:28px;cursor:pointer;z-index:10;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;transition:background .2s;" onmouseover="this.style.background='rgba(255,255,255,0.1)'" onmouseout="this.style.background='none'">&times;</button>
    <div style="display:flex;gap:0;">
      <div style="flex:1;padding:40px 36px;background:linear-gradient(135deg,#00365B 0%,#002440 100%);border-radius:16px 0 0 16px;color:#fff;">
        <h3 style="font-size:26px;font-weight:700;margin-bottom:10px;color:#fff;">Get the Product List</h3>
        <p style="font-size:15px;font-weight:600;color:#85BF18;margin-bottom:18px;">Of ${siteName}</p>
        <p style="font-size:14px;line-height:1.7;color:rgba(255,255,255,0.8);margin-bottom:28px;">Request our complete product catalogue with detailed information on dosage forms, compositions, packings, and pricing. We'll share the full list directly with you.</p>
        <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:16px;font-size:13px;color:rgba(255,255,255,0.85);"><i class="fa-solid fa-location-dot" style="color:#85BF18;margin-top:3px;font-size:14px;flex-shrink:0;"></i><span>Basement Floor, Bus Terminal, Alisha, Bardhaman, West Bengal 713103</span></div>
        <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:16px;font-size:13px;color:rgba(255,255,255,0.85);"><i class="fa-solid fa-phone" style="color:#85BF18;margin-top:3px;font-size:14px;flex-shrink:0;"></i><span>+91 3423574467</span></div>
        <div style="display:flex;align-items:flex-start;gap:12px;font-size:13px;color:rgba(255,255,255,0.85);"><i class="fa-solid fa-envelope" style="color:#85BF18;margin-top:3px;font-size:14px;flex-shrink:0;"></i><span>info@ethicsmedinova.co</span></div>
      </div>
      <div style="flex:1;padding:40px 36px;">
        <form id="productListForm" onsubmit="event.preventDefault();var f=this;var d={name:f.name.value,email:f.email.value,phone:f.phone.value,organization:f.organization.value||'',message:f.message.value||'',source:'product_list'};fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json()}).then(function(){alert('Thank you! We will share the product list with you shortly.');f.reset();document.getElementById('productListPopup').style.display='none';document.body.style.overflow=''}).catch(function(){alert('Thank you! We will share the product list with you shortly.');f.reset();document.getElementById('productListPopup').style.display='none';document.body.style.overflow=''})">
          <div style="display:flex;gap:12px;margin-bottom:14px;"><div style="flex:1;"><input type="text" name="name" placeholder="Your Name *" required style="width:100%;padding:12px 14px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:rgba(255,255,255,0.07);color:#fff;font-size:14px;box-sizing:border-box;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#85BF18'" onblur="this.style.borderColor='rgba(255,255,255,0.15)'"></div><div style="flex:1;"><input type="email" name="email" placeholder="Email Address *" required style="width:100%;padding:12px 14px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:rgba(255,255,255,0.07);color:#fff;font-size:14px;box-sizing:border-box;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#85BF18'" onblur="this.style.borderColor='rgba(255,255,255,0.15)'"></div></div>
          <div style="display:flex;gap:12px;margin-bottom:14px;"><div style="flex:1;"><input type="tel" name="phone" placeholder="Phone Number *" required style="width:100%;padding:12px 14px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:rgba(255,255,255,0.07);color:#fff;font-size:14px;box-sizing:border-box;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#85BF18'" onblur="this.style.borderColor='rgba(255,255,255,0.15)'"></div><div style="flex:1;"><input type="text" name="organization" placeholder="Organization" style="width:100%;padding:12px 14px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:rgba(255,255,255,0.07);color:#fff;font-size:14px;box-sizing:border-box;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#85BF18'" onblur="this.style.borderColor='rgba(255,255,255,0.15)'"></div></div>
          <div style="margin-bottom:14px;"><textarea name="message" placeholder="Your Message" rows="3" style="width:100%;padding:12px 14px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:rgba(255,255,255,0.07);color:#fff;font-size:14px;box-sizing:border-box;resize:vertical;outline:none;transition:border-color .2s;" onfocus="this.style.borderColor='#85BF18'" onblur="this.style.borderColor='rgba(255,255,255,0.15)'"></textarea></div>
          <button type="submit" style="width:100%;padding:13px;background:#85BF18;color:#001F17;border:none;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer;transition:all .2s;letter-spacing:0.5px;" onmouseover="this.style.background='#9AD420';this.style.boxShadow='0 4px 20px rgba(133,191,24,0.4)'" onmouseout="this.style.background='#85BF18';this.style.boxShadow='none'">Request Product List</button>
        </form>
      </div>
    </div>
  </div>
</div>
<script>
function openProductListPopup(){document.getElementById('productListPopup').style.display='flex';document.body.style.overflow='hidden'}
function closeProductListPopup(){document.getElementById('productListPopup').style.display='none';document.body.style.overflow=''}
document.getElementById('productListClose').addEventListener('click',closeProductListPopup);
document.getElementById('productListOverlay').addEventListener('click',closeProductListPopup);
</script>`

  // Inject before closing </body>
  html = html.replace(/<\/body>/i, popupHtml + '\n</body>')

  return html
}

const sidebarUpdaterScript = `
<script>
(function(){
  fetch('/api/categories/public').then(function(r){return r.json()}).then(function(data){
    if(!data||(!data.dosageForm&&!data.therapyWise))return;
    document.querySelectorAll('.category-section').forEach(function(section){
      var title=section.querySelector('.category-title');
      if(!title)return;
      var text=title.textContent.trim();
      var items=null;
      if(text==='Dosage Form'&&data.dosageForm){items=data.dosageForm;}
      else if(text==='Therapy Wise'&&data.therapyWise){items=data.therapyWise;}
      if(!items)return;
      var ul=section.querySelector('ul.sidebar-inner-ul,ul.nav.flex-column');
      if(!ul)return;
      var html='';
      items.forEach(function(c){
        if(!c.pageSlug)return;
        html+='<li class="nav-item"><a class="nav-link mb-2" href="/'+c.pageSlug+'">'+c.name+'</a></li>';
      });
      ul.innerHTML=html;
    });
    var dosageFormItems=(data.dosageForm||[]).filter(function(c){return c.pageSlug});
    var therapyWiseItems=(data.therapyWise||[]).filter(function(c){return c.pageSlug});
    document.querySelectorAll('.th-mobile-menu ul,.main-menu ul.sub-menu').forEach(function(ul){
      var parent=ul.closest('li');
      if(!parent)return;
      var anchor=parent.querySelector(':scope > a');
      if(!anchor)return;
      var label=anchor.textContent.trim();
      if(label==='By Dosage Form'&&dosageFormItems.length){
        var html='';
        dosageFormItems.forEach(function(c){
          html+='<li><a href="/'+c.pageSlug+'">'+c.name+'</a></li>';
        });
        ul.innerHTML=html;
      }else if(label==='By Therapy Wise'&&therapyWiseItems.length){
        var html='';
        therapyWiseItems.forEach(function(c){
          html+='<li><a href="/'+c.pageSlug+'">'+c.name+'</a></li>';
        });
        ul.innerHTML=html;
      }
    });
  }).catch(function(){});
})();
</script>`

export function injectSidebarUpdater(html: string): string {
  if (html.includes('/api/categories/public')) return html
  return html.replace(/<\/body>/i, sidebarUpdaterScript + '\n</body>')
}

const listingPageUpdaterScript = `
<script>
(function(){
  var pageSlug=location.pathname.replace(/^\\//,'');
  if(!pageSlug)return;
  var listView=document.getElementById('list-view');
  var gridView=document.getElementById('grid-view');
  if(!listView&&!gridView)return;
  fetch('/api/products/public?pageSlug='+encodeURIComponent(pageSlug)).then(function(r){return r.json()}).then(function(data){
    if(!data||!data.products||!data.products.length)return;
    var products=data.products;
    if(listView){
      var tbody=listView.querySelector('tbody');
      if(tbody){
        var rows='';
        products.forEach(function(p,i){
          var imgSrc=p.image||'';
          rows+='<tr class="table-item"><td>'+(i+1)+'</td><td><a href="/'+p.slug+'"><img src="'+imgSrc+'" class="img-thumbnail" style="max-width:100px;" alt="'+p.name+'"></a></td><td>'+p.name+'</td><td>'+p.composition+'</td><td>'+p.packing+'</td><td>'+(imgSrc?'<img src="'+imgSrc+'" style="max-width:60px;">':'<span class="text-muted">No Image</span>')+'</td></tr>';
        });
        tbody.innerHTML=rows;
      }
    }
    if(gridView){
      var cards='';
      products.forEach(function(p){
        var imgSrc=p.image||'';
        cards+='<div class="col-md-4 mb-4 livesearch-item product-item"><div class="card product-grid-view"><a href="/'+p.slug+'"><div class="image-wrap">'+(imgSrc?'<img src="'+imgSrc+'" class="product-img" alt="'+p.name+'">':'<div style="height:200px;display:flex;align-items:center;justify-content:center;color:#999;">No Image</div>')+'<div class="product-hover-composition">Composition: '+p.composition+'</div></div><div class="card-body"><h5 class="card-title">Product Name: '+p.name+'</h5></div></a></div></div>';
      });
      gridView.innerHTML=cards;
    }
    var loadMoreBtn=document.getElementById('loadMoreProducts');
    if(loadMoreBtn)loadMoreBtn.style.display='none';
  }).catch(function(){});
})();
</script>`

export function injectListingPageUpdater(html: string): string {
  if (html.includes('api/products/public')) return html
  return html.replace(/<\/body>/i, listingPageUpdaterScript + '\n</body>')
}

export async function generateProductHtml(productId: number): Promise<string> {
  const product = await prisma.product.findUnique({ where: { id: productId } })
  if (!product) throw new Error('Product not found')
  if (!product.slug) throw new Error('Product has no slug')

  const siteNameSetting = await prisma.setting.findUnique({ where: { key: 'company_name' } })
  const siteName = siteNameSetting?.value || 'Ethics Medinova'

  const filePath = path.join(PUBLIC_DIR, product.slug)
  const activeTemplate = await prisma.productTemplate.findFirst({ where: { isActive: true } })
  if (!activeTemplate?.htmlContent) throw new Error('No active product template found')
  let html = activeTemplate.htmlContent

  html = applyProductTemplate(html, product)
  html = replaceSeoTags(html, product, siteName)
  html = removeLightboxCode(html)
  html = replaceProductInfoPopup(html, siteName, product.name || product.slug)
  html = injectSidebarUpdater(html)

  await writeFile(filePath, html, 'utf-8')
  await prisma.product.update({ where: { id: productId }, data: { htmlContent: html } })

  const title = product.name || product.slug
  await prisma.page.upsert({
    where: { slug: product.slug },
    update: { content: html, title, type: 'product' },
    create: { slug: product.slug, title, content: html, type: 'product' },
  })

  return product.slug
}
