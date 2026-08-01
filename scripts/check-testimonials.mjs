import { readFileSync } from 'fs'
const html = readFileSync('scripts/homepage-raw.html', 'utf8')
const blogEnd = html.indexOf('</section>', html.indexOf('cardStacking')) + '</section>'.length
const afterBlog = html.substring(blogEnd)

// Find the testimonials wrapper div
const divMatch = afterBlog.match(/<div\s+class="relative\s+after:content-/)
if (divMatch) {
  console.log('Found testimonials div at pos:', divMatch.index)
  // Count balanced divs
  let depth = 0
  let pos = 0
  const re = /<\/?div\b[^>]*>/gi
  let m
  let closePos = -1
  while ((m = re.exec(afterBlog)) !== null) {
    if (m[0].startsWith('</')) {
      depth--
      if (depth === 0) { closePos = m.index + m[0].length; break }
    } else {
      depth++
    }
  }
  console.log('Closing div at pos:', closePos)
  if (closePos > 0) {
    const content = afterBlog.substring(divMatch.index, closePos)
    console.log('Extracted length:', content.length)
    console.log('Ends with:', content.substring(content.length-100))
    // Check what comes after
    console.log('\nAfter testimonial div:')
    console.log(afterBlog.substring(closePos, closePos + 200))
  }
}
