import { readFileSync } from 'fs'
const html = readFileSync('scripts/homepage-raw.html', 'utf8')
const blogEnd = html.indexOf('</section>', html.indexOf('cardStacking')) + '</section>'.length
const afterBlog = html.substring(blogEnd)

console.log('After blog (first 300 chars):')
console.log(afterBlog.substring(0, 300))
console.log('---')

// Find all divs and their positions
const re = /<(\/?div)(?:\s[^>]*)?>/gi
let match
let divs = []
while ((match = re.exec(afterBlog)) !== null) {
  divs.push({ tag: match[0], opening: !match[1].startsWith('/'), index: match.index })
}

console.log('First 20 div tags:')
for (let i = 0; i < Math.min(20, divs.length); i++) {
  const d = divs[i]
  console.log(`  ${d.index}: ${d.tag.substring(0, 60)} (${d.opening ? 'open' : 'close'})`)
}

// Find the target div
const target = afterBlog.match(/<div\s+class="relative\s+after:content-[^"]*"/)
if (target) {
  console.log(`\nTarget div at index: ${target.index}`)
  // Count balanced depth after target
  let depth = 0
  let foundStart = false
  for (const d of divs) {
    if (d.index === target.index) { foundStart = true }
    if (!foundStart) continue
    if (d.opening) {
      depth++
      console.log(`  +1 at ${d.index}: ${d.tag.substring(0, 60)} => depth=${depth}`)
    } else {
      depth--
      console.log(`  -1 at ${d.index}: ${d.tag.substring(0, 60)} => depth=${depth}`)
      if (depth === 0) {
        console.log(`\nFound matching close at ${d.index}, content length: ${d.index + d.tag.length - target.index}`)
        break
      }
    }
  }
}
