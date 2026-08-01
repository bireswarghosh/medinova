import { readFileSync } from 'fs'
const html = readFileSync('scripts/homepage-raw.html', 'utf8')

// Find page-content div boundaries
const pcStart = html.indexOf('<div class="page-content">')
if (pcStart === -1) { console.log('page-content not found'); process.exit() }

let depth = 0
let foundStart = false
const re = /<(\/?div)(?:\s[^>]*)?>/gi
let m
let pcEnd = -1

while ((m = re.exec(html)) !== null) {
  if (m.index === pcStart) { foundStart = true }
  if (!foundStart) continue
  
  if (m[1].startsWith('/')) {
    depth--
    if (depth === 0) {
      pcEnd = m.index + m[0].length
      break
    }
  } else {
    depth++
  }
}

console.log('page-content start:', pcStart)
console.log('page-content end:', pcEnd)
console.log('page-content length:', pcEnd - pcStart)

// What's before page-content (head, header, etc.)
const before = html.substring(0, pcStart)
console.log('\nBefore page-content:', before.length, 'chars')
console.log('Last 200 chars:', before.substring(before.length - 200))

// What's after page-content (scripts, footer, etc.)
const after = html.substring(pcEnd)
console.log('\nAfter page-content:', after.length, 'chars')
console.log('First 300 chars:', after.substring(0, 300))

// Check if header is included in before
if (before.includes('<header')) console.log('Header is in the "before" part')

// Total
console.log('\nTotal HTML:', html.length)
console.log('before + content + after:', before.length + (pcEnd-pcStart) + after.length)
