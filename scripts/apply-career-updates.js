const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const p = new PrismaClient();
const filePath = process.env.TEMP + '\\career-current.html';
let html = fs.readFileSync(filePath, 'utf8');

// 1. Add avatar images to empty avatar-group
html = html.replace(
  '<div class="avatar-group"></div>',
  '<div class="avatar-group">' +
    '<img alt="Team Member" loading="lazy" width="50" height="50" decoding="async" class="avatar rounded-circle avatar-md border border-white border-2" src="/assets/img/testimonial/testi1.webp"/>' +
    '<img alt="Team Member" loading="lazy" width="50" height="50" decoding="async" class="avatar rounded-circle avatar-md border border-white border-2" src="/assets/img/testimonial/testi2.webp"/>' +
    '<img alt="Team Member" loading="lazy" width="50" height="50" decoding="async" class="avatar rounded-circle avatar-md border border-white border-2" src="/assets/img/testimonial/test3.webp"/>' +
  '</div>'
);

// 2. Add input-light class to each form-floating wrapper div (using unique ids for precision)
html = html.replace(
  '<div class="form-floating floating-underline"><input type="text" class="form-control" id="inputName"',
  '<div class="form-floating floating-underline input-light"><input type="text" class="form-control" id="inputName"'
);
html = html.replace(
  '<div class="form-floating floating-underline"><input type="email" class="form-control" id="inputEmail"',
  '<div class="form-floating floating-underline input-light"><input type="email" class="form-control" id="inputEmail"'
);
html = html.replace(
  '<div class="form-floating floating-underline"><input type="tel" class="form-control dz-number" id="inputPhone"',
  '<div class="form-floating floating-underline input-light"><input type="tel" class="form-control dz-number" id="inputPhone"'
);
html = html.replace(
  '<div class="form-floating floating-underline"><input type="text" class="form-control" id="inputCity"',
  '<div class="form-floating floating-underline input-light"><input type="text" class="form-control" id="inputCity"'
);
html = html.replace(
  '<div class="form-floating floating-underline"><textarea name="message" class="form-control" id="inputMessage"',
  '<div class="form-floating floating-underline input-light"><textarea name="message" class="form-control" id="inputMessage"'
);

// 3. Set background image on form body
html = html.replace(
  'background-image:url(#)',
  'background-image:url(/images/background/bg8.png)'
);

// Save updated file for verification
fs.writeFileSync(filePath, html, 'utf8');
console.log('Saved updated HTML to ' + filePath + ' (' + html.length + ' bytes)');

// Update in database
p.page.update({
  where: { slug: 'career' },
  data: { content: html }
}).then(r => {
  console.log('DB updated: id=' + r.id + ' slug=' + r.slug + ' len=' + r.content.length);
}).catch(e => console.error('DB error:', e)).finally(() => p.$disconnect());
