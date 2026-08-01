const fs = require('fs');
const path = require('path');

const SITE_DIR = path.resolve(__dirname, '..', '..', 'webfront');
const SCRIPT_TAG = '<script src="http://localhost:3000/vi-track.js" defer></script>';

const files = fs.readdirSync(SITE_DIR).filter(f => {
  if (f.includes('.')) return false;
  try { return fs.statSync(path.join(SITE_DIR, f)).isFile(); } catch { return false; }
});

let injected = 0;
let skipped = 0;
let errors = 0;

for (const file of files) {
  const filePath = path.join(SITE_DIR, file);
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    
    // Skip if already has vi-track
    if (content.includes('vi-track')) { skipped++; continue; }
    
    // Skip if no </body> tag
    if (!content.includes('</body>')) { skipped++; continue; }
    
    // Inject before </body>
    const newContent = content.replace('</body>', SCRIPT_TAG + '\n</body>');
    fs.writeFileSync(filePath, newContent, 'utf8');
    injected++;
  } catch(e) {
    errors++;
  }
}

console.log(`Done! Injected: ${injected}, Skipped: ${skipped}, Errors: ${errors}`);
