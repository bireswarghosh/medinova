import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  let c = career.content;
  
  // 1. Fix ALL localhost:3000 references
  const localhostCount = (c.match(/http:\/\/localhost:3000/g) || []).length;
  console.log('localhost:3000 occurrences:', localhostCount);
  c = c.replaceAll('http://localhost:3000', '');
  console.log('After fix:', c.includes('http://localhost:3000') ? 'FAIL' : 'OK');
  
  // 2. Fix vi-track.js path (now should be //vi-track.js since we removed http://localhost:3000)
  c = c.replaceAll('"//vi-track.js"', '"/vi-track.js"');
  c = c.replaceAll("'//vi-track.js'", "'/vi-track.js'");
  
  // 3. Add city and cv to form JS
  // The form JS currently uses contact-style data without city/cv
  // Replace the JS handler to include cv upload logic
  const oldScriptMatch = c.match(/<script>\s*document\.getElementById\('contactForm'\)[\s\S]*?<\/script>/);
  if (oldScriptMatch) {
    const oldScript = oldScriptMatch[0];
    
    // Check if it already has city/cv handling
    if (!oldScript.includes('cvUrl') && !oldScript.includes('inputCv')) {
      // Add cv upload support
      const newScript = oldScript
        // Add city to data
        .replace(
          "phone: f.phone.value,",
          "phone: f.phone.value,\n    city: f.city?.value || '',"
        )
        // Add cvUrl to data after formData creation
        .replace(
          "body: JSON.stringify(data)",
          "body: JSON.stringify(data)"
        );
      
      // Replace the fetch call with CV-aware version
      const fetchWithCv = newScript.replace(
        /fetch\('\/api\/enquiries',[\s\S]*?\}\);/,
        `(function() {
          var cvFile = f.cv?.files?.[0];
          var doSubmit = function(cvUrl) {
            if (cvUrl) data.cvUrl = cvUrl;
            fetch('/api/enquiries', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(data)
            }).then(function(r) {
              if (!r.ok) throw new Error('Server error');
              return r.json();
            }).then(function() {
              msgDiv.style.display = 'block';
              msgDiv.style.background = '#f0fff4';
              msgDiv.style.color = '#1a7d3a';
              msgDiv.innerHTML = '<strong>Thank you!</strong> We have received your application and will get back to you shortly.';
              f.reset();
              btn.disabled = false;
              btn.innerHTML = 'Submit Application <span class="right-icon"><i class="fas fa-arrow-right"></i></span>';
            }).catch(function() {
              msgDiv.style.display = 'block';
              msgDiv.style.background = '#fff0f0';
              msgDiv.style.color = '#d33';
              msgDiv.textContent = 'Something went wrong. Please try again or email us directly.';
              btn.disabled = false;
              btn.innerHTML = 'Submit Application <span class="right-icon"><i class="fas fa-arrow-right"></i></span>';
            });
          };
          if (cvFile) {
            var fd = new FormData();
            fd.append('file', cvFile);
            fetch('/api/upload', { method: 'POST', body: fd })
              .then(function(r) { return r.json(); })
              .then(function(res) { doSubmit(res.url || ''); })
              .catch(function() { doSubmit(''); });
          } else {
            doSubmit('');
          }
        })();`
      );
      
      c = c.replace(oldScript, fetchWithCv);
      console.log('Form JS updated with CV upload support');
    }
  }
  
  // 4. Verify form fields
  const hasCity = c.includes('inputCity');
  const hasCv = c.includes('inputCv');
  const hasCityLabel = c.includes('>City<');
  const hasCvLabel = c.includes('Upload CV');
  console.log('City field:', hasCity && hasCityLabel ? 'OK' : 'MISSING');
  console.log('CV field:', hasCv && hasCvLabel ? 'OK' : 'MISSING');
  
  // 5. Verify form source
  console.log('Form source:', c.includes('career-website') ? 'OK' : 'WRONG');
  
  // 6. Check for any remaining issues
  const checks = [
    ['Join Our Growing Team', 'Section heading'],
    ['Explore career opportunities', 'Section text'],
    ['Talk to our HR team', 'HR team text'],
    ['Great workplace rated by employees', 'Rating text'],
    ['Apply Now', 'Form heading'],
    ['Submit your details', 'Form subtitle'],
    ['Submit Application', 'Submit button'],
    ['careers@ethicsmedinova.com', 'Career email'],
    ['Working Hours', 'Working hours card'],
    ['Location', 'Location card'],
  ];
  
  for (const [text, label] of checks) {
    console.log(`${label}: ${c.includes(text) ? 'OK' : 'MISSING'}`);
  }
  
  await p.page.update({where:{slug:'career'},data:{content: c}});
  console.log('\nAll fixes applied');
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
