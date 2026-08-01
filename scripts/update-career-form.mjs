import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
try {
  const page = await prisma.page.findFirst({ where: { slug: 'career' }, orderBy: { id: 'desc' } });
  if (!page) { console.log('Career page not found'); process.exit(1); }

  let content = page.content;

  // 1. Add file input after the message textarea
  const msgEnd = '<div class="col-sm-12 m-b30"><div class="form-floating floating-underline input-light"><textarea name="message" class="form-control" id="inputMessage" rows="5" placeholder="Tell us about yourself"></textarea><label for="inputMessage">Tell us about yourself</label></div></div>';
  const cvInput = '<div class="col-sm-12 m-b20"><div class="form-floating floating-underline input-light"><input type="file" class="form-control" id="inputCv" name="cv" accept=".pdf,.doc,.docx" style="padding-top:1.2rem;padding-bottom:0.4rem;height:auto"/><label for="inputCv">Upload CV (PDF, DOC, DOCX)</label></div></div>';

  if (content.includes(cvInput)) {
    console.log('CV input already present');
  } else {
    content = content.replace(msgEnd, msgEnd + '\n' + cvInput);
    console.log('Added CV file input');
  }

  // 2. Update the submit button text
  const oldBtn = 'Submit Application <span class="right-icon"><i class="fas fa-arrow-right"></i></span>';
  const newBtn = 'Submit Application <span class="right-icon"><i class="fas fa-arrow-right"></i></span>';
  // Button text stays the same, no change needed

  // 3. Replace the entire script section
  const oldScript = content.substring(
    content.lastIndexOf('<script>'),
    content.lastIndexOf('</script>') + '</script>'.length
  );

  const newScript = `<script>
document.getElementById('careerForm').addEventListener('submit', async function(e) {
  e.preventDefault();
  var f = this;
  var msgDiv = document.getElementById('formMsg');
  var btn = document.getElementById('submitBtn');
  var cvFile = document.getElementById('inputCv').files[0];

  if (!f.email.value || !f.phone.value) {
    msgDiv.style.display = 'block';
    msgDiv.style.background = '#fff0f0';
    msgDiv.style.color = '#d33';
    msgDiv.textContent = 'Please fill in all required fields.';
    return;
  }

  msgDiv.style.display = 'none';
  btn.disabled = true;
  btn.innerHTML = 'Uploading...';

  var cvUrl = '';
  if (cvFile) {
    var fd = new FormData();
    fd.append('file', cvFile);
    try {
      var uploadRes = await fetch('/api/upload', { method: 'POST', body: fd });
      if (!uploadRes.ok) throw new Error('Upload failed');
      var uploadData = await uploadRes.json();
      cvUrl = uploadData.url;
    } catch(e) {
      msgDiv.style.display = 'block';
      msgDiv.style.background = '#fff0f0';
      msgDiv.style.color = '#d33';
      msgDiv.textContent = 'CV upload failed. Please try again.';
      btn.disabled = false;
      btn.innerHTML = 'Submit Application <span class="right-icon"><i class="fas fa-arrow-right"></i></span>';
      return;
    }
  }

  btn.innerHTML = 'Submitting...';

  var data = {
    name: f.name.value || '',
    email: f.email.value,
    phone: f.phone.value,
    message: (f.message.value || '') + ' | City: ' + (f.city.value || ''),
    source: 'career-website',
    cvUrl: cvUrl
  };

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
    msgDiv.innerHTML = '<strong>Thank you!</strong> We have received your application and will contact you soon.';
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
});
</script>`;

  content = content.replace(oldScript, newScript);
  console.log('Updated form submit script with CV upload');

  // 4. Update the page in DB
  await prisma.page.update({
    where: { id: page.id },
    data: { content: content }
  });
  console.log('Career page updated successfully');

  await prisma.$disconnect();
} catch(e) {
  console.error('Error:', e.message);
  await prisma.$disconnect();
  process.exit(1);
}
