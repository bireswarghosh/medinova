import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
try {
  const contact = await p.page.findUnique({where:{slug:'contact-us'},select:{content:true}});
  const career = await p.page.findUnique({where:{slug:'career'},select:{content:true}});
  
  let con = contact.content;
  
  // Take the contact-us HTML, make it career-specific
  // Use EXACT replacements with full surrounding context for safety
  
  // ===== HEAD replacements =====
  const headReplacements = [
    // Title
    ['<title>Contact Us</title>', '<title>Career - Ethics Medinova</title>'],
    // Description
    ['name="description" content="Contact Us - Ethics Medinova"', 'name="description" content="Career - Ethics Medinova"'],
    // Keywords
    ['name="keywords" content="Contact Us, Ethics Medinova"', 'name="keywords" content="Career, Jobs, Ethics Medinova"'],
    // OG title
    ['property="og:title" content="Contact Us"', 'property="og:title" content="Career"'],
    // OG description
    ['property="og:description" content="Contact Us - Ethics Medinova"', 'property="og:description" content="Career - Ethics Medinova"'],
    // OG url
    ['property="og:url" content="https://www.ethicsmedinova.com/contact-us"', 'property="og:url" content="https://www.ethicsmedinova.com/career"'],
    // Canonical
    ['link rel="canonical" href="/contact-us"', 'link rel="canonical" href="/career"'],
    // Twitter
    ['name="twitter:title" content="Contact Us"', 'name="twitter:title" content="Career"'],
    ['name="twitter:description" content="Contact Us - Ethics Medinova"', 'name="twitter:description" content="Career - Ethics Medinova"'],
  ];
  
  for (const [oldS, newS] of headReplacements) {
    if (con.includes(oldS)) {
      const count = con.split(oldS).length - 1;
      if (count > 1) console.log('WARNING: multiple matches for:', oldS.substring(0, 50));
      con = con.replace(oldS, newS);
    }
  }
  
  // ===== BODY replacements =====
  const bodyReplacements = [
    // Hero banner heading
    ['<h1 class="title wow fadeInUp" data-wow-delay="0.2s" data-wow-duration="0.8s">Get in Touch</h1>',
     '<h1 class="title wow fadeInUp" data-wow-delay="0.2s" data-wow-duration="0.8s">Career</h1>'],
    // Main section heading
    ['<h2 class="title wow fadeInUp" data-wow-delay="0.2s" data-wow-duration="0.8s">Get in Touch with Us for Your Pharma Needs</h2>',
     '<h2 class="title wow fadeInUp" data-wow-delay="0.2s" data-wow-duration="0.8s">Join Our Growing Team</h2>'],
    // Section paragraph
    ['<p class="small wow fadeInUp" data-wow-delay="0.4s" data-wow-duration="0.8s">Reach out for inquiries, partnership opportunities, or support. Fill out the form, and we&#x27;ll promptly assist you and confirm your visit with our pharma team.</p>',
     '<p class="small wow fadeInUp" data-wow-delay="0.4s" data-wow-duration="0.8s">Explore career opportunities at Ethics Medinova. Send us your details and we&#x27;ll reach out to discuss how you can be part of our pharma family.</p>'],
    // Rating text
    ['<span class="text">Trusted by thousands</span>',
     '<span class="text">Great workplace rated by employees</span>'],
    // Talk to experts
    ['<span>Talk to our experts</span>',
     '<span>Talk to our HR team</span>'],
    // Form heading
    ['<h2 class="title text-white m-b0">Get in Touch</h2>',
     '<h2 class="title text-white m-b0">Apply Now</h2>'],
    // Form subtitle
    ['<p class="text-white m-b0 fw-medium">You can react us anytime</p>',
     '<p class="text-white m-b0 fw-medium">Submit your details and we&#x27;ll get back to you</p>'],
    // Form source
    ['name="source" value="contact-website"', 'name="source" value="career-website"'],
    // Form button
    ['<button type="submit" class="btn btn-lg btn-icon btn-white hover-secondary btn-shadow" name="submit" id="submitBtn">Submit <span class="right-icon"><i class="fas fa-arrow-right"></i></span></button>',
     '<button type="submit" class="btn btn-lg btn-icon btn-white hover-secondary btn-shadow" name="submit" id="submitBtn">Submit Application <span class="right-icon"><i class="fas fa-arrow-right"></i></span></button>'],
    // Label change - Email to City
    ['<div class="col-sm-12 m-b30"><div class="form-floating floating-underline"><textarea name="message" class="form-control" id="inputMessage" rows="5" placeholder="Your Message"></textarea><label for="inputMessage">Your Message</label></div></div>',
     '<div class="col-sm-12 m-b30"><div class="form-floating floating-underline"><textarea name="message" class="form-control" id="inputMessage" rows="5" placeholder="Your Message"></textarea><label for="inputMessage">Your Message</label></div></div>'],
  ];
  
  for (const [oldS, newS] of bodyReplacements) {
    if (con.includes(oldS)) {
      const count = con.split(oldS).length - 1;
      if (count > 1) console.log('WARNING: multiple matches for:', oldS.substring(0, 50));
      con = con.replace(oldS, newS);
    }
  }
  
  // ===== Add City field and CV upload =====
  // Add City field after Phone Number field
  const phoneFieldClose = '</div></div>\n<div class="col-sm-12 m-b30"><div class="form-floating floating-underline"><textarea';
  const cityFieldHtml = '</div></div>\n<div class="col-sm-6 m-b30"><div class="form-floating floating-underline"><input type="text" class="form-control" id="inputCity" placeholder="City" name="city"/><label for="inputCity">City</label></div></div>\n<div class="col-sm-12 m-b30"><div class="form-floating floating-underline"><textarea';
  
  if (con.includes(phoneFieldClose)) {
    con = con.replace(phoneFieldClose, cityFieldHtml);
  } else {
    console.log('WARNING: phone field close not found');
  }
  
  // Add CV upload before message textarea
  const messageFieldClose = '<textarea name="message" class="form-control" id="inputMessage" rows="5" placeholder="Your Message"></textarea>';
  const cvFieldHtml = '<div class="col-sm-6 m-b30"><div class="form-floating floating-underline"><input type="file" class="form-control" id="inputCv" name="cv" accept=".pdf,.doc,.docx" style="padding-top:1.2rem;padding-bottom:0.4rem;height:auto"/><label for="inputCv">Upload CV (PDF, DOC, DOCX)</label></div></div>';
  
  // Insert CV field before message div
  const messageDivStart = con.indexOf('<div class="col-sm-12 m-b30"><div class="form-floating floating-underline"><textarea');
  if (messageDivStart >= 0) {
    con = con.slice(0, messageDivStart) + cvFieldHtml + '\n' + con.slice(messageDivStart);
  }
  
  // ===== Update info card 3: Website → Email =====
  con = con.replace(
    '<h4 class="dz-title">Website</h4><p><a href="https://www.ethicsmedinova.com/" target="_blank">www.ethicsmedinova.com</a></p>',
    '<h4 class="dz-title">Email</h4><p><a href="mailto:careers@ethicsmedinova.com">careers@ethicsmedinova.com</a></p>'
  );
  
  // ===== Update info card 4: Opening Time → Working Hours =====
  con = con.replace(
    '<h4 class="dz-title">Opening Time</h4><p>Mon-Sat: 9:00am-6:00pm <br/> Enquiry: 24/7</p>',
    '<h4 class="dz-title">Working Hours</h4><p>Mon-Sat: 9:00am-6:00pm</p>'
  );
  
  // ===== Update info card 1: Address → Location =====
  con = con.replace(
    '<h4 class="dz-title">Address</h4>',
    '<h4 class="dz-title">Location</h4>'
  );
  
  // ===== Update map overlay address =====
  con = con.replace(
    'Basement Floor, Bus Terminal, Alisha, Bardhaman, West Bengal 713103 134118',
    'Basement Floor, Bus Terminal, Alisha, Bardhaman, West Bengal 713103'
  );
  
  // ===== Fix form JS handler for career =====
  // The JS contacts /api/enquiries with source 'contact-website', change it
  const formJsIdx = con.indexOf("source: 'contact-website'");
  if (formJsIdx >= 0) {
    con = con.replace("source: 'contact-website'", "source: 'career-website'");
  }
  
  // Replace form success message
  con = con.replace(
    'We have received your enquiry and will get back to you shortly.',
    'We have received your application and will get back to you shortly.'
  );
  
  // ===== Save =====
  await p.page.update({where:{slug:'career'},data:{content: con, title: 'Career'}});
  console.log('Career page cloned from contact-us successfully');
  
  const final = await p.page.findUnique({where:{slug:'career'},select:{content:true, title:true}});
  console.log('Final length:', final.content.length);
  console.log('Title:', final.title);
  console.log('Has dz-bnr-inr:', final.content.includes('dz-bnr-inr'));
  console.log('Has map:', final.content.includes('map-wrapper'));
  console.log('Has gallery:', final.content.includes('gallery'));
  console.log('Has contact-form-section:', final.content.includes('contact-form-section'));
  console.log('Has career-website:', final.content.includes('career-website'));
  console.log('Has fa-fix:', final.content.includes('fa-fix'));
  console.log('Has vi-track:/', final.content.includes('/vi-track.js'));
  
  // Check no broken localhost
  console.log('Has localhost:3000:', final.content.includes('http://localhost:3000'));
  
} catch(e) { console.log('ERROR:', e.message); }
await p.$disconnect();
