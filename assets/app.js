/* FPPI site — motion + interactions (vanilla, no dependencies) */
(() => {
  const d = document, w = window;
  const reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];

  /* ---- Messenger CTAs: carry the button's ref + UTM so FPPI can see where chats come from ---- */
  const PAGE = 'FPPIFashionPhotographyPH';
  const qs = new URLSearchParams(location.search);
  const utm = ['utm_campaign', 'utm_content'].map(k => qs.get(k)).filter(Boolean).join('_');
  $$('a.cta').forEach(a => {
    const ref = ['site', a.dataset.ref, utm].filter(Boolean).join('_').replace(/[^\w-]/g, '').slice(0, 60);
    const url = 'https://m.me/' + PAGE + '?ref=' + encodeURIComponent(ref);
    a.href = url;
    a.addEventListener('click', e => {
      if (!w.fbq) return;                       // Pixel not installed yet: plain link
      e.preventDefault(); w.fbq('track', 'Contact');
      setTimeout(() => { location.href = url; }, 250);
    });
  });

  /* ---- header: solid on scroll, progress bar, sticky CTA, active nav ---- */
  const head = $('#head'), prog = $('#progress'), sticky = $('#sticky'), hero = $('.hero');
  let ticking = false;
  const onScroll = () => {
    const y = w.scrollY, h = d.documentElement.scrollHeight - innerHeight;
    head.classList.toggle('solid', y > 30);
    prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    parallax(y);
    ticking = false;
  };
  w.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  // sticky bar appears once the hero buttons scroll out of view (and only below them)
new IntersectionObserver(([e]) => sticky.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0 && !d.body.classList.contains('menu-open'))).observe($('.hero .btn-row'));

  const links = $$('.nav a');
  const secObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(l => l.classList.toggle('on', l.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => secObs.observe(s));

  /* ---- mobile menu ---- */
  const burger = $('#burger'), mmenu = $('#mmenu');
  const setMenu = open => {
    d.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mmenu.setAttribute('aria-hidden', !open);
    d.body.style.overflow = open ? 'hidden' : '';
    if (open) sticky.classList.remove('show');
  };
  burger.addEventListener('click', () => setMenu(!d.body.classList.contains('menu-open')));
  $$('a[href^="#"]', mmenu).forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); setMenu(false);
    const t = $(a.getAttribute('href'));
    setTimeout(() => { history.replaceState(null, '', a.getAttribute('href')); t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }, 30);
  }));
  $$('a.cta', mmenu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && d.body.classList.contains('menu-open')) setMenu(false); });

  /* ---- parallax (transform only, rAF) ---- */
  const px = reduce ? [] : $$('[data-parallax]');
  function parallax() {
    for (const el of px) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) continue;
      const mid = r.top + r.height / 2 - innerHeight / 2;
      el.style.transform = `translate3d(0,${(mid * +el.dataset.parallax).toFixed(1)}px,0)` + (el.classList.contains('shot-small') ? ' rotate(-3deg)' : '');
    }
  }
  // the small hero shot animates in with CSS first; hand transform to parallax after
  const small = $('.shot-small');
  if (small) small.addEventListener('animationend', () => { small.style.opacity = 1; small.style.animation = 'none'; parallax(); });
  onScroll();

  /* ---- reveal on scroll ---- */
  const rv = $$('.rv, .rv-img');
  if (reduce || !('IntersectionObserver' in w)) rv.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(el => io.observe(el));
  }

  /* ---- count-up stats ---- */
  const counters = $$('[data-count]');
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1400;
    cio.unobserve(el);
    if (reduce) return;
    const step = t => { const p = Math.min(1, (t - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - p, 3))); el.textContent = v; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  counters.forEach(c => cio.observe(c));

  /* ---- brand film: load + play only on tap ---- */
  const film = $('#film');
  if (film) film.addEventListener('click', () => {
    if ($('video', film)) return;
    const v = d.createElement('video');
    v.src = 'assets/fppi-film.mp4'; v.controls = true; v.playsInline = true; v.autoplay = true; v.poster = 'assets/fppi-film-poster.webp';
    v.setAttribute('title', 'FPPI opener film');
    film.innerHTML = ''; film.appendChild(v); film.style.cursor = 'auto';
    v.play().catch(() => {});
  }, { once: false });

  /* ---- gallery filter ---- */
  const tiles = $$('#gallery .tile');
  $$('.chip').forEach(ch => ch.addEventListener('click', () => {
    $$('.chip').forEach(c => c.setAttribute('aria-pressed', c === ch));
    const f = ch.dataset.f; let i = 0;
    tiles.forEach(t => {
      const show = f === 'all' || t.dataset.cat === f;
      t.classList.toggle('hide', !show);
      t.classList.remove('pop');
      if (show && !reduce) { void t.offsetWidth; t.style.animationDelay = (i++ * 45) + 'ms'; t.classList.add('pop'); }
    });
  }));

  /* ---- lightbox ---- */
  const lb = $('#lb'), lbImg = $('#lb-img'), lbCap = $('#lb-cap'), lbN = $('#lb-n');
  let cur = 0, lastFocus = null;
  const visible = () => tiles.filter(t => !t.classList.contains('hide'));
  const show = i => {
    const list = visible(); cur = (i + list.length) % list.length;
    const t = list[cur], img = $('img', t);
    lbImg.style.animation = 'none'; void lbImg.offsetWidth; lbImg.style.animation = '';
    lbImg.src = t.dataset.full; lbImg.alt = img.alt;
    lbCap.textContent = $('.meta', t).lastChild.textContent;
    lbN.textContent = String(cur + 1).padStart(2, '0') + ' / ' + String(list.length).padStart(2, '0');
    const nx = list[(cur + 1) % list.length]; (new Image()).src = nx.dataset.full; // preload next
  };
  const open = t => { lastFocus = t; lb.classList.add('open'); d.body.style.overflow = 'hidden'; show(visible().indexOf(t)); $('.x', lb).focus(); };
  const close = () => { lb.classList.remove('open'); d.body.style.overflow = ''; lbImg.removeAttribute('src'); if (lastFocus) lastFocus.focus(); };
  tiles.forEach(t => t.addEventListener('click', () => open(t)));
  $('.x', lb).addEventListener('click', close);
  $('.prev', lb).addEventListener('click', () => show(cur - 1));
  $('.next', lb).addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.tagName === 'FIGURE') close(); });
  d.addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') show(cur + 1);
    else if (e.key === 'ArrowLeft') show(cur - 1);
    else if (e.key === 'Tab') { // keep focus inside the viewer
      const f = $$('button', lb), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  let sx = 0;
  lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); }, { passive: true });

  /* ---- countdown to 5 years strong: June 28, 2027, Manila time ---- */
  const target = new Date('2027-06-28T00:00:00+08:00').getTime();
  const units = { d: $('[data-u="d"]'), h: $('[data-u="h"]'), m: $('[data-u="m"]'), s: $('[data-u="s"]') };
  const set = (el, v) => { if (el.textContent !== v) { el.textContent = v; if (!reduce) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); } } };
  const tick = () => {
    let ms = target - Date.now();
    if (ms <= 0) {
      $('#count').hidden = true; $('.dates').hidden = true;
      $('#five-h').innerHTML = 'FPPI is <em class="gold-text">five years strong.</em>';
      $('#five-note').textContent = 'Thank you to every photographer, model, designer and partner who built FPPI with us since June 28, 2022.';
      return clearInterval(timer);
    }
    const dd = Math.floor(ms / 864e5); ms -= dd * 864e5;
    const hh = Math.floor(ms / 36e5); ms -= hh * 36e5;
    const mm = Math.floor(ms / 6e4); ms -= mm * 6e4;
    set(units.d, String(dd)); set(units.h, String(hh).padStart(2, '0')); set(units.m, String(mm).padStart(2, '0')); set(units.s, String(Math.floor(ms / 1e3)).padStart(2, '0'));
  };
  const timer = setInterval(tick, 1000); tick();

  /* ---- viewfinder cursor (mouse + motion allowed only) ---- */
  if (!reduce && w.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const c = $('#cursor'); let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, on = false;
    d.addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; if (!on) { on = true; d.body.classList.add('has-cursor'); loop(); } }, { passive: true });
    d.addEventListener('mouseleave', () => d.body.classList.remove('has-cursor'));
    d.addEventListener('mouseenter', () => on && d.body.classList.add('has-cursor'));
    d.addEventListener('mouseover', e => c.classList.toggle('big', !!e.target.closest('.tile,.film,.hero-visual,.frame')));
    function loop() { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; c.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(loop); }
  }

  /* ---- misc ---- */
  $('#yr').textContent = new Date().getFullYear();
})();
