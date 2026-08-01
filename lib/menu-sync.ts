export const MENU_SYNC_SCRIPT = `
<style>
.site-logo-img, .header-logo img, #site-logo img, .logo img { max-width: 161px !important; height: auto !important; }
.product-image { animation: floatIn 0.6s ease-out both; }
.product-image img { transition: transform 0.4s ease, box-shadow 0.4s ease; border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.08); }
.product-image img:hover { transform: scale(1.03); box-shadow: 0 16px 48px rgba(0,0,0,0.18), 0 4px 16px rgba(0,0,0,0.12); }
.product-image .swiper { border-radius: 12px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.15), 0 2px 10px rgba(0,0,0,0.1); }
@keyframes floatIn { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
/* ===== FLOATING ACTION BUTTON (Contact + Enquiry) ===== */
.neon-sidebar--contact, .neon-sidebar--enquiry { display: none !important; }
.floating-fab {
  position: fixed; bottom: 130px; right: 24px; z-index: 9999;
  display: flex; flex-direction: column; align-items: center; gap: 8px;
}
.floating-fab__options {
  display: flex; flex-direction: column; gap: 8px;
  opacity: 1; visibility: visible;
  transform: none;
}
.floating-fab__option {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 18px; border-radius: 50px; border: 2px solid;
  font-size: 13px; font-weight: 600; cursor: pointer; text-decoration: none;
  white-space: nowrap; position: relative;
  transition: transform .2s cubic-bezier(.34,1.56,.64,1), box-shadow .2s ease, filter .2s ease;
}
.floating-fab__option::before {
  content: ''; position: absolute; inset: -6px; border-radius: inherit;
  border: 1.5px solid currentColor; opacity: 0;
  animation: neon-pulse 2.8s ease-out infinite; pointer-events: none;
}
.floating-fab__option:hover { transform: translateX(-4px); filter: brightness(1.15); }
.floating-fab__option i { font-size: 16px; position: relative; z-index: 1; }

.floating-fab__option--whatsapp {
  background: #041208; border-color: #22c55e; color: #86efac;
  box-shadow: 0 0 16px rgba(34,197,94,.6), 0 0 40px rgba(34,197,94,.25), inset 0 0 14px rgba(34,197,94,.12);
}
.floating-fab__option--whatsapp:hover {
  box-shadow: 0 0 28px rgba(34,197,94,1), 0 0 70px rgba(34,197,94,.5), inset 0 0 20px rgba(34,197,94,.2);
}

.floating-fab__option--call {
  background: #04120a; border-color: #16a34a; color: #a7f3d0;
  box-shadow: 0 0 16px rgba(22,163,74,.6), 0 0 40px rgba(22,163,74,.25), inset 0 0 14px rgba(22,163,74,.12);
}
.floating-fab__option--call:hover {
  box-shadow: 0 0 28px rgba(22,163,74,1), 0 0 70px rgba(22,163,74,.5), inset 0 0 20px rgba(22,163,74,.2);
}

.floating-fab__option--enquiry {
  background: #0e0c1a; border-color: #7c3aed; color: #c4b5fd;
  box-shadow: 0 0 16px rgba(124,58,237,.6), 0 0 40px rgba(124,58,237,.25), inset 0 0 14px rgba(124,58,237,.12);
}
.floating-fab__option--enquiry:hover {
  box-shadow: 0 0 28px rgba(124,58,237,1), 0 0 70px rgba(124,58,237,.5), inset 0 0 20px rgba(124,58,237,.2);
}

@keyframes neon-pulse {
  0% { transform: scale(.88); opacity: .6; }
  70% { transform: scale(1.22); opacity: 0; }
  100% { transform: scale(1.22); opacity: 0; }
}

.ai-chat-widget { position: fixed; bottom: 130px; right: 24px; width: 360px; max-height: 520px; background: #fff; border-radius: 16px; box-shadow: 0 8px 40px rgba(0,0,0,.18); z-index: 10000; display: none; flex-direction: column; overflow: hidden; border: 1px solid rgba(0,0,0,.06); }
.ai-chat-widget.open { display: flex; }
.ai-chat-header { background: linear-gradient(135deg,#2563eb,#60a5fa); color: #fff; padding: 14px 18px; font-size: 15px; font-weight: 600; display: flex; align-items: center; justify-content: space-between; }
.ai-chat-header button { background: none; border: none; color: #fff; font-size: 20px; cursor: pointer; opacity: .8; padding: 0; line-height: 1; }
.ai-chat-header button:hover { opacity: 1; }
.ai-chat-messages { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px; min-height: 280px; max-height: 360px; background: #f8fafc; }
.ai-chat-msg { max-width: 85%; padding: 10px 14px; border-radius: 14px; font-size: 13.5px; line-height: 1.6; word-wrap: break-word; }
.ai-chat-msg--bot { align-self: flex-start; background: #e2e8f0; color: #1e293b; border-bottom-left-radius: 4px; }
.ai-chat-msg--user { align-self: flex-end; background: #2563eb; color: #fff; border-bottom-right-radius: 4px; }
.ai-chat-input { display: flex; border-top: 1px solid #e2e8f0; padding: 10px 12px; gap: 8px; background: #fff; }
.ai-chat-input input { flex: 1; border: 1px solid #d1d5db; border-radius: 24px; padding: 8px 14px; font-size: 13px; outline: none; }
.ai-chat-input input:focus { border-color: #2563eb; }
.ai-chat-input button { background: #2563eb; color: #fff; border: none; border-radius: 50%; width: 36px; height: 36px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0; }
.ai-chat-input button:hover { background: #1d4ed8; }
.ai-chat-typing { align-self: flex-start; background: #e2e8f0; color: #94a3b8; font-size: 13px; padding: 10px 14px; border-radius: 14px; border-bottom-left-radius: 4px; }

.media{position:relative;overflow:hidden;border:2px solid rgba(255,140,0,.4);border-radius:12px;box-shadow:0 0 15px rgba(255,140,0,.25),0 0 40px rgba(255,140,0,.1),inset 0 0 15px rgba(255,140,0,.05);transition:box-shadow .4s ease,border-color .4s ease}
.media:hover{border-color:rgba(255,140,0,.8);box-shadow:0 0 25px rgba(255,140,0,.5),0 0 60px rgba(255,140,0,.25),inset 0 0 20px rgba(255,140,0,.1)}
.media img{transition:transform .5s ease,filter .5s ease}
.media:hover img{transform:scale(1.05);filter:drop-shadow(0 0 12px rgba(255,140,0,.4))}
@keyframes mediaNeonGlow{
  0%,100%{box-shadow:0 0 15px rgba(255,140,0,.25),0 0 40px rgba(255,140,0,.1),inset 0 0 15px rgba(255,140,0,.05)}
  50%{box-shadow:0 0 25px rgba(255,140,0,.5),0 0 60px rgba(255,140,0,.25),inset 0 0 20px rgba(255,140,0,.1)}
}
.media{animation:mediaNeonGlow 3s ease-in-out infinite}

/* ===== HEADER: Center menu ===== */
.header-button .icon-btn.searchBoxToggler,
.header-button button.searchBoxToggler,
.popup-search-box { display: none !important; }
.header-button:empty { display: none !important; }
.menu-area .container > .row { justify-content: center !important; }
.menu-area .container > .row > .col-auto:first-child { position: absolute !important; left: 0 !important; z-index: 10; }
.menu-area .container > .row > .col-auto:last-child { position: absolute !important; right: 0 !important; z-index: 10; }
.menu-area .container > .row > .col-auto.d-none { position: static !important; }
@media(max-width:991px) {
  .menu-area .container > .row > .col-auto:first-child,
  .menu-area .container > .row > .col-auto:last-child { position: static !important; }
}

/* ===== HEADER VISIBILITY FIX (restore after ClinicMaster CSS overrides) ===== */
.navicon, .th-header .navicon, .th-menu-toggle { display: block !important; }
header .header-nav, .th-header .header-nav { all: unset !important; }
header .header-nav > *, .th-header .header-nav > * { all: unset !important; }

/* ===== MOBILE MENU: Slide from left ===== */
.th-menu-wrapper {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  width: 100% !important;
  height: 100% !important;
  z-index: 99999 !important;
  display: block !important;
  visibility: hidden !important;
  pointer-events: none !important;
  transition: visibility 0.3s !important;
}
.th-menu-wrapper.active {
  visibility: visible !important;
  pointer-events: auto !important;
}
/* Overlay backdrop */
.th-menu-wrapper::before {
  content: '' !important;
  position: absolute !important;
  inset: 0 !important;
  background: rgba(0,0,0,0.5) !important;
  opacity: 0 !important;
  transition: opacity 0.3s !important;
}
.th-menu-wrapper.active::before {
  opacity: 1 !important;
}
/* Slide panel */
.th-menu-wrapper .th-menu-area {
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  width: 300px !important;
  max-width: 85vw !important;
  height: 100% !important;
  background: #fff !important;
  overflow-y: auto !important;
  transform: translateX(-100%) !important;
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
  box-shadow: 2px 0 20px rgba(0,0,0,0.15) !important;
  text-align: left !important;
  padding: 0 !important;
}
.th-menu-wrapper.active .th-menu-area {
  transform: translateX(0) !important;
}
/* Close button */
.th-menu-wrapper .th-menu-toggle {
  position: absolute !important;
  top: 12px !important;
  right: 12px !important;
  width: 36px !important;
  height: 36px !important;
  border-radius: 50% !important;
  border: none !important;
  background: #f0fdf4 !important;
  color: #16a34a !important;
  font-size: 16px !important;
  cursor: pointer !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  z-index: 2 !important;
  transition: all 0.2s !important;
}
.th-menu-wrapper .th-menu-toggle:hover {
  background: #16a34a !important;
  color: #fff !important;
}
/* Mobile logo */
.th-menu-wrapper .mobile-logo {
  padding: 20px 20px 10px !important;
  border-bottom: 1px solid #e5e7eb !important;
}
/* Mobile menu list */
.th-menu-wrapper .th-mobile-menu {
  padding: 10px 0 !important;
}
.th-menu-wrapper .th-mobile-menu ul {
  list-style: none !important;
  padding: 0 !important;
  margin: 0 !important;
}
.th-menu-wrapper .th-mobile-menu > ul > li {
  border-bottom: 1px solid #f3f4f6 !important;
}
.th-menu-wrapper .th-mobile-menu ul li a {
  display: block !important;
  padding: 12px 20px !important;
  color: #1f2937 !important;
  font-size: 14px !important;
  font-weight: 500 !important;
  text-decoration: none !important;
  transition: background 0.15s !important;
}
.th-menu-wrapper .th-mobile-menu ul li a:hover {
  background: #f9fafb !important;
}
/* Mobile sub-menu accordion */
.th-menu-wrapper .th-mobile-menu ul li.menu-item-has-children > a::after {
  content: "+" !important;
  float: right !important;
  font-size: 16px !important;
  font-weight: 700 !important;
  color: #9ca3af !important;
  transition: transform 0.2s !important;
}
.th-menu-wrapper .th-mobile-menu ul li.menu-item-has-children.sub-menu-open > a::after {
  content: "-" !important;
}
.th-menu-wrapper .th-mobile-menu ul li ul.sub-menu {
  display: none !important;
  max-height: none !important;
  overflow: visible !important;
  background: #f9fafb !important;
  padding-left: 16px !important;
}
.th-menu-wrapper .th-mobile-menu ul li.sub-menu-open > ul.sub-menu {
  display: block !important;
  max-height: none !important;
  overflow: visible !important;
}
.th-menu-wrapper .th-mobile-menu ul li ul.sub-menu li {
  border-bottom: 1px solid #f3f4f6 !important;
}
.th-menu-wrapper .th-mobile-menu ul li ul.sub-menu li a {
  padding: 10px 20px !important;
  font-size: 13px !important;
  font-weight: 400 !important;
  color: #4b5563 !important;
}
/* Hamburger button */
.th-menu-toggle-open {
  display: none !important;
  width: 40px !important;
  height: 40px !important;
  border: none !important;
  background: transparent !important;
  color: #14182b !important;
  font-size: 22px !important;
  cursor: pointer !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 0 !important;
  transition: color 0.2s !important;
}
.th-menu-toggle-open:hover {
  color: #16a34a !important;
}

/* ===== NAVIGATION ===== */
.sticky-wrapper, .menu-area { position: relative !important; z-index: 1000 !important; overflow: visible !important; }
.main-menu, .main-menu > ul { position: relative !important; overflow: visible !important; }
.main-menu > ul { display: flex !important; align-items: center !important; gap: 0 !important; position: static !important; justify-content: center !important; }
.main-menu > ul > li { position: relative !important; margin: 0 !important; }
.main-menu > ul > li > a { display: inline-flex !important; align-items: center !important; padding: 26px 14px !important; font-size: 14px !important; font-weight: 600 !important; color: #14182b !important; text-decoration: none !important; white-space: nowrap !important; }
.main-menu > ul > li > a > i { margin-right: 6px !important; font-size: 14px !important; color: var(--primary-color, #16a34a) !important; }
.main-menu > ul > li > ul.sub-menu > li > a > i { margin-right: 8px !important; font-size: 12px !important; color: var(--primary-color, #16a34a) !important; opacity: 0.8 !important; }
.main-menu > ul > li > ul.sub-menu > li > a:hover > i { opacity: 1 !important; }

/* + / - for items with children */
.main-menu ul li.menu-item-has-children > a { position: relative !important; }
.main-menu ul li.menu-item-has-children > a::after { content: "+" !important; font-family: inherit !important; margin-left: 6px !important; font-size: 14px !important; font-weight: 700 !important; display: inline-block !important; opacity: .6 !important; line-height: 1 !important; }
.main-menu ul li.menu-item-has-children:hover > a::after { content: "-" !important; opacity: .9 !important; }

/* ===== DROPDOWN: Single-column normal style (not mega) ===== */
.main-menu > ul > li > ul.sub-menu {
  display: block !important;
  visibility: hidden !important;
  opacity: 0 !important;
  max-height: none !important;
  overflow: visible !important;
  position: absolute !important;
  top: 100% !important;
  left: 0 !important;
  right: auto !important;
  width: auto !important;
  min-width: 220px !important;
  max-width: 280px !important;
  background: #fff !important;
  border: 1px solid rgba(0,0,0,0.06) !important;
  border-top: 3px solid var(--primary-color, #16a34a) !important;
  border-radius: 0 0 10px 10px !important;
  box-shadow: 0 10px 36px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.04) !important;
  padding: 8px 0 !important;
  margin: 0 !important;
  z-index: 99999 !important;
  transition: opacity .2s ease, visibility .2s !important;
  pointer-events: none !important;
  float: none !important;
}
.main-menu > ul > li:hover > ul.sub-menu {
  visibility: visible !important;
  opacity: 1 !important;
  pointer-events: auto !important;
}

/* Our Products: two-column layout (By Dosage Form | By Therapy Wise) */
.main-menu > ul > li > ul.sub-menu:has(> li.menu-item-has-children) {
  min-width: 480px !important;
  max-width: none !important;
  width: auto !important;
  padding: 14px 16px !important;
  display: flex !important;
  flex-wrap: nowrap !important;
  gap: 24px !important;
}
/* Each column (By Dosage Form, By Therapy Wise) */
.main-menu > ul > li > ul.sub-menu:has(> li.menu-item-has-children) > li {
  flex: 1 1 0 !important;
  min-width: 0 !important;
  padding: 0 !important;
}
.main-menu > ul > li > ul.sub-menu:has(> li.menu-item-has-children) > li.menu-item-has-children > a {
  font-weight: 700 !important;
  font-size: 14px !important;
  color: var(--primary-color, #16a34a) !important;
  padding: 0 8px 6px !important;
  border-bottom: 2px solid var(--primary-color, #16a34a) !important;
  margin-bottom: 4px !important;
  display: block !important;
  pointer-events: none !important;
  white-space: normal !important;
}
/* Nested sub-menu items inside each column */
.main-menu > ul > li > ul.sub-menu:has(> li.menu-item-has-children) > li > ul.sub-menu {
  position: static !important;
  left: auto !important;
  right: auto !important;
  top: auto !important;
  width: 100% !important;
  min-width: 0 !important;
  max-width: none !important;
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  pointer-events: auto !important;
  background: none !important;
  border: none !important;
  border-top: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  padding: 0 !important;
  margin: 0 !important;
  transform: none !important;
  float: none !important;
}
.main-menu > ul > li > ul.sub-menu:has(> li.menu-item-has-children) > li > ul.sub-menu > li > a {
  display: block !important;
  padding: 4px 8px !important;
  font-size: 13px !important;
  color: #555 !important;
  line-height: 1.8 !important;
  white-space: normal !important;
  word-wrap: break-word !important;
  border-radius: 4px !important;
  transition: background .15s, color .15s, padding-left .15s !important;
}
.main-menu > ul > li > ul.sub-menu:has(> li.menu-item-has-children) > li > ul.sub-menu > li > a:hover {
  background: #f0fdf4 !important;
  color: var(--primary-color, #16a34a) !important;
  padding-left: 14px !important;
}

/* ===== SIMPLE DROPDOWNS (About Us, Services, Our Division, Client Zone) ===== */
.main-menu > ul > li > ul.sub-menu > li {
  display: block !important;
  padding: 0 !important;
  margin: 0 !important;
  background: none !important;
  box-shadow: none !important;
  border-radius: 0 !important;
}
.main-menu > ul > li > ul.sub-menu > li > a {
  display: block !important;
  padding: 8px 20px !important;
  color: #333 !important;
  font-size: 13.5px !important;
  font-weight: 400 !important;
  line-height: 1.7 !important;
  text-decoration: none !important;
  white-space: nowrap !important;
  transition: background .15s, color .15s !important;
}
.main-menu > ul > li > ul.sub-menu > li > a:hover {
  background: #f0fdf4 !important;
  color: var(--primary-color, #16a34a) !important;
}
.main-menu ul.sub-menu li a:before { display: none !important; }

/* Hide breadcrumb bar */
section.blog.about-blog, section.about-blog, .blog.about-blog, .blog-bradcrum, .breadcrumb-area { display: none !important; }

/* Mobile: hide desktop nav, show hamburger */
@media(max-width:991px) {
  .main-menu > ul > li > ul.sub-menu { display: none !important; visibility: hidden !important; opacity: 0 !important; }
  .main-menu.d-none.d-lg-inline-block { display: none !important; }
  .th-menu-toggle-open { display: inline-flex !important; }
  .menu-area .container > .row { flex-wrap: nowrap !important; }
}

/* ===== SITE FOOTER ===== */
.site-footer .widget{padding:0!important;background-color:transparent!important}
.site-footer .widget_about{padding:0!important;background-color:transparent!important}
.site-footer .widget_services{padding:0!important;background-color:transparent!important}
.site-footer .footer-title{font-size:16px;font-weight:700;color:#fff;text-transform:uppercase;letter-spacing:.5px;margin-bottom:16px}
.site-footer .list-hover1{list-style:none;padding:0;margin:0}
.site-footer .list-hover1 li{margin-bottom:8px}
.site-footer .list-hover1 li a{color:rgba(255,255,255,.65);font-size:14px;transition:all .3s}
.site-footer .list-hover1 li a:hover{color:#16a34a;padding-left:4px}
.site-footer .footer-contact-card:hover{background:rgba(255,255,255,.08)!important;border-color:rgba(22,163,74,.4)!important;transform:translateY(-4px);box-shadow:0 8px 30px rgba(22,163,74,.15),0 0 40px rgba(22,163,74,.08)}
.site-footer .footer-contact-card:hover .footer-contact-icon-box{background:linear-gradient(135deg,#22c55e,#4ade80)!important;box-shadow:0 4px 20px rgba(22,163,74,.5)!important;transform:scale(1.1) rotate(-3deg)}
.site-footer .footer-contact-card:hover h5{color:rgba(255,255,255,.8)!important}
.site-footer .footer-contact-card:hover span{color:#4ade80!important}
.site-footer .footer-social a:hover{background:#16a34a!important;color:#fff!important;transform:translateY(-2px)}
.site-footer .footer-head{padding:20px 0;border-bottom:1px solid rgba(255,255,255,.08)}
.footer-btn-glow{animation:glowPulse 2.5s ease-in-out infinite}
.footer-btn-glow:hover{background:rgba(255,255,255,.1)!important;box-shadow:0 0 30px rgba(255,255,255,.25),0 0 60px rgba(255,255,255,.1)!important;border-color:rgba(255,255,255,.7)!important;color:#fff!important;transform:translateY(-2px)}
.footer-btn-glow-green:hover{box-shadow:0 0 30px rgba(22,163,74,.6),0 0 60px rgba(22,163,74,.3)!important;transform:translateY(-2px);animation:none}
@keyframes glowPulse{0%,100%{box-shadow:0 0 10px rgba(255,255,255,.15),0 0 20px rgba(255,255,255,.05)}50%{box-shadow:0 0 20px rgba(255,255,255,.3),0 0 40px rgba(255,255,255,.1)}}
@keyframes glowPulseGreen{0%,100%{box-shadow:0 0 15px rgba(22,163,74,.3),0 0 30px rgba(22,163,74,.1)}50%{box-shadow:0 0 25px rgba(22,163,74,.5),0 0 50px rgba(22,163,74,.2)}}
</style>
<script>
(function(){
  function renderBdThemesMenu(ul, items) {
    ul.innerHTML = '';
    items.forEach(function(item) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = item.url || '/';
      if (item.icon) {
        var i = document.createElement('i');
        i.className = item.icon;
        i.style.marginRight = '6px';
        i.style.fontSize = '13px';
        a.appendChild(i);
      }
      a.appendChild(document.createTextNode(item.label));
      li.appendChild(a);
      if (item.children && item.children.length) {
        li.className = 'menu-item-has-children';
        var sub = document.createElement('ul');
        sub.className = 'sub-menu';
        renderBdThemesMenu(sub, item.children);
        li.appendChild(sub);
      }
      ul.appendChild(li);
    });
  }
  fetch('/menu-data.json').then(function(r){return r.json()}).then(function(items){
    if (!items || !items.length) return;
    document.querySelectorAll('nav.main-menu').forEach(function(nav) {
      var ul = nav.querySelector('ul');
      if (ul) renderBdThemesMenu(ul, items);
    });
    document.querySelectorAll('.th-mobile-menu').forEach(function(mob) {
      var ul = mob.querySelector('ul');
      if (ul) renderBdThemesMenu(ul, items);
    });
  }).catch(function(){});
  /* ===== Render category submenu items with icons ===== */
  setTimeout(function(){
    fetch('/api/categories/public').then(function(r){return r.json()}).then(function(data){
      if (!data) return;
      ['dosageForm','therapyWise'].forEach(function(key){
        var items = data[key] || [];
        document.querySelectorAll('.th-mobile-menu ul,.main-menu ul.sub-menu').forEach(function(ul){
          var parent = ul.closest('li');
          if (!parent) return;
          var anchor = parent.querySelector(':scope > a');
          if (!anchor) return;
          var label = anchor.textContent.trim();
          var targetLabel = key === 'dosageForm' ? 'By Dosage Form' : 'By Therapy Wise';
          if (label !== targetLabel) return;
          var html = '';
          items.forEach(function(c){
            var iconHtml = c.icon ? '<i class="' + c.icon + '" style="margin-right:6px;font-size:12px;"></i>' : '';
            html += '<li><a href="/' + c.pageSlug + '">' + iconHtml + c.name + '</a></li>';
          });
          ul.innerHTML = html;
        });
      });
    }).catch(function(){});
  }, 100);
  fetch('/site-settings.json').then(function(r){return r.json()}).then(function(s){
    if (s.site_logo) {
      document.querySelectorAll('.site-logo-img').forEach(function(img){ img.src = s.site_logo; });
    }
  }).catch(function(){});
  document.querySelectorAll('section.blog.about-blog, section.about-blog, .blog.about-blog, .blog-bradcrum, .breadcrumb-area').forEach(function(el){ el.remove(); });
  document.querySelectorAll('.simple-icon.searchBoxToggler, button.searchBoxToggler, .popup-search-box').forEach(function(el){ el.remove(); });

  /* ===== INJECT HAMBURGER BUTTON IF MISSING ===== */
  if (!document.querySelector('.th-menu-toggle-open')) {
    var headerBtn = document.querySelector('.header-button');
    if (headerBtn) {
      var ham = document.createElement('button');
      ham.type = 'button';
      ham.className = 'th-menu-toggle-open d-lg-none';
      ham.setAttribute('aria-label', 'Open Menu');
      ham.innerHTML = '<i class="fas fa-bars"></i>';
      headerBtn.insertBefore(ham, headerBtn.firstChild);
    }
  }

  /* ===== INJECT SITE FOOTER ON ALL PAGES ===== */
  var existingFooters = document.querySelectorAll('footer');
  existingFooters.forEach(function(f){ f.remove(); });
  var y = new Date().getFullYear();
  var footerHTML = '<footer class="site-footer style-2 footer-dark background-blend-luminosity" style="background:linear-gradient(135deg,#05105a 0%,#0a1a40 40%,#0d2818 100%)">' +
  '<div class="footer-head"><div class="container"><div><div class="row align-items-center">' +
  '<div class="col-lg-12 col-md-12 text-center"><div class="footer-logo logo-white"><a href="/"><img src="/images/uploads/1783929968715-hwnse0.png" alt="Ethics Medinova" style="max-height:60px;" /></a></div></div>' +
  '</div></div></div></div>' +

  '<div class="footer-top" style="padding:60px 0 40px;"><div class="container"><div class="row">' +
  '<div class="col-xl-3 col-lg-6 col-sm-12"><div class="widget widget_about me-2">' +
  '<h2 class="footer-title" style="font-size:20px;font-weight:700;color:#fff;margin-bottom:12px;">Ethics Medinova</h2>' +
  '<p style="color:rgba(255,255,255,.7);line-height:1.7;font-size:14px;">Trusted ISO certified Pharma Company in India. A decade of experience delivering high-quality pharmaceutical products as leading manufacturers and suppliers.</p>' +
  '<div class="footer-social" style="margin-top:20px;">' +
  '<a href="https://www.facebook.com/ethicsmedinova" target="_blank" style="display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;margin-right:8px;transition:all .3s;"><i class="fab fa-facebook-f"></i></a>' +
  '<a href="https://www.instagram.com/ethicsmedinova" target="_blank" style="display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;margin-right:8px;transition:all .3s;"><i class="fab fa-instagram"></i></a>' +
  '<a href="https://www.linkedin.com/" target="_blank" style="display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;margin-right:8px;transition:all .3s;"><i class="fab fa-linkedin-in"></i></a>' +
  '<a href="https://wa.me/919855986633" target="_blank" style="display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;transition:all .3s;"><i class="fab fa-whatsapp"></i></a>' +
  '</div></div></div>' +

  '<div class="col-xl-9 col-sm-12"><div class="row">' +
  '<div class="col-xl-3 col-md-3 col-6"><div class="widget widget_services">' +
  '<h2 class="footer-title" style="font-size:16px;font-weight:700;color:#fff;margin-bottom:16px;text-transform:uppercase;letter-spacing:.5px;">Our Services</h2>' +
  '<ul class="list-hover1" style="list-style:none;padding:0;margin:0;">' +
  '<li style="margin-bottom:8px;"><a href="/pcd-franchise-services" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>PCD Franchise</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="/third-party-manufacturing" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Third Party Manufacturing</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="/ethical-promotion" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Ethical Promotion</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="/partner-with-us" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Partner With Us</span></a></li>' +
  '</ul></div></div>' +

  '<div class="col-xl-3 col-md-3 col-6"><div class="widget widget_services">' +
  '<h2 class="footer-title" style="font-size:16px;font-weight:700;color:#fff;margin-bottom:16px;text-transform:uppercase;letter-spacing:.5px;">Quick Links</h2>' +
  '<ul class="list-hover1" style="list-style:none;padding:0;margin:0;">' +
  '<li style="margin-bottom:8px;"><a href="/" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Home</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="/about-us" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>About Us</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="/blog" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Latest News</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="/career" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Careers</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="/contact-us" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Contact Us</span></a></li>' +
  '</ul></div></div>' +

  '<div class="col-xl-3 col-md-3 col-6"><div class="widget widget_services">' +
  '<h2 class="footer-title" style="font-size:16px;font-weight:700;color:#fff;margin-bottom:16px;text-transform:uppercase;letter-spacing:.5px;">Our Products</h2>' +
  '<ul class="list-hover1" style="list-style:none;padding:0;margin:0;">' +
  '<li style="margin-bottom:8px;"><a href="/tablets" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Tablets</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="/capsules-softgel-capsules" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Capsules</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="/syrups-suspension" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Syrups</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="/injections-infusion" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Injections</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="/ointments-cream-gel-oil" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Ointments</span></a></li>' +
  '</ul></div></div>' +

  '<div class="col-xl-3 col-md-3 col-6"><div class="widget widget_services">' +
  '<h2 class="footer-title" style="font-size:16px;font-weight:700;color:#fff;margin-bottom:16px;text-transform:uppercase;letter-spacing:.5px;">Our Divisions</h2>' +
  '<ul class="list-hover1" style="list-style:none;padding:0;margin:0;">' +
  '<li style="margin-bottom:8px;"><a href="https://ethicsmedinova.com/" target="_blank" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Ethics Medinova</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="http://www.edlarkdermacare.com/" target="_blank" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Edlark Derma Care</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="https://norchemhealthcare.com/" target="_blank" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Norchem Healthcare</span></a></li>' +
  '<li style="margin-bottom:8px;"><a href="http://redniruscardio.com/" target="_blank" style="color:rgba(255,255,255,.7);text-decoration:none;font-size:14px;transition:color .3s;"><span>Rednirus Cardio Care</span></a></li>' +
  '</ul></div></div>' +
  '</div></div></div></div></div>' +

  '<div class="footer-middle" style="padding:40px 0;border-top:1px solid rgba(255,255,255,.08);border-bottom:1px solid rgba(255,255,255,.08);"><div class="container"><div class="fm-inner"><div class="row g-4 align-items-center">' +
  '<div class="col-xl-4 col-lg-12 col-md-12"><div class="footer-touch-title"><h3 style="color:#fff;font-size:22px;font-weight:700;margin:0 0 6px;">Get in Touch with us</h3><p style="color:rgba(255,255,255,.5);font-size:14px;margin:0;">We\\'d love to hear from you. Reach out anytime!</p></div></div>' +
  '<div class="col-xl-8 col-lg-12 col-md-12"><div class="row g-3">' +
  '<div class="col-lg-4 col-md-4 col-sm-4"><a href="tel:+919855986633" class="footer-contact-card" style="display:flex;align-items:center;gap:12px;padding:16px 14px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);text-decoration:none;transition:all .35s cubic-bezier(.4,0,.2,1);cursor:pointer;min-width:0;"><div class="footer-contact-icon-box" style="width:42px;height:42px;border-radius:10px;background:linear-gradient(135deg,#16a34a,#22c55e);display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:all .35s cubic-bezier(.4,0,.2,1);box-shadow:0 4px 15px rgba(22,163,74,.3);"><i class="fas fa-phone-alt" style="color:#fff;font-size:16px;"></i></div><div style="min-width:0;overflow:hidden;"><h5 style="color:rgba(255,255,255,.5);font-size:10px;font-weight:600;margin:0 0 3px;text-transform:uppercase;letter-spacing:.8px;">Call Us</h5><span style="color:#fff;font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;">+91-98559 86633</span></div></a></div>' +
  '<div class="col-lg-4 col-md-4 col-sm-4"><a href="mailto:info@ethicsmedinova.com" class="footer-contact-card" style="display:flex;align-items:center;gap:12px;padding:16px 14px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);text-decoration:none;transition:all .35s cubic-bezier(.4,0,.2,1);cursor:pointer;min-width:0;"><div class="footer-contact-icon-box" style="width:42px;height:42px;border-radius:10px;background:linear-gradient(135deg,#16a34a,#22c55e);display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:all .35s cubic-bezier(.4,0,.2,1);box-shadow:0 4px 15px rgba(22,163,74,.3);"><i class="fas fa-envelope" style="color:#fff;font-size:16px;"></i></div><div style="min-width:0;overflow:hidden;"><h5 style="color:rgba(255,255,255,.5);font-size:10px;font-weight:600;margin:0 0 3px;text-transform:uppercase;letter-spacing:.8px;">Email Us</h5><span style="color:#fff;font-size:12px;font-weight:500;word-break:break-all;line-height:1.4;display:block;">info@ethicsmedinova.com</span></div></a></div>' +
  '<div class="col-lg-4 col-md-4 col-sm-4"><div class="footer-contact-card" style="display:flex;align-items:center;gap:12px;padding:16px 14px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);transition:all .35s cubic-bezier(.4,0,.2,1);cursor:default;min-width:0;"><div class="footer-contact-icon-box" style="width:42px;height:42px;border-radius:10px;background:linear-gradient(135deg,#16a34a,#22c55e);display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:all .35s cubic-bezier(.4,0,.2,1);box-shadow:0 4px 15px rgba(22,163,74,.3);"><i class="fas fa-clock" style="color:#fff;font-size:16px;"></i></div><div style="min-width:0;overflow:hidden;"><h5 style="color:rgba(255,255,255,.5);font-size:10px;font-weight:600;margin:0 0 3px;text-transform:uppercase;letter-spacing:.8px;">Working Hours</h5><span style="color:#fff;font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;">Mon - Sat: 10 - 19:30</span></div></div></div>' +
  '</div></div></div></div></div></div>' +

  '<div class="footer-bottom" style="padding:16px 0;"><div class="container"><div class="fb-inner" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">' +
  '<p class="copyright-text" style="margin:0;color:rgba(255,255,255,.5);font-size:13px;">&copy; ' + y + ' <a href="/" style="color:#16a34a;text-decoration:none;">Ethics Medinova</a>. All Rights Reserved.</p>' +
  '<div style="display:flex;gap:16px;">' +
  '<a href="/privacy-policy" style="color:rgba(255,255,255,.5);text-decoration:none;font-size:13px;transition:color .3s;">Privacy Policy</a>' +
  '<a href="/terms-and-conditions" style="color:rgba(255,255,255,.5);text-decoration:none;font-size:13px;transition:color .3s;">Terms &amp; Conditions</a>' +
  '<a href="/disclaimer" style="color:rgba(255,255,255,.5);text-decoration:none;font-size:13px;transition:color .3s;">Disclaimer</a>' +
  '</div></div></div></div>' +
  '</footer>';

  var footerComment = null;
  var walker = document.createTreeWalker(document.body, 128, null, false);
  while (walker.nextNode()) {
    if (walker.currentNode.nodeValue && walker.currentNode.nodeValue.trim() === 'Footer') {
      footerComment = walker.currentNode;
      break;
    }
  }
  if (footerComment && footerComment.parentNode) {
    footerComment.parentNode.insertBefore(
      document.createRange().createContextualFragment(footerHTML),
      footerComment.nextSibling
    );
  } else {
    document.body.insertAdjacentHTML('beforeend', footerHTML);
  }

  /* ===== INJECT FLOATING BUTTONS ===== */
  var fabHTML =
  '<div class="floating-fab">' +
    '<div class="floating-fab__options" id="fabOptions">' +
      '<a href="https://api.whatsapp.com/send?phone=919855986633&amp;text=Hello%20Ethics%20Medinova" target="_blank" class="floating-fab__option floating-fab__option--whatsapp">' +
        '<i class="fab fa-whatsapp"></i> WhatsApp' +
      '</a>' +
      '<a href="tel:+919855986633" class="floating-fab__option floating-fab__option--call">' +
        '<i class="fas fa-phone-alt"></i> Call Us' +
      '</a>' +
      '<button class="floating-fab__option floating-fab__option--enquiry" onclick="openFabEnquiry()">' +
        '<i class="fas fa-envelope"></i> Enquiry' +
      '</button>' +
    '</div>' +
  '</div>' +
  '<div class="modal fade" id="fabEnquiryModal" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content" style="border-radius:16px;overflow:hidden;border:none;box-shadow:0 20px 60px rgba(0,0,0,.2)">' +
    '<div class="modal-header" style="background:linear-gradient(135deg,#7c3aed,#a78bfa);border:none;padding:20px 24px;"><h5 class="modal-title text-white fw-bold" style="font-size:18px;">Send Enquiry</h5><button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button></div>' +
    '<div class="modal-body" style="padding:24px;">' +
      '<form id="fabEnquiryForm">' +
        '<input type="hidden" name="source" value="floating-enquiry"/>' +
        '<div class="mb-3"><input type="text" class="form-control" name="name" placeholder="Your Name" required style="padding:12px 14px;border-radius:10px;border:1px solid #e2e8f0;font-size:14px;"></div>' +
        '<div class="mb-3"><input type="email" class="form-control" name="email" placeholder="Email Address" required style="padding:12px 14px;border-radius:10px;border:1px solid #e2e8f0;font-size:14px;"></div>' +
        '<div class="mb-3"><input type="tel" class="form-control" name="phone" placeholder="Phone Number" required style="padding:12px 14px;border-radius:10px;border:1px solid #e2e8f0;font-size:14px;"></div>' +
        '<div class="mb-3"><textarea class="form-control" name="message" rows="3" placeholder="Your Message" style="padding:12px 14px;border-radius:10px;border:1px solid #e2e8f0;font-size:14px;"></textarea></div>' +
        '<button type="submit" class="btn w-100 text-white fw-semibold" style="background:linear-gradient(135deg,#7c3aed,#a78bfa);padding:12px;border-radius:10px;border:none;font-size:15px;">Send Message</button>' +
        '<div id="fabEnquiryMsg" style="display:none;margin-top:12px;padding:10px;border-radius:8px;text-align:center;font-size:14px;"></div>' +
      '</form>' +
    '</div>' +
  '</div></div></div>' +
  '<div class="ai-chat-widget" id="aiChatWidget">' +
    '<div class="ai-chat-header">' +
      '<span><i class="fas fa-robot" style="margin-right:8px"></i>AI Assistant</span>' +
      '<button onclick="toggleAIChat()">&times;</button>' +
    '</div>' +
    '<div class="ai-chat-messages" id="aiChatMessages">' +
      '<div class="ai-chat-msg ai-chat-msg--bot">Hi! How can I help you today?</div>' +
    '</div>' +
    '<div class="ai-chat-input">' +
      '<input type="text" id="aiChatInput" placeholder="Type your message..." onkeydown="if(event.keyCode===13)sendAIChat()">' +
      '<button onclick="sendAIChat()"><i class="fas fa-paper-plane"></i></button>' +
    '</div>' +
  '</div>';
  document.body.insertAdjacentHTML('beforeend', fabHTML);

  window.openFabEnquiry = function() {
    var modalEl = document.getElementById('fabEnquiryModal');
    if (!modalEl) return;
    if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
      var modal = new bootstrap.Modal(modalEl);
      modal.show();
    } else {
      modalEl.style.display = 'block';
      modalEl.classList.add('show');
      modalEl.style.backgroundColor = 'rgba(0,0,0,0.5)';
    }
  };

  window.toggleAIChat = function() {
    var w = document.getElementById('aiChatWidget');
    if (!w) return;
    w.classList.toggle('open');
    if (w.classList.contains('open')) {
      document.getElementById('aiChatInput').focus();
    }
  };

  window.sendAIChat = function() {
    var input = document.getElementById('aiChatInput');
    var msgs = document.getElementById('aiChatMessages');
    if (!input || !msgs || !input.value.trim()) return;
    var text = input.value.trim();
    input.value = '';
    var userDiv = document.createElement('div');
    userDiv.className = 'ai-chat-msg ai-chat-msg--user';
    userDiv.textContent = text;
    msgs.appendChild(userDiv);
    msgs.scrollTop = msgs.scrollHeight;
    var typingDiv = document.createElement('div');
    typingDiv.className = 'ai-chat-typing';
    typingDiv.textContent = 'Typing...';
    msgs.appendChild(typingDiv);
    msgs.scrollTop = msgs.scrollHeight;
    fetch('/api/ai-chat/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, history: [] }),
    }).then(function(r) { return r.json(); }).then(function(data) {
      typingDiv.remove();
      var botDiv = document.createElement('div');
      botDiv.className = 'ai-chat-msg ai-chat-msg--bot';
      botDiv.textContent = data.reply || 'Sorry, I could not process that request.';
      msgs.appendChild(botDiv);
      msgs.scrollTop = msgs.scrollHeight;
    }).catch(function() {
      typingDiv.remove();
      var botDiv = document.createElement('div');
      botDiv.className = 'ai-chat-msg ai-chat-msg--bot';
      botDiv.textContent = 'Sorry, something went wrong. Please try again.';
      msgs.appendChild(botDiv);
      msgs.scrollTop = msgs.scrollHeight;
    });
  };

  document.getElementById('fabEnquiryForm').addEventListener('submit', function(e) {
    e.preventDefault();
    var f = this;
    var btn = f.querySelector('button[type="submit"]');
    var msgDiv = document.getElementById('fabEnquiryMsg');
    var data = {
      name: f.name.value || '',
      email: f.email.value,
      phone: f.phone.value,
      message: f.message.value || '',
      source: 'floating-enquiry'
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
    fetch('/api/enquiries', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(function(r) {
      if (!r.ok) throw new Error('Server error');
      return r.json();
    }).then(function() {
      msgDiv.style.display = 'block';
      msgDiv.style.background = '#f0fff4';
      msgDiv.style.color = '#1a7d3a';
      msgDiv.innerHTML = '<strong>Thank you!</strong> We will get back to you shortly.';
      f.reset();
      btn.disabled = false;
      btn.innerHTML = 'Send Message';
    }).catch(function() {
      msgDiv.style.display = 'block';
      msgDiv.style.background = '#fff0f0';
      msgDiv.style.color = '#d33';
      msgDiv.textContent = 'Something went wrong. Please try again.';
      btn.disabled = false;
      btn.innerHTML = 'Send Message';
    });
  });

  /* ===== MOBILE HAMBURGER MENU TOGGLE ===== */
  var menuWrapper = document.querySelector('.th-menu-wrapper');
  var hamburger = document.querySelector('.th-menu-toggle-open');
  var closeBtn = menuWrapper ? menuWrapper.querySelector('.th-menu-toggle') : null;

  function openMobileMenu() {
    if (!menuWrapper) return;
    menuWrapper.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  function closeMobileMenu() {
    if (!menuWrapper) return;
    menuWrapper.classList.remove('active');
    document.body.style.overflow = '';
  }
  if (hamburger) hamburger.addEventListener('click', openMobileMenu);
  if (closeBtn) closeBtn.addEventListener('click', closeMobileMenu);
  if (menuWrapper) menuWrapper.addEventListener('click', function(e) {
    if (e.target === menuWrapper) closeMobileMenu();
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeMobileMenu();
  });

  /* ===== MOBILE SUBMENU ACCORDION (delegated) ===== */
  document.addEventListener('click', function(e) {
    var a = e.target.closest('.th-mobile-menu ul li.menu-item-has-children > a');
    if (!a) return;
    var li = a.parentElement;
    if (li.classList.contains('sub-menu-open')) {
      li.classList.remove('sub-menu-open');
    } else {
      li.classList.add('sub-menu-open');
    }
    e.preventDefault();
  });

  /* ===== DESKTOP SUBMENU FIX: ensure hover works after dynamic menu render ===== */
  var menuInitTimer = setInterval(function() {
    var desktopItems = document.querySelectorAll('.main-menu > ul > li.menu-item-has-children');
    if (!desktopItems.length) return;
    clearInterval(menuInitTimer);
    desktopItems.forEach(function(li) {
      li.addEventListener('mouseenter', function() {
        var sub = this.querySelector(':scope > ul.sub-menu');
        if (sub) { sub.style.visibility = 'visible'; sub.style.opacity = '1'; sub.style.pointerEvents = 'auto'; sub.style.zIndex = '99999'; }
      });
      li.addEventListener('mouseleave', function() {
        var sub = this.querySelector(':scope > ul.sub-menu');
        if (sub) { sub.style.visibility = 'hidden'; sub.style.opacity = '0'; sub.style.pointerEvents = 'none'; }
      });
    });
  }, 200);
})();
</script>`