const fs = require('fs');
const path = require('path');

const SITE_DIR = path.resolve(__dirname, '..', '..', 'webfront');

// Use a simpler anchor: find the old click handler by its distinctive 'var pl=' pattern
// which only exists in the OLD handler (intercepts all card clicks)
// The new handler uses 'var imgEl=' and 'var wrap=' instead

function processFile(content) {
  // Find the old handler block: starts with document.addEventListener('click',function(e){
  // and contains 'var pl=' or 'var link=' patterns that intercept card navigation
  // Replace just that block
  
  const marker = "document.addEventListener('click',function(e){";
  
  // Find ALL occurrences of this marker
  let searchFrom = 0;
  let handlers = [];
  
  while (true) {
    const idx = content.indexOf(marker, searchFrom);
    if (idx === -1) break;
    handlers.push(idx);
    searchFrom = idx + 1;
  }
  
  let modified = content;
  let replaced = false;
  
  for (const startIdx of handlers) {
    // Extract the handler text (up to the matching closing })
    // Look for the pattern that ends the handler: the closing });
    // We need to find the right closing - it's the one after the click handler body
    
    let depth = 0;
    let inString = false;
    let stringChar = '';
    let endIdx = -1;
    
    for (let i = startIdx; i < content.length && i < startIdx + 3000; i++) {
      const ch = content[i];
      if (inString) {
        if (ch === stringChar && content[i-1] !== '\\') inString = false;
      } else {
        if (ch === "'" || ch === '"') { inString = true; stringChar = ch; }
        else if (ch === '{') depth++;
        else if (ch === '}') {
          depth--;
          if (depth === 0) { endIdx = i; break; }
        }
      }
    }
    
    if (endIdx === -1) continue;
    
    const handlerText = content.substring(startIdx, endIdx + 1);
    
    // Check if this is the OLD handler (has 'var pl=' or 'var link=' intercepting all cards)
    // The old handler intercepts navigation. The new one doesn't.
    if (handlerText.includes('var pl=') || handlerText.includes('var link=e.target.closest')) {
      // Replace with new handler that only catches image clicks
      const newHandler = `document.addEventListener('click',function(e){
            var imgEl=e.target.closest('img.product-img, img.img-thumbnail');
            if(imgEl){
                e.preventDefault();e.stopPropagation();
                collectImages();
                var src=imgEl.getAttribute('src');
                var idx=sources.indexOf(src);
                openLightbox(src,imgEl.getAttribute('alt')||'',idx>=0?idx:0);
                return;
            }
            var wrap=e.target.closest('.image-wrap, .card-img-top, .product-image');
            if(wrap){
                e.preventDefault();e.stopPropagation();
                collectImages();
                var wi=wrap.querySelector('img');
                if(wi){
                    var wsrc=wi.getAttribute('src');
                    var widx=sources.indexOf(wsrc);
                    openLightbox(wsrc,wi.getAttribute('alt')||'',widx>=0?widx:0);
                }
                return;
            }
            var tableLink=e.target.closest('#list-view td a[href], table td a[href]');
            if(tableLink){
                var ti=tableLink.querySelector('img.img-thumbnail');
                if(ti){
                    e.preventDefault();e.stopPropagation();
                    collectImages();
                    var tsrc=ti.getAttribute('src');
                    var tidx=sources.indexOf(tsrc);
                    openLightbox(tsrc,ti.getAttribute('alt')||'',tidx>=0?tidx:0);
                    return;
                }
            }
        });`;
      
      modified = modified.substring(0, startIdx) + newHandler + modified.substring(endIdx + 1);
      replaced = true;
      break; // Only replace the first matching handler per file
    }
  }
  
  return { content: modified, replaced };
}

const files = fs.readdirSync(SITE_DIR).filter(f => {
  if (f.includes('.')) return false;
  try { return fs.statSync(path.join(SITE_DIR, f)).isFile(); } catch { return false; }
});

let updated = 0;
let skipped = 0;
let noLightbox = 0;
let errors = 0;

for (const file of files) {
  const filePath = path.join(SITE_DIR, file);
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    if (!content.includes('mb-lightbox-overlay')) { noLightbox++; continue; }
    
    const result = processFile(content);
    if (result.replaced) {
      fs.writeFileSync(filePath, result.content, 'utf8');
      updated++;
    } else {
      skipped++;
    }
  } catch(e) {
    errors++;
    if (errors <= 3) console.log('Error in ' + file + ': ' + e.message);
  }
}

console.log(`Done! Updated: ${updated}, Skipped (already ok): ${noLightbox + skipped}, Errors: ${errors}`);
console.log(`Total lightbox files: ${files.length - noLightbox}`);
