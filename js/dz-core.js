/* ═══════════════════════════════════════════════════════════════
   DILI-ZONE — shared behaviour (loaded on every page, deferred)
   Header + mobile menu, vendor application form, quote/request
   form, footer year, image + reveal safety nets, toast.
   Site-wide settings live in the DZ object just below.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── Site-wide settings: change here, every page follows ── */
  var DZ = (window.DZ = window.DZ || {});
  DZ.SHEET_URL = 'https://script.google.com/macros/s/AKfycbx8VuBmrkDKAvPieeqXtB3Sk9ctbDGVt8HSxoBp9-03ui_V9MXoVuMZ96rlm7ytTdrb/exec';
  DZ.TIMEZONE = 'Africa/Kigali';
  DZ.WHATSAPP = '250787011730';

  /** Kigali-time timestamp used by every form. */
  DZ.timestamp = function () {
    try {
      return new Date().toLocaleString('en-GB', { timeZone: DZ.TIMEZONE });
    } catch (e) {
      return new Date().toLocaleString('en-GB');
    }
  };

  /** Escape text before putting it into HTML. */
  DZ.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /** Small non-blocking message instead of alert(). */
  DZ.toast = function (msg, isError) {
    var t = document.querySelector('.dz-toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'dz-toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.toggle('err', !!isError);
    requestAnimationFrame(function () { t.classList.add('show'); });
    clearTimeout(DZ._toastTimer);
    DZ._toastTimer = setTimeout(function () { t.classList.remove('show'); }, 4200);
  };

  /**
   * POST a plain object to the Google Sheet.
   * The request is sent "no-cors", so the browser cannot read the reply:
   * a resolved promise means "sent", a rejected one means "no connection".
   */
  DZ.send = function (fields) {
    if (!navigator.onLine) return Promise.reject(new Error('offline'));
    var data = Object.assign({ Timestamp: DZ.timestamp() }, fields);
    return fetch(DZ.SHEET_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(data).toString()
    });
  };

  /* ── broken-image fallback: a branded placeholder instead of a broken icon ── */
  var PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#162459"/><stop offset="1" stop-color="#0b1640"/></linearGradient></defs>' +
    '<rect width="400" height="300" fill="url(#g)"/>' +
    '<rect x="168" y="112" width="64" height="64" rx="16" fill="#f5c518"/>' +
    '<text x="200" y="154" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="26" fill="#0b1640">DZ</text>' +
    '</svg>');
  function fixImg(img) {
    if (!img || img.dataset.dzFallback) return;
    img.dataset.dzFallback = '1';
    img.removeAttribute('srcset');
    img.src = PLACEHOLDER;
  }
  document.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'IMG' && e.target.getAttribute('src')) fixImg(e.target);
  }, true);
  window.addEventListener('load', function () {
    document.querySelectorAll('img').forEach(function (img) {
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fixImg(img);
    });
  });

  /* ══════════════════════════════════════════════════════════
     SHARED MODAL  (one implementation for the whole site)
     ══════════════════════════════════════════════════════════ */
  var openCount = 0;
  var lastFocus = null;

  function buildModal(id, title, subtitle) {
    var m = document.getElementById(id);
    if (m) return m;
    m = document.createElement('div');
    m.id = id;
    m.className = 'dz-modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-labelledby', id + 'Title');
    m.innerHTML =
      '<div class="dz-modal-box">' +
      '<div class="dz-modal-head"><button type="button" class="dz-modal-close" aria-label="Close">&times;</button>' +
      '<h2 id="' + id + 'Title"></h2><p></p></div>' +
      '<div class="dz-modal-body"></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) {
      if (e.target === m || e.target.closest('.dz-modal-close') || e.target.closest('[data-dz-close]')) hideModal(m);
    });
    setHead(m, title, subtitle);
    return m;
  }

  function setHead(m, title, subtitle) {
    m.querySelector('.dz-modal-head h2').textContent = title;
    m.querySelector('.dz-modal-head p').textContent = subtitle || '';
  }

  function showModal(m) {
    if (m.classList.contains('open')) return;
    lastFocus = document.activeElement;
    m.classList.add('open');
    openCount++;
    document.body.style.overflow = 'hidden';
    var first = m.querySelector('input:not([readonly]),select,textarea');
    if (first) setTimeout(function () { first.focus(); }, 60);
  }

  function hideModal(m) {
    if (!m || !m.classList.contains('open')) return;
    m.classList.remove('open');
    openCount = Math.max(0, openCount - 1);
    /* keep the scroll lock if a page-level modal is still open underneath */
    var pageModal = document.querySelector('.mov.open, .modal.open, .form-modal.open, .v-modal-ov.open, .modal-overlay.open, [role="dialog"].open');
    if (openCount === 0 && !pageModal) document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function successHTML(title, text) {
    return '<div class="dz-success"><div class="dz-tick" aria-hidden="true">&#10003;</div>' +
      '<h3>' + DZ.esc(title) + '</h3><p>' + DZ.esc(text) + '</p>' +
      '<button type="button" class="dz-btn" data-dz-close style="max-width:220px;margin:0 auto">Done</button></div>';
  }

  /** Wire a form: disable the button, send, show success or a real error. */
  function wireForm(m, toFields, successTitle, successText) {
    var form = m.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('.dz-btn');
      var err = form.querySelector('.dz-form-error');
      var label = btn.innerHTML;
      err.hidden = true;
      btn.disabled = true;
      btn.textContent = 'Sending…';
      DZ.send(toFields(new FormData(form))).then(function () {
        m.querySelector('.dz-modal-body').innerHTML = successHTML(successTitle, successText);
      }).catch(function () {
        err.textContent = 'We could not send this — please check your internet connection and try again, or message us on WhatsApp.';
        err.hidden = false;
        btn.disabled = false;
        btn.innerHTML = label;
      });
    });
  }

  var PHONE_ATTRS = 'type="tel" inputmode="tel" autocomplete="tel" required minlength="9" maxlength="16" pattern="[+0-9 ]{9,16}" placeholder="078 000 0000" title="Phone number, e.g. 078 000 0000 or +250 78 000 0000"';

  /* ── Vendor application ── */
  DZ.openVendorModal = function () {
    var m = buildModal('dzVendorModal', 'Become a Vendor', 'List your promotions on Dili-Zone and reach customers across Kigali.');
    m.querySelector('.dz-modal-body').innerHTML =
      '<form class="dz-form">' +
      '<div class="dz-row">' +
      '<label>First name *<input name="firstName" required autocomplete="given-name" placeholder="e.g. Aline"></label>' +
      '<label>Last name *<input name="lastName" required autocomplete="family-name" placeholder="e.g. Uwase"></label>' +
      '</div>' +
      '<label>Business / company name *<input name="businessName" required autocomplete="organization" placeholder="e.g. Kigali Fresh Market"></label>' +
      '<label>Business sector *<select name="sector" required>' +
      '<option value="">Select your sector</option>' +
      '<option>Restaurants &amp; Bars</option><option>Hotels &amp; Accommodation</option>' +
      '<option>Supermarkets &amp; Grocery</option><option>Shops &amp; Retail</option>' +
      '<option>Services</option><option>Industries &amp; Manufacturing</option><option>Other</option>' +
      '</select></label>' +
      '<div class="dz-row">' +
      '<label>Email *<input type="email" name="email" required autocomplete="email" placeholder="you@business.com"></label>' +
      '<label>Phone / WhatsApp *<input name="phone" ' + PHONE_ATTRS + '></label>' +
      '</div>' +
      '<label>Business location<input name="address" autocomplete="street-address" placeholder="e.g. KN 4 Ave, Kiyovu, Kigali"></label>' +
      '<label>What would you like to promote?<textarea name="reason" placeholder="Tell us about your business and your current offers…"></textarea></label>' +
      '<p class="dz-form-error" role="alert" hidden></p>' +
      '<button type="submit" class="dz-btn">Submit application</button>' +
      '<p class="dz-form-note">We only use these details to contact you about your listing.</p>' +
      '</form>';
    wireForm(m, function (fd) {
      return {
        page: 'VendorApplication',
        'First Name': fd.get('firstName') || '',
        'Last Name': fd.get('lastName') || '',
        'Business Name': fd.get('businessName') || '',
        Sector: fd.get('sector') || '',
        Email: fd.get('email') || '',
        Phone: "'" + (fd.get('phone') || ''),
        Address: fd.get('address') || '',
        Reason: fd.get('reason') || ''
      };
    }, 'Application sent', 'Thank you! Our team will review it and contact you within 24–48 hours.');
    showModal(m);
  };
  DZ.closeVendorModal = function () { hideModal(document.getElementById('dzVendorModal')); };

  /**
   * Generic request / quote form.
   * DZ.openRequest({ page:'Industries', title:'Request a quote', subject:'Bulk cement deal', vendor:'Kigali Cement Corp', company:true })
   * `page` picks the tab in the Google Sheet. Both the tab-specific keys and the
   * generic keys are sent, so nothing is lost whichever tab receives the row.
   */
  DZ.openRequest = function (o) {
    o = o || {};
    var m = buildModal('dzRequestModal', '', '');
    setHead(m, o.title || 'Send a request', o.subtitle || 'Leave your details and we will connect you with the business.');
    m.querySelector('.dz-modal-body').innerHTML =
      '<form class="dz-form">' +
      (o.subject ? '<label>Request<input class="dz-readonly" name="subject" readonly value="' + DZ.esc(o.subject) + '"></label>' : '') +
      '<div class="dz-row">' +
      '<label>Full name *<input name="name" required autocomplete="name" placeholder="Your name"></label>' +
      '<label>Phone / WhatsApp *<input name="phone" ' + PHONE_ATTRS + '></label>' +
      '</div>' +
      '<div class="dz-row">' +
      '<label>Email' + (o.emailRequired ? ' *' : '') + '<input type="email" name="email" ' + (o.emailRequired ? 'required ' : '') + 'autocomplete="email" placeholder="you@email.com"></label>' +
      (o.company ? '<label>Company<input name="company" autocomplete="organization" placeholder="Company name"></label>' : '<label>Location<input name="address" placeholder="e.g. Kimironko, Kigali"></label>') +
      '</div>' +
      '<label>' + DZ.esc(o.detailsLabel || 'Details') + '<textarea name="details" placeholder="' + DZ.esc(o.detailsPlaceholder || 'Quantities, dates or anything else we should know…') + '"></textarea></label>' +
      '<p class="dz-form-error" role="alert" hidden></p>' +
      '<button type="submit" class="dz-btn">' + DZ.esc(o.button || 'Send request') + '</button>' +
      '<p class="dz-form-note">You pay the business directly — Dili-Zone never takes payment online.</p>' +
      '</form>';
    wireForm(m, function (fd) {
      var phone = "'" + (fd.get('phone') || '');
      var subject = fd.get('subject') || o.subject || '';
      var details = fd.get('details') || '';
      return {
        page: o.page || 'General',
        /* tab-specific keys */
        customerName: fd.get('name') || '',
        customerPhone: phone,
        customerEmail: fd.get('email') || '',
        companyName: fd.get('company') || o.vendor || '',
        dealName: subject,
        requestDetails: details,
        /* generic keys (General_Inquiries / Shops / fallback) */
        'First Name': fd.get('name') || '',
        'Business Name': o.vendor || fd.get('company') || '',
        Sector: o.sector || o.page || 'Request',
        Email: fd.get('email') || '',
        Phone: phone,
        Address: fd.get('address') || '',
        Reason: [subject, details].filter(Boolean).join(' — ')
      };
    }, o.successTitle || 'Request sent', o.successText || 'Thank you! We will get back to you shortly.');
    showModal(m);
  };

  /* every page calls these names from its buttons */
  window.openVendorModal = DZ.openVendorModal;
  window.closeVendorModal = DZ.closeVendorModal;

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    var header = document.getElementById('dzHeader');
    var burger = document.getElementById('dzBurger');
    var wrap = document.getElementById('dzNav');
    var overlay = document.getElementById('dzOverlay');

    /* page scripts may have defined their own; the shared ones win */
    window.openVendorModal = DZ.openVendorModal;
    window.closeVendorModal = DZ.closeVendorModal;
    var legacy = document.getElementById('vendorModal');
    if (legacy) legacy.remove();

    /* ── header: solid once scrolled ── */
    if (header) {
      var onScroll = function () { header.classList.toggle('dz-scrolled', window.scrollY > 24); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    /* ── mobile menu ── */
    var setMenu = function () {};
    if (burger && wrap) {
      setMenu = function (open) {
        wrap.classList.toggle('open', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (overlay) overlay.classList.toggle('open', open);
        if (openCount === 0) document.body.style.overflow = open ? 'hidden' : '';
      };
      burger.addEventListener('click', function () { setMenu(!wrap.classList.contains('open')); });
      if (overlay) overlay.addEventListener('click', function () { setMenu(false); });
      wrap.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
      window.matchMedia('(min-width: 1081px)').addEventListener('change', function (mq) { if (mq.matches) setMenu(false); });
    }

    /* ── highlight the current page in the nav ── */
    var here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('.dz-nav a[href]').forEach(function (a) {
      var target = a.getAttribute('href').split('#')[0].toLowerCase();
      if (target && target === here) a.setAttribute('aria-current', 'page');
    });

    /* ── "Become a Vendor" links ── */
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-dz-vendor]');
      if (!a) return;
      e.preventDefault();
      setMenu(false);
      DZ.openVendorModal();
    });
    if (location.hash === '#vendor') setTimeout(DZ.openVendorModal, 300);

    /* ── footer year ── */
    document.querySelectorAll('[data-dz-year]').forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });

    /* ── Escape closes the menu and any open modal ── */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var open = document.querySelector('.dz-modal.open');
      if (open) { hideModal(open); return; }
      if (wrap && wrap.classList.contains('open')) { setMenu(false); burger.focus(); return; }
      ['closeDealFormModal', 'closeDetailsModal', 'closeModal'].forEach(function (fn) {
        try { if (typeof window[fn] === 'function') window[fn](); } catch (err) { /* page-specific signature */ }
      });
    });

    /* ── reveal safety net ──────────────────────────────────────
       Pages hide content (opacity:0) until an IntersectionObserver
       fires. If that never happens (old browser, script error,
       background tab) the page would look empty — so anything
       on screen that is still hidden is simply shown.            */
    var REVEAL = '.reveal,.reveal-left,.reveal-right,.reveal-scale,.fade-up,.fade-in,.fade-scale,.fade-left,.fade-right,.fu';
    var revealAll = function () { document.documentElement.classList.add('dz-reveal-all'); };
    if (!('IntersectionObserver' in window)) revealAll();
    window.addEventListener('error', function (e) { if (e.error) revealAll(); });
    var sweep = function () {
      var vh = window.innerHeight;
      document.querySelectorAll(REVEAL).forEach(function (el) {
        var r = el.getBoundingClientRect();
        /* on screen, or already scrolled past */
        if (r.top < vh && (r.width || r.height)) el.classList.add('visible', 'on');
      });
    };
    var sweepTimer;
    window.addEventListener('scroll', function () {
      clearTimeout(sweepTimer);
      sweepTimer = setTimeout(sweep, 400);
    }, { passive: true });
    setTimeout(sweep, 1200);
  });
})();
