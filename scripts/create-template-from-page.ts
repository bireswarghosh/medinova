import { readFileSync, writeFileSync } from 'fs'
import path from 'path'

const HTML_PATH = path.resolve(process.cwd(), '..', 'arpod-cv-dry-syp-source.html')
const OUTPUT_PATH = path.resolve(process.cwd(), '..', 'new-template.html')

function createTemplate(html: string): string {
  // Replace product-specific content with markers

  // 1. Title
  html = html.replace(/<title>ARPOD-CV DRY SYP<\/title>/, '<title>__PRODUCT_NAME__</title>')

  // 2. og:title
  html = html.replace(
    /<meta property="og:title" content="ARPOD-CV DRY SYP">/,
    '<meta property="og:title" content="__PRODUCT_NAME__">'
  )

  // 3. og:description (plain text excerpt)
  html = html.replace(
    /<meta property="og:description" content="[^"]*">/,
    '<meta property="og:description" content="__PRODUCT_DESC__">'
  )

  // 4. og:image
  html = html.replace(
    /<meta property="og:image" content="\/Products\/product_1771584148\.jpg">/,
    '<meta property="og:image" content="__PRODUCT_IMAGE__">'
  )

  // 5. og:url
  html = html.replace(
    /<meta property="og:url" content="\/arpod-cv-dry-syp">/,
    '<meta property="og:url" content="__PRODUCT_URL__">'
  )

  // 6. meta description
  html = html.replace(
    /<meta name="description" content="[^"]*" \/>/,
    '<meta name="description" content="__PRODUCT_DESC__" />'
  )

  // 7. meta keywords
  html = html.replace(
    /<meta name="keywords" content="[^"]*" \/>/,
    '<meta name="keywords" content="__PRODUCT_KEYWORDS__" />'
  )

  // 8. canonical
  html = html.replace(
    /<link rel="canonical" href="\/arpod-cv-dry-syp">/,
    '<link rel="canonical" href="__CANONICAL_URL__">'
  )

  // 9. Mobile logo alt
  html = html.replace(
    /alt="ARPOD-CV DRY SYP">/,
    'alt="__PRODUCT_NAME__">'
  )

  // 10. Breadcrumb product name
  html = html.replace(
    /<a style="color: #333; text-decoration: none; font-weight: 600;">\s*ARPOD-CV DRY SYP\s*<\/a>/,
    '<a style="color: #333; text-decoration: none; font-weight: 600;">\n                 __PRODUCT_NAME__</a>'
  )

  // 11. Product title h3
  html = html.replace(
    /<h3 class="product-title mb-3">ARPOD-CV DRY SYP<\/h3>/,
    '<h3 class="product-title mb-3">__PRODUCT_NAME__</h3>'
  )

  // 12. Product packing
  html = html.replace(
    /<b>Product Packing: <\/b>30ml/,
    '<b>Product Packing: </b>__PRODUCT_PACKING__'
  )

  // 13. Product composition
  html = html.replace(
    /<b>Product Composition: <\/b>Cefpodoxime 50mg \+ Potassium Clavulanate31\.25mg   Dry Syrup  With Monocarton/,
    '<b>Product Composition: </b>__PRODUCT_COMPOSITION__'
  )

  // 14. Product price
  html = html.replace(
    /<span class="price-sale">MRP : <\/span>/,
    '<span class="price-sale">__PRODUCT_PRICE__</span>'
  )
  // The price fallback pattern from applyProductTemplate expects format "MRP : ..."
  // So we need to keep the structure for the fallback

  // 15. Enquire Now button text
  html = html.replace(
    /Enquire Now ARPOD-CV DRY SYP/,
    'Enquire Now __PRODUCT_NAME__'
  )

  // 16. Facebook share URL
  html = html.replace(
    /https:\/\/www\.facebook\.com\/sharer\/sharer\.php\?u=%2Farpod-cv-dry-syp/,
    'https://www.facebook.com/sharer/sharer.php?u=__SHARE_URL__'
  )

  // 17. Twitter share URL
  html = html.replace(
    /https:\/\/twitter\.com\/intent\/tweet\?url=%2Farpod-cv-dry-syp&text=ARPOD-CV DRY SYP/,
    'https://twitter.com/intent/tweet?url=__SHARE_URL__&text=__PRODUCT_NAME__'
  )

  // 18. WhatsApp share URL
  html = html.replace(
    /text=ARPOD-CV DRY SYP%20%2Farpod-cv-dry-syp/,
    'text=__PRODUCT_NAME__%20__SHARE_URL__'
  )

  // 19. Main image (swiper slide)
  html = html.replace(
    /src="\/Products\/product_1771584148\.jpg"\s+class="zoomable-image"\s+alt="ARPOD-CV DRY SYP"/,
    'src="__MAIN_IMAGE__"\n                                class="zoomable-image"\n                                alt="__PRODUCT_NAME__"'
  )

  // 20. Thumbnail main thumb
  html = html.replace(
    /<img src="\/Products\/product_1769777144\.jpg">/,
    '<img src="__MAIN_IMAGE__">'
  )

  // 21. CSRF token in forms
  html = html.replace(
    /<input type="hidden" name="_token" value="[a-z0-9]+" autocomplete="off">/g,
    '<input type="hidden" name="_token" value="__CSRF_TOKEN__" autocomplete="off">'
  )

  // 22. The description section - preserve the desc marker structure
  // The applyProductTemplate function handles desc replacement via the descMarker
  // So the desc HTML inside the marker div just needs to be placeholder content

  return html
}

const html = readFileSync(HTML_PATH, 'utf-8')
const result = createTemplate(html)
writeFileSync(OUTPUT_PATH, result, 'utf-8')
console.log(`Template created at ${OUTPUT_PATH}`)
console.log(`Size: ${result.length} bytes`)

// Verify markers are present
const markers = [
  '__PRODUCT_NAME__', '__MAIN_IMAGE__', '__PRODUCT_PACKING__',
  '__PRODUCT_COMPOSITION__', '__PRODUCT_PRICE__', '__PRODUCT_DESC__',
  '__PRODUCT_IMAGE__', '__PRODUCT_URL__', '__PRODUCT_KEYWORDS__',
  '__CANONICAL_URL__', '__SHARE_URL__', '__CSRF_TOKEN__'
]
for (const m of markers) {
  const count = (result.match(new RegExp(m.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), 'g')) || []).length
  console.log(`  ${m}: ${count} occurrence(s)`)
}
