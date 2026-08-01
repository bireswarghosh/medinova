import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true, title:true}});
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true, title:true}});

  let con = contact.content;
  let car = career.content;

  // --- STEP 1: Replace hero banner title ---
  // "Get in Touch" -> "Career" in dz-bnr-inr
  con = con.replace('Get in Touch', 'Career');

  // --- STEP 2: Replace section heading ---
  con = con.replace(
    'Get in Touch with Us for Your Pharma Needs',
    'Join Our Growing Team'
  );
  con = con.replace(
    'Reach out for inquiries, partnership opportunities, or support. Fill out the form, and we&#x27;ll promptly assist you and confirm your visit with our pharma team.',
    'Explore career opportunities at Ethics Medinova. Send us your details and we&#x27;ll reach out to discuss how you can be part of our pharma family.'
  );

  // --- STEP 3: Replace rating text ---
  con = con.replace('Trusted by thousands', 'Great workplace rated by employees');

  // --- STEP 4: Replace "Talk to our experts" ---
  con = con.replace('Talk to our experts', 'Talk to our HR team');

  // --- STEP 5: Replace info card content ---
  // Address card (keep same address but change title)
  con = con.replace('Address', 'Location');
  // Website card -> Email card
  con = con.replace(
    'Website',
    'Email'
  );
  con = con.replace(
    '<a href="https://www.ethicsmedinova.com/" target="_blank">www.ethicsmedinova.com</a>',
    '<a href="mailto:careers@ethicsmedinova.com">careers@ethicsmedinova.com</a>'
  );
  // Opening Time -> Working Hours
  con = con.replace('Opening Time', 'Working Hours');
  con = con.replace('Mon-Sat: 9:00am-6:00pm <br/> Enquiry: 24/7', 'Mon-Sat: 9:00am-6:00pm');

  // --- STEP 6: Replace form content ---
  con = con.replace(
    'Get in Touch',
    'Apply Now'
  );
  con = con.replace(
    'You can react us anytime',
    'Submit your details and we&#x27;ll get back to you'
  );

  // --- STEP 7: Replace form source ---
  con = con.replace('contact-website', 'career-website');

  // --- STEP 8: Replace form fields for career ---
  // Replace email field id and label
  con = con.replace('id="inputYourEmail"', 'id="inputEmail"');
  con = con.replace('placeholder="Your Email"', 'placeholder="Email Address"');
  con = con.replace('Phone Number', 'Phone Number');
  
  // Replace phone field id
  con = con.replace('id="inputPhoneNumber"', 'id="inputPhone"');
  
  // Add City field after Phone
  const phoneFieldEnd = con.indexOf('</div>', con.indexOf('id="inputPhone"')) + 6;
  const cityField = '<div class="col-sm-6 m-b30"><div class="form-floating floating-underline"><input type="text" class="form-control" id="inputCity" placeholder="City" name="city"/><label for="inputCity">City</label></div></div>';
  con = con.slice(0, phoneFieldEnd) + cityField + con.slice(phoneFieldEnd);

  // Add CV upload field before Message
  const messageStart = con.indexOf('id="inputMessage"');
  const messageDiv = con.lastIndexOf('<div', messageStart);
  const cvField = '<div class="col-sm-6 m-b30"><div class="form-floating floating-underline"><input type="file" class="form-control" id="inputCv" name="cv" accept=".pdf,.doc,.docx" style="padding-top:1.2rem;padding-bottom:0.4rem;height:auto"/><label for="inputCv">Upload CV (PDF, DOC, DOCX)</label></div></div>';
  con = con.slice(0, messageDiv) + cvField + con.slice(messageDiv);

  // --- STEP 9: Replace form button text ---
  con = con.replace('Submit <span', 'Submit Application <span');

  // --- STEP 10: Replace form JS handler ---
  const oldScript = con.match(/<script>[\s\S]*?document\.getElementById\('contactForm'\)[\s\S]*?<\/script>/);
  if (oldScript) {
    const newScript = `<script>
document.getElementById('contactForm').addEventListener('submit', function(e) {
  e.preventDefault();
  var f = this;
  var msgDiv = document.getElementById('formMsg');
  var btn = document.getElementById('submitBtn');
  var data = {
    name: (f.firstName.value || '') + ' ' + (f.lastName.value || ''),
    email: f.email.value,
    phone: f.phone.value,
    city: f.city?.value || '',
    message: f.message.value || '',
    source: 'career-website'
  };
  if (!data.email || !data.phone) {
    msgDiv.style.display = 'block';
    msgDiv.style.background = '#fff0f0';
    msgDiv.style.color = '#d33';
    msgDiv.textContent = 'Please fill in all required fields.';
    return;
  }
  msgDiv.style.display = 'none';
  btn.disabled = true;
  btn.innerHTML = 'Sending...';
  
  var submitData = function(cvUrl) {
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
  
  var cvFile = f.cv?.files?.[0];
  if (cvFile) {
    var fd = new FormData();
    fd.append('file', cvFile);
    fetch('/api/upload', { method: 'POST', body: fd })
      .then(function(r) { return r.json(); })
      .then(function(res) { submitData(res.url || ''); })
      .catch(function() { submitData(''); });
  } else {
    submitData('');
  }
});
</script>`;
    con = con.replace(oldScript[0], newScript);
  }

  // --- STEP 11: Update map address overlay ---
  con = con.replace(
    'Basement Floor, Bus Terminal, Alisha, Bardhaman, West Bengal 713103 134118',
    'Basement Floor, Bus Terminal, Alisha, Bardhaman, West Bengal 713103'
  );

  // --- STEP 12: Update page title ---
  const titleRegex = /<title>[^<]*<\/title>/;
  con = con.replace(titleRegex, '<title>Career</title>');

  // Also update OG title and description
  con = con.replace(
    'property="og:title" content="Contact Us"',
    'property="og:title" content="Career"'
  );
  con = con.replace(
    'property="og:description" content="Contact Us - Ethics Medinova"',
    'property="og:description" content="Career - Ethics Medinova"'
  );
  con = con.replace(
    'name="description" content="Contact Us - Ethics Medinova"',
    'name="description" content="Career - Ethics Medinova"'
  );
  con = con.replace(
    'name="keywords" content="Contact Us, Ethics Medinova"',
    'name="keywords" content="Career, Jobs, Ethics Medinova"'
  );

  // Update canonical URL
  con = con.replace(
    'link rel="canonical" href="/contact-us"',
    'link rel="canonical" href="/career"'
  );

  // --- Save ---
  await p.page.update({where:{slug:'career'},data:{content: con, title: 'Career'}});
  console.log('Career page updated successfully');
  console.log('New length:', con.length);

  // Verify
  const updated = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  console.log('Has dz-bnr-inr:', updated.content.includes('dz-bnr-inr'));
  console.log('Has map:', updated.content.includes('map-wrapper'));
  console.log('Has gallery:', updated.content.includes('gallery'));
  console.log('Has content-bx:', updated.content.includes('content-bx style-5'));
  console.log('Form source:', updated.content.includes('career-website'));
  console.log('Has fa-fix:', updated.content.includes('fa-fix'));

} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
