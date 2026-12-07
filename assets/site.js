/* Stud Finder Construction — shared behaviour for every page. */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Header: transparent over the hero, solid once you scroll. */
  var header = document.getElementById('siteHeader');
  if (header) {
    var scrolled = false; // hysteresis so small scrolls near the top don't flicker
    var update = function () {
      var y = window.scrollY;
      scrolled = scrolled ? y > 20 : y > 80;
      header.classList.toggle('scrolled', scrolled);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    requestAnimationFrame(function () { requestAnimationFrame(function () { header.classList.remove('no-anim'); }); });
  }

  /* Mobile menu. */
  var burger = document.getElementById('navBurger');
  var menu = document.getElementById('mobileMenu');
  if (burger && menu) {
    var setOpen = function (open) {
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.classList.toggle('open', open);
      menu.toggleAttribute('inert', !open);
      document.body.classList.toggle('menu-open', open);
    };
    menu.setAttribute('inert', '');
    burger.addEventListener('click', function () { setOpen(burger.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) setOpen(false); });
  }

  /* Home hero: three slides, about 6 seconds each, with arrows, dots and pause. */
  var hero = document.querySelector('[data-hero]');
  if (hero) {
    var slides = hero.querySelectorAll('.hero-slide');
    var msgs = hero.querySelectorAll('.hero-msg');
    var dots = hero.querySelectorAll('.hero-dots button');
    var pauseBtn = hero.querySelector('[data-hero-pause]');
    var current = 0, timer = null, playing = !reduceMotion, hovering = false;
    var DELAY = 6000;
    var show = function (n) {
      current = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('is-active', i === current); });
      msgs.forEach(function (m, i) { m.classList.toggle('is-active', i === current); m.setAttribute('aria-hidden', i === current ? 'false' : 'true'); });
      dots.forEach(function (d, i) { d.setAttribute('aria-current', i === current ? 'true' : 'false'); });
    };
    var schedule = function () {
      clearInterval(timer);
      if (playing && !hovering) timer = setInterval(function () { show(current + 1); }, DELAY);
    };
    var setPlaying = function (p) {
      playing = p;
      if (!pauseBtn) { schedule(); return; }
      pauseBtn.setAttribute('aria-label', p ? 'Pause slideshow' : 'Play slideshow');
      pauseBtn.querySelector('.i-pause').style.display = p ? '' : 'none';
      pauseBtn.querySelector('.i-play').style.display = p ? 'none' : '';
      schedule();
    };
    hero.querySelector('[data-hero-prev]').addEventListener('click', function () { show(current - 1); schedule(); });
    hero.querySelector('[data-hero-next]').addEventListener('click', function () { show(current + 1); schedule(); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { show(i); schedule(); }); });
    if (pauseBtn) pauseBtn.addEventListener('click', function () { setPlaying(!playing); });
    hero.addEventListener('mouseenter', function () { hovering = true; schedule(); });
    hero.addEventListener('mouseleave', function () { hovering = false; schedule(); });
    hero.addEventListener('focusin', function () { hovering = true; schedule(); });
    hero.addEventListener('focusout', function () { hovering = false; schedule(); });
    // swipe on phones
    var x0 = null;
    hero.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) { show(current + (dx < 0 ? 1 : -1)); schedule(); }
    });
    show(0);
    setPlaying(playing);
  }

  /* Project slider on the home page. */
  document.querySelectorAll('[data-slider]').forEach(function (wrap) {
    var track = wrap.querySelector('.slider-track');
    var prev = wrap.querySelector('[data-prev]');
    var next = wrap.querySelector('[data-next]');
    var step = function () { var c = track.children[0]; return c ? c.getBoundingClientRect().width + 24 : 300; };
    var sync = function () {
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4;
    };
    prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' }); });
    track.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  });

  /* Forms: send to Formspree without leaving the page, then show the thank-you message.
     Without JavaScript the form still posts normally to the same address. */
  document.querySelectorAll('form[data-form]').forEach(function (form) {
    var status = form.querySelector('.form-status');
    var button = form.querySelector('button[type="submit"]');
    var done = form.parentElement.querySelector('.form-done');
    var label = button.textContent;
    var FAIL = 'Your message didn’t send. Check your connection and try again, or email us at <a href="mailto:info@studfindersb.com">info@studfindersb.com</a>.';

    var fieldError = function (input, msg) {
      var id = input.id + '-err';
      var el = document.getElementById(id);
      if (!msg) { input.removeAttribute('aria-invalid'); if (el) el.remove(); return; }
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', id);
      if (!el) { el = document.createElement('span'); el.id = id; el.className = 'field-error'; input.insertAdjacentElement('afterend', el); }
      el.textContent = msg;
    };
    var messageFor = function (input) {
      if (input.validity.valueMissing) return input.dataset.required || 'Fill in this field.';
      if (input.validity.typeMismatch) return 'Enter an email address like name@example.com.';
      return '';
    };
    form.setAttribute('novalidate', '');
    form.querySelectorAll('input, select, textarea').forEach(function (input) {
      input.addEventListener('input', function () { if (input.getAttribute('aria-invalid')) fieldError(input, messageFor(input)); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      form.querySelectorAll('input, select, textarea').forEach(function (input) {
        if (input.type === 'hidden' || input.classList.contains('hp-input')) return;
        var msg = messageFor(input);
        fieldError(input, msg);
        if (msg && !first) first = input;
      });
      if (first) { first.focus(); return; }

      status.className = 'form-status';
      status.textContent = '';
      button.disabled = true;
      button.textContent = 'Sending…';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (res) {
          if (res.ok) {
            form.hidden = true;
            done.hidden = false;
            done.focus();
            return;
          }
          return res.json().catch(function () { return null; }).then(function (data) {
            status.className = 'form-status is-error';
            status.innerHTML = data && data.errors ? data.errors.map(function (x) { return x.message; }).join(' ') : FAIL;
          });
        })
        .catch(function () {
          status.className = 'form-status is-error';
          status.innerHTML = FAIL;
        })
        .finally(function () { button.disabled = false; button.textContent = label; });
    });

    var file = form.querySelector('input[type="file"]');
    if (file) {
      var nameEl = form.querySelector('[data-file-name]');
      file.addEventListener('change', function () { nameEl.textContent = file.files[0] ? 'Attached: ' + file.files[0].name : ''; });
    }
  });
})();

/* contact.html?service=adu preselects the service in the form. */
(function () {
  var want = new URLSearchParams(location.search).get('service');
  var sel = want && document.querySelector('form[data-form] select[name="service"]');
  if (!sel) return;
  Array.prototype.forEach.call(sel.options, function (o) { if (o.dataset.key === want) sel.value = o.value; });
})();
