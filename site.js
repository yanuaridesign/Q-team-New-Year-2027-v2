// Q-team · Новорічний корпоратив 2027
// Every Figma frame is a 1920 px canvas zoomed to the window width (--z).
// All coordinates below are in those canvas pixels.
(function () {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.22,1,.36,1)', POP = 'cubic-bezier(.34,1.56,.64,1)';
  const $ = id => document.querySelector(`[data-node-id="${id}"]`);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let Z = 1;
  let HOSTS_ALL = [], QUIZ_Q = [];   // shared by the desktop blocks and their phone versions

  // frames are zoomed to the window width; set first, so the first screen below is measured at its real size
  let ZM = 1;
  const isMobile = () => root.clientWidth < 600;
  const forcedW = +new URLSearchParams(location.search).get('w');   // ?w=390: preview a phone width in a wide window
  if (forcedW) { root.style.width = forcedW + 'px'; root.style.overflowX = 'hidden'; }
  function fit() {
    const w = forcedW || root.clientWidth;
    Z = w / 1920; root.style.setProperty('--z', Z.toFixed(5));
    ZM = w / 390;   /* the phone frame fills the screen (up to 599 px, then the tablet frame takes over) */ root.style.setProperty('--zm', ZM.toFixed(5));
    root.style.setProperty('--zt', (w / 768).toFixed(5));   // tablet frames (600–1179 px)
  }
  fit();
  addEventListener('resize', fit);

  /* ---------- first screen: the hero shown at this width loads its pictures at once.
     Every picture ships with loading="lazy", which would hold back the polaroids until the browser gets round to them.
     The desktop tree (1180 px and up) flies in photo by photo, so all of its pictures load before the preloader lifts
     and none flies in blank. The tablet and phone trees stand still and their frames run far below the fold,
     so only the pictures on the first screen are waited for; the rest stay lazy, as do the hidden layouts ---------- */
  const heroSec = [...document.querySelectorAll('#top, #top-t, #top-m')].find(s => s.offsetParent);
  const heroPics = !heroSec ? [] : heroSec.id === 'top' ? [...heroSec.querySelectorAll('img')]
    : [...heroSec.querySelectorAll('img')].filter(i => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
  heroPics.forEach(i => { i.loading = 'eager'; i.fetchPriority = 'high'; });

  /* ---------- preloader: the pink ring stays until every picture of the first screen and the fonts are in
     (at least 0.9 s, at most 6 s), then the white turns into the page colour and the page shows ---------- */
  const preDone = (function () {
    const el = document.getElementById('qpre'); if (!el) return Promise.resolve();
    const t0 = window.QPRE_T || Date.now();
    const pics = heroPics;
    const ok = im => im.complete ? Promise.resolve() : new Promise(r => { im.addEventListener('load', r); im.addEventListener('error', r); });
    const ready = Promise.all(pics.map(ok)).then(() => document.fonts && document.fonts.ready)
      .then(() => wait(Math.max(0, 900 - (Date.now() - t0))));
    return Promise.race([ready, wait(Math.max(0, 6000 - (Date.now() - t0)))]).then(() => {
      el.firstElementChild.style.opacity = 0;
      el.style.backgroundColor = getComputedStyle(root).getPropertyValue('--bg').trim() || '#fbfaf7';
      setTimeout(() => { el.style.opacity = 0; el.style.pointerEvents = 'none'; }, 380);
      setTimeout(() => el.remove(), 900);
      return wait(380);
    });
  })();

  /* ---------- sharp vectors: brush strokes load as light webp drawn at 4x; once the page is in, one that comes on screen
     bigger than its webp can show sharply on this display is swapped for its SVG (150-400 KB each, so only when needed) ---------- */
  (function crisp() {
    const imgs = [...document.querySelectorAll('img[data-svg]')]; if (!imgs.length || !window.IntersectionObserver) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const im = e.target, r = e.boundingClientRect; io.unobserve(im);
      if (r.width < 40 && r.height < 40) return;
      if (im.naturalWidth && im.naturalWidth >= r.width * (devicePixelRatio || 1)) return;
      const v = new Image(); v.onload = () => { im.src = v.src; }; v.src = im.dataset.svg;
    }), { rootMargin: '300px 0px' });
    const loaded = new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }));
    Promise.all([preDone, loaded]).then(() => setTimeout(() => imgs.forEach(i => io.observe(i)), 800));
  })();

  // one rAF loop for everything bound to scroll
  const onFrame = [];
  let dirty = true;
  addEventListener('scroll', () => { dirty = true; }, { passive: true });
  addEventListener('resize', () => { dirty = true; });
  (function loop() { onFrame.forEach(f => f(dirty)); dirty = false; requestAnimationFrame(loop); })();

  // a display:contents group cannot move: animate its element children instead
  function boxes(el) {
    if (!el) return [];
    return getComputedStyle(el).display === 'contents' ? [...el.children].flatMap(boxes) : [el];
  }
  function button(el, label, fn) {
    el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', label);
    el.addEventListener('click', fn);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
  }

  /* ---------- leads go where the Tilda pop-up form sends (#popup:callback) ----------
     On Tilda the quiz fills that form (name, phone, the answers as extra fields) and presses its button:
     Tilda checks it, sends it to every service connected to the form and opens its thank-you page.
     Without a Tilda form (the bare Vercel site) the data goes to QTEAM_FORM_ENDPOINT, if one is set. */
  // The quiz sends from its own hidden Tilda form, the way the Fort Boyard quiz does (q-team.events/fort).
  // Answers added to the pop-up form never reached the managers: only the fields of that Tilda block did.
  // Receivers, thank-you page and analytics event are taken from the pop-up form. Resolves true when Tilda accepted the lead.
  function sendQuizForm(popForm, id, title, fields) {
    const all = document.getElementById('allrecords');
    const old = document.getElementById(id + '-wrap'); if (old) old.remove();
    const wrap = document.createElement('div'); wrap.id = id + '-wrap'; wrap.style.display = 'none';
    const form = document.createElement('form');
    form.id = id; form.className = 't-form js-form-proccess';
    const at = { name: id, role: 'form', method: 'POST', action: '#', 'data-formactiontype': '2', 'data-inputbox': '.t-input-group' };
    Object.keys(at).forEach((k) => form.setAttribute(k, at[k]));
    const add = (n, v, c) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = n; i.value = v; if (c) i.className = c; form.appendChild(i); };
    popForm.querySelectorAll('input[name="formservices[]"]').forEach((i) => add('formservices[]', i.value, 'js-formaction-services'));
    add('tildaspec-formname', title);
    Object.keys(fields).forEach((n) => { if (fields[n]) add(n, fields[n]); });
    form.insertAdjacentHTML('beforeend', '<div class="js-errorbox-all t-form__errorbox-wrapper" style="display:none"><div class="t-form__errorbox-text"></div></div><div class="js-successbox t-form__successbox" style="display:none"></div><button type="submit" class="t-submit"></button>');
    wrap.appendChild(form); (popForm.closest('.t-rec') || document.body).appendChild(wrap);   // Tilda's script needs a record around the form
    return new Promise((res) => {
      form.addEventListener('tildaform:aftersuccess', () => {
        (window.dataLayer = window.dataLayer || []).push({ event: 'submit_' + popForm.id });
        const ty = popForm.getAttribute('data-success-url');
        if (ty) setTimeout(() => { location.href = ty; }, 800);
        res(true);
      });
      form.addEventListener('tildaform:aftererror', () => res(false));
      setTimeout(() => res(false), 20000);   // no answer from Tilda: never claim success
      try { window.tildaForm.send(form, form.querySelector('.t-submit'), 2, all && all.getAttribute('data-tilda-formskey')); } catch (_) { res(false); }
    });
  }
  const quizPhone = (v) => {
    const d = v.replace(/\D/g, '').replace(/^(38)?0?(?=\d{9}$)/, '');
    return d.length === 9 ? '+38 (0' + d.slice(0, 2) + ') ' + d.slice(2, 5) + '-' + d.slice(5, 7) + '-' + d.slice(7) : v;
  };
  async function sendLead(d) {
    const tf = document.querySelector(`.t-popup[data-tooltip-hook="${window.QTEAM_POPUP || '#popup:callback'}"] form.t-form`) || document.querySelector('#allrecords form.t-form');
    if (!tf) {
      if (window.QTEAM_FORM_ENDPOINT) { try { await fetch(window.QTEAM_FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); } catch (_) { } }
      return;
    }
    const sent = await sendQuizForm(tf, 'ny-quiz', 'Квіз Новорічний корпоратив 2027', {
      Name: d.name, Phone: quizPhone(d.phone), Email: d.email,
      'Привід': d.occasion, 'Формат': d.place, 'Кількість_гравців': d.people, 'Місяць': d.month, 'Сюжет': d.plot,
      'Звідки заявка': 'Квіз «Отримати розрахунок»',
    });
    return sent ? { ok: true } : { ok: false, error: 'Tilda did not accept the lead' };
  }

  /* ---------- the Tilda pop-up (#popup:callback, or the one named in data-popup of the Tilda block) ---------- */
  const popupHook = () => window.QTEAM_POPUP || '#popup:callback';
  const hasPopup = hook => !!document.querySelector(`.t-popup[data-tooltip-hook="${hook}"]`);
  function openPopup() {   // Tilda opens its pop-ups from any click on a link to their hook
    if (!hasPopup(popupHook())) return false;
    const l = document.createElement('a'); l.href = popupHook(); l.style.display = 'none';
    document.body.appendChild(l); l.click(); l.remove();
    return true;
  }
  // a pop-up link on a page without that pop-up (the bare Vercel site): the quiz takes the lead instead
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#popup:"]'); if (!a || hasPopup(a.getAttribute('href'))) return;
    e.preventDefault();
    const q = ['kviz', 'kviz-t', 'kviz-m'].map(id => document.getElementById(id)).find(x => x && x.offsetParent);
    if (q) q.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });

  /* ---------- links drawn as shapes ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-href]'); if (!a) return;
    if (a.hasAttribute('data-popup') && openPopup()) return;
    // the visible twin: desktop, tablet (-t) or phone (-m)
    const t = ['', '-t', '-m'].map(k => document.querySelector(a.dataset.href + k)).find(x => x && x.offsetParent);
    if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-href]')) { e.preventDefault(); e.target.click(); }
  });

  /* ---------- 01 · polaroid tree falls in, then the title, star and medal ---------- */
  (function hero() {
    const tree = $('36:1138'); if (!tree) return;
    const photos = [...tree.children];
    const groups = {
      star: boxes($('36:1326')), title: [...boxes($('36:1135')), ...boxes($('36:1334'))], sub: boxes($('36:1321')),
      cta: [$('36:1328'), $('36:1329')], medal: boxes($('36:1339')),
      arrows: ['36:1332', '36:1333', '36:1337', '36:1338'].flatMap(id => boxes($(id))),
      labels: ['36:1322', '36:1323', '36:1324', '36:1325'].flatMap(id => boxes($(id))),
    };
    const all = Object.values(groups).flat().filter(Boolean);
    // a zoomed photo grows towards the middle of the screen, so the frame's edge never cuts it
    const frameEl = tree.closest('.frame');
    photos.forEach(p => p.addEventListener('mouseenter', () => {
      const f = frameEl.getBoundingClientRect(), r = p.getBoundingClientRect();
      const ox = clamp((r.left - f.left) / Math.max(1, f.width - r.width), 0, 1);
      const oy = clamp((r.top - f.top) / Math.max(1, Math.min(f.bottom, innerHeight) - f.top - r.height), 0, 1);
      p.style.transformOrigin = `${(ox * 100).toFixed(1)}% ${(oy * 100).toFixed(1)}%`;
    }));
    if (reduce) { tree.classList.add('tree-ready'); return; }
    photos.forEach(p => p.classList.add('intro-wait'));
    all.forEach(el => el.classList.add('intro-wait'));
    const show = (els, kf, opt) => els.forEach((el, i) => {
      el.classList.remove('intro-wait');
      el.animate(kf, Object.assign({ duration: 900, easing: EASE, fill: 'backwards', delay: i * 60 }, opt));
    });
    let started = false;
    async function start() {
      if (started) return; started = true;
      let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const ys = photos.map(p => p.offsetTop + p.offsetHeight / 2), maxY = Math.max(...ys), minY = Math.min(...ys);
      photos.forEach((p, i) => {
        const cx = p.offsetLeft + p.offsetWidth / 2, cy = ys[i];
        const dx = (rnd() * 2 - 1) * 640 + (960 - cx) * .3, dy = -(cy + 300 + rnd() * 700), da = (rnd() * 2 - 1) * 120;
        const delay = 120 + (maxY - cy) / ((maxY - minY) || 1) * 1500 + rnd() * 260;
        p.classList.remove('intro-wait');
        p.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${da}deg) scale(1.35)` }, { transform: 'none' }],
          { duration: 950 + rnd() * 350, delay, easing: 'cubic-bezier(.165,.84,.44,1)', fill: 'backwards' });
      });
      await wait(2500);
      show(groups.star, [{ opacity: 0, transform: 'translateY(-240px) rotate(-70deg) scale(.5)' }, { opacity: 1, transform: 'none' }], { duration: 1050, easing: POP });
      await wait(450);
      show(groups.title, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { delay: 0 });
      await wait(220);
      show(groups.sub, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }]);
      await wait(220);
      show(groups.cta, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { delay: 0 });
      await wait(250);
      show(groups.arrows, [{ clipPath: 'inset(-20% 100% -20% -20%)' }, { clipPath: 'inset(-20% -20% -20% -20%)' }], { duration: 900 });
      show(groups.labels, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 250 });
      tree.classList.add('tree-ready');
      await wait(700);
      show(groups.medal, [{ opacity: 0, transform: 'scale(.4) rotate(-30deg)' }, { opacity: 1, transform: 'none' }], { duration: 800, easing: POP, delay: 0 });
    }
    const imgs = [...document.querySelectorAll('#top img')];
    const ready = im => im.complete ? Promise.resolve() : new Promise(r => { im.onload = im.onerror = r; });
    // the tree falls in once the preloader lifts
    Promise.all(imgs.map(ready)).then(() => document.fonts && document.fonts.ready).then(() => preDone).then(start);
    preDone.then(() => setTimeout(start, 1500));
  })();

  /* ---------- snow: the designer's snowflakes from Figma, small, falling behind everything ---------- */
  (function snow() {
    if (reduce) return;
    const c = document.createElement('canvas'); c.className = 'snow'; c.setAttribute('aria-hidden', 'true');
    document.body.prepend(c);
    const g = c.getContext('2d');
    const src = new Image(); src.src = 'assets/snowflake.svg';
    let W, H, flakes = [], dpr = 1, sprite = null;
    function makeSprite() {   // one bitmap of the flake, drawn scaled: cheap enough for every frame
      const s = document.createElement('canvas'), k = 64 * dpr;
      s.width = k; s.height = Math.round(k * 51.09 / 58.05);
      const sg = s.getContext('2d');
      sg.drawImage(src, 0, 0, s.width, s.height);
      // the Figma flake is #F3EFE5, made for 58 px; at 10–26 px it vanishes on the cream page, so one step deeper in the same hue
      sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#E3DCCC'; sg.fillRect(0, 0, s.width, s.height);
      sprite = s;
    }
    function size() {
      dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
      c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(W * H / (W < 700 ? 26000 : 34000));
      while (flakes.length < n) flakes.push(flake(true));
      flakes.length = n;
      if (src.complete && src.naturalWidth) makeSprite();
    }
    function flake(any) {
      const s = 10 + Math.random() * 16;   // 10–26 px: smaller copies of the 58 px Figma flakes
      return { x: Math.random() * W, y: any ? Math.random() * H : -30, s, v: .22 + s / 24 * .5,
        a: Math.random() * 6.28, w: .004 + Math.random() * .01, r: Math.random() * 6.28, vr: (Math.random() - .5) * .012 };
    }
    src.onload = makeSprite;
    size(); addEventListener('resize', size);
    let vis = 0;
    onFrame.push(() => {
      if (!sprite || document.hidden) return;
      vis += (1 - vis) * .03;
      c.style.opacity = vis.toFixed(3);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.a += f.w; f.y += f.v; f.x += Math.sin(f.a) * .3; f.r += f.vr;
        if (f.y > H + 30) Object.assign(f, flake(false), { x: Math.random() * W });
        const h = f.s * 51.09 / 58.05;
        g.setTransform(dpr, 0, 0, dpr, f.x * dpr, f.y * dpr); g.rotate(f.r);
        g.drawImage(sprite, -f.s / 2, -h / 2, f.s, h);
      }
    });
  })();

  /* ---------- 02 · the stamp drifts down into the hole of the group photo; then the gallery ---------- */
  // gallery photos from Figma 36:2118 in its order: -s (960 px) for the side slides, -l (1920 px) for the big middle one
  const PHOTOS = Array.from({ length: 56 }, (_, i) => `assets/gallery/p${String(i + 1).padStart(2, '0')}`);
  const bigLoaded = new Set();
  function sharpen(img, base) {   // swap to the large file once it is decoded, so the photo never flashes or blurs
    const big = base + '-l.webp';
    if (img.dataset.big === big) return;
    img.dataset.big = big;
    if (bigLoaded.has(big)) { img.src = big; return; }
    const pre = new Image(); pre.src = big;
    (pre.decode ? pre.decode() : Promise.resolve()).catch(() => {}).then(() => { bigLoaded.add(big); if (img.dataset.big === big) img.src = big; });
  }
  (function stampAndGallery() {
    const sec = document.getElementById('pro-nas'); if (!sec) return;
    const frame = sec.querySelector('.frame');
    const hole = $('106:22'), photo = $('106:7'), old = $('106:88');
    // Figma 36:1753: the stamp starts in the benefits grid and lands in the hole of the middle photo
    const X0 = 829, Y0 = 384.6, X1 = 674.71, Y1 = 1223.84, W = 400, H = 496;
    const PX = 349.7, PY = 1151.74, PW = 1220.59, PH = 742.53, IH = PW * 869.65 / 1220.59;   // middle photo, image covers it
    const st = document.createElement('div');
    st.className = 'mstamp';
    st.style.cssText = `left:${X0}px;top:${Y0}px;width:${W}px;height:${H}px`;
    st.innerHTML = `<div class="mstamp__ph" style="background-size:${PW}px ${IH}px;background-position:${-(X1 - PX)}px ${-(Y1 - PY + (IH - PH) / 2)}px"></div>`;
    frame.firstElementChild.appendChild(st);
    old.style.display = 'none';
    let page = 0, y = 0, landedAt = false;

    onFrame.push(force => {
      if (!force && Math.abs(target() - y) < .3) return;
      y += (target() - y) * (reduce ? 1 : .18);
      if (Math.abs(target() - y) < .5) y = target();
      const off = page > 0, p = y / (Y1 - Y0), landed = p === 1 && !off;
      const rot = 3 * (1 - p) - Math.sin(p * Math.PI) * 4 * (1 - p);
      const sc = p > .9 ? 1 + (1 - p) * .4 : 1;
      st.style.transform = `translate(${(X1 - X0) * p}px,${y}px) rotate(${rot}deg) scale(${sc})`;
      st.classList.toggle('is-landed', landed);
      hole.style.opacity = landed || off ? 0 : 1;
      st.style.visibility = off ? 'hidden' : '';
      if (landed && !landedAt) { landedAt = true; }
    });
    function target() {
      const s = -frame.getBoundingClientRect().top / Z, vh = innerHeight / Z;
      const t = clamp(s - (Y0 + H / 2 - vh / 2), 0, Y1 - Y0);
      return t > Y1 - Y0 - 30 ? Y1 - Y0 : t; // the last few pixels click into the hole
    }

    // gallery as in Figma: a big photo in the middle, the previous and the next one peeking in from the sides.
    // Every photo slides to its new place and size, so the next one visibly grows into the middle.
    const SLOT = { '-3': [-2800, 1211.46, 1024.26, 623.09], '-2': [-1750, 1211.46, 1024.26, 623.09], '-1': [-699.8, 1211.46, 1024.26, 623.09],
      '0': [PX, PY, PW, PH], '1': [1595.5, 1211.46, 1024.26, 623.09], '2': [2645, 1211.46, 1024.26, 623.09], '3': [3700, 1211.46, 1024.26, 623.09] };
    photo.style.display = 'none';
    const root = frame.firstElementChild, N = PHOTOS.length, mod = i => ((i % N) + N) % N;
    const prev = $('106:9'), next = $('106:21'), dots = $('106:10');
    prev.classList.add('chev', 'chev--l', 'chev--dark'); next.classList.add('chev', 'chev--r', 'chev--dark');
    const live = new Map();
    const put = (el, k) => { const [x, y2, w, h] = SLOT[k]; Object.assign(el.style, { left: x + 'px', top: y2 + 'px', width: w + 'px', height: h + 'px', zIndex: k === 0 ? 3 : 2 }); el.classList.toggle('is-mid', k === 0); };
    function layout(d) {
      const want = new Map();
      for (let k = -2; k <= 2; k++) want.set(mod(page + k), k);
      want.forEach((k, idx) => {
        let el = live.get(idx);
        if (!el) {
          el = document.createElement('div'); el.className = 'gslide';
          el.innerHTML = `<img src="${PHOTOS[idx]}-s.webp" alt="Корпоратив Q-team" decoding="async">`;
          el.style.transition = 'none'; put(el, String(d ? Math.max(-3, Math.min(3, k + d)) : k));
          root.insertBefore(el, hole); live.set(idx, el); void el.offsetWidth; el.style.transition = '';
        }
        put(el, String(k));
        if (Math.abs(k) <= 1) sharpen(el.firstElementChild, PHOTOS[idx]);   // middle photo and the next ones are ready before they grow
      });
      live.forEach((el, idx) => { if (!want.has(idx)) { put(el, String(d > 0 ? -3 : 3)); live.delete(idx); setTimeout(() => el.remove(), 950); } });
      const k = Math.round(page / (N - 1) * 9);
      [...dots.children].forEach((dd, i) => dd.classList.toggle('is-on', i === k));
      dirty = true;
    }
    const go = d => { page = mod(page + d); layout(d); };
    button(prev, 'Попереднє фото', () => go(-1));
    button(next, 'Наступне фото', () => go(1));
    [...dots.children].forEach((dd, i) => button(dd, `Фото ${i + 1}`, () => { const p = Math.round(i / 9 * (N - 1)); const d = Math.sign(p - page); page = p; layout(d); }));
    root.addEventListener('click', e => { const sl = e.target.closest('.gslide'); if (!sl || sl.classList.contains('is-mid')) return; go(sl.getBoundingClientRect().left > innerWidth / 2 ? 1 : -1); });
    let x0 = null;
    root.addEventListener('touchstart', e => { if (e.target.closest('.gslide')) x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); });
    layout(0);
  })();

  /* ---------- 03 · programme: the row near the middle of the screen opens, like an accordion ---------- */
  (function accordion() {
    const ids = ['133:45', '133:53', '133:70', '133:78', '133:86'];   // Figma 133:6
    const rows = ids.map($); if (!rows[0]) return;
    const FULL = [
      'Розігрів залу і квіз на знайомство: два факти про колегу або компанію правдиві, один вигаданий',
      'Ліцензійна гра із випробуваннями на вибір та загадками легендарного телешоу',
      'Рольова квесторія, де кожен отримує роль, костюм і частину таємної інформації, що допоможе команді розв’язати детектив. 40+ сюжетів на вибір',
      'Часто найемоційніший момент вечора, коли обіймаються й не стримують сліз. «Дрібнички, що надихають»: анонімні відповіді колег на великому екрані. «Три подяки»: кожен дякує трьом колегам за конкретний вчинок',
      'Послання собі й команді, які відкриєте разом через пів року',
    ];
    // closed rows carry the shortened texts of Figma 124:2–124:534
    const SHORT = [
      'Розігрів залу і квіз на знайомство...',
      'Ліцензійна гра із випробуваннями на вибір та загадками легендарного телешоу',
      'Рольова квесторія, де кожен отримує роль, костюм і частину таємної...',
      'Часто найемоційніший момент вечора, коли обіймаються й...',
      'Послання собі й команді, які відкриєте разом через пів року',
    ];
    const FACTS = ['11 тонн обладнання', 'скриня із золотом', '7 кг монет', 'стражі Форту'];
    // one Figma state per open row (section 132:6): stamp photo, colour, tilt, size and place; the open title size;
    // where the timeline and the button stand. x is the stamp centre, dy its centre below the open row's top line.
    const STATES = [
      { ph: 'assets/acc/s1.webp', col: '#4635c9', rot: 6, w: 249.414, x: 1175.46, dy: 9.5, ts: 75 / 64, tl: 930.95, cta: 918 },
      { ph: 'assets/acc/s2.webp', col: '#ec187e', rot: -4.5, w: 249.414, x: 1133.5, dy: 67.5, ts: 75 / 64, tl: 990.95, cta: 978 },
      { ph: 'assets/acc/s3.webp', col: '#4635c9', rot: 7.4, w: 249.414, x: 1177, dy: 0, ts: 66 / 64, tl: 930.95, cta: 918 },
      { ph: 'assets/acc/s4b.webp', col: '#d3086a', rot: -3.24, w: 271.1, x: 1178, dy: 35.5, ts: 1, tl: 950.95, cta: 938 },
      { ph: 'assets/acc/s4.webp', col: '#4635c9', rot: 4, w: 249.414, x: 1157.5, dy: 6.5, ts: 75 / 64, tl: 950.95, cta: 938 },
    ];
    const list = $('133:43'), orig = $('133:136'), timeline = $('133:94'), cta = $('133:115');
    orig.style.display = 'none';
    list.classList.add('acc-list'); timeline.classList.add('acc-move'); cta.classList.add('acc-move');
    const parts = rows.map((r, i) => {
      const [pill, title, desc, arrow] = r.children;
      r.classList.add('acc'); pill.classList.add('acc__pill'); title.classList.add('acc__title');
      desc.classList.add('acc__desc'); arrow.classList.add('acc__arrow');
      r.style.setProperty('--ts', STATES[i].ts.toFixed(4));
      const text = desc.querySelector('p');
      if (i === 1) {   // «Форт Боярд» opens with its yellow facts
        const f = document.createElement('div'); f.className = 'acc__facts';
        f.innerHTML = FACTS.map(t => `<span>${t}</span>`).join('');
        desc.appendChild(f);
      }
      return { r, text };
    });
    const stamps = STATES.map((d, i) => {
      const el = document.createElement('div'); el.className = 'astamp'; el.setAttribute('aria-hidden', 'true');
      el.style.setProperty('--rot', d.rot + 'deg'); el.style.setProperty('--col', d.col);
      el.style.setProperty('--sc', (d.w / 271.1).toFixed(4));
      el.style.zIndex = 20 + i;   // above the row titles: a long title runs under the stamp, as in Figma
      el.innerHTML = '<span class="astamp__edge"></span><span class="astamp__ph"><img alt="" decoding="async"></span>';
      el.querySelector('img').src = d.ph;
      list.appendChild(el); return el;
    });
    const SW = 271.1, SH = 342.2, LX = 60;
    function place() {
      stamps.forEach((el, i) => {
        el.style.left = (STATES[i].x - LX - SW / 2) + 'px';
        el.style.top = (rows[i].offsetTop + STATES[i].dy - SH / 2) + 'px';
      });
    }
    let cur = -1, lock = 0;
    function open(i) {
      if (i === cur) return; cur = i;
      parts.forEach((p, k) => {
        p.r.classList.toggle('is-open', k === i);
        p.text.textContent = k === i ? FULL[k] : SHORT[k];
        // the open title is drawn bigger with a transform, so the row keeps room for it as in Figma
        p.r.style.minHeight = k === i ? (60 + 64 * 1.05 * STATES[k].ts).toFixed(1) + 'px' : '';
      });
      timeline.style.top = STATES[i].tl + 'px'; cta.style.top = STATES[i].cta + 'px';
      place();
      // the open row's stamp drops in, the one before it slides away and waits above again
      stamps.forEach((el, k) => {
        if (k === i) { el.classList.remove('is-gone'); el.classList.add('is-in'); }
        else if (el.classList.contains('is-in')) {
          el.classList.remove('is-in'); el.classList.add('is-gone');
          clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('is-gone'), 900);
        }
      });
    }
    rows.forEach((r, i) => {
      r.addEventListener('mouseenter', () => { lock = performance.now() + 2500; open(i); });
      r.addEventListener('click', () => { lock = performance.now() + 4000; open(i); });
    });
    list.addEventListener('mouseleave', () => { lock = 0; dirty = true; });
    // rows never change height, so fixed fifths of the list are a stable trigger; a small margin stops flicker at the edges
    onFrame.push(force => {
      if (!force || performance.now() < lock) return;
      const b = list.getBoundingClientRect();
      if (b.bottom < 0 || b.top > innerHeight) return;
      const t = (innerHeight * .55 - b.top) / b.height * 5;
      let i = clamp(Math.floor(t), 0, 4);
      if (cur >= 0 && i !== cur && Math.abs(t - (i > cur ? i : cur)) < .12) return;
      open(i);
    });
    place(); addEventListener('resize', place);
    if (document.fonts) document.fonts.ready.then(place);
    // ?open=3 shows a given row open and keeps it, to check every Figma state
    const forced = +new URLSearchParams(location.search).get('open');
    if (forced >= 1 && forced <= 5) { lock = Infinity; open(forced - 1); } else open(1);
  })();

  /* ---------- 04 · quiz: 3 questions and the request form ---------- */
  // ?quiz=0,1,2 answers the first questions by option number, to check every Figma state of the quiz
  function preset(answers, go) {
    const v = new URLSearchParams(location.search).get('quiz'); if (v == null) return;
    v.split(',').filter(x => x !== '').forEach((x, i) => {
      const q = QUIZ_Q[i]; if (!q) return;
      answers[i] = q.o ? q.o[+x] : (QUIZ_Q.isNY(answers) ? q.ny.map(o => o.l) : q.months.map(m => m[0]))[+x];
    });
    go(Math.min(answers.length, 4));
  }
  (function quiz() {
    const box = document.getElementById('quiz'); if (!box) return;
    const Q = [
      { t: 'Яка нагода свята?', o: ['Новорічний корпоратив', 'Тімбілдинг', 'Річниця компанії', 'Інше'] },
      { t: 'Де проводимо?', o: ['На нашій локації', 'Виїзний', 'Онлайн'] },
      { t: 'Скільки буде учасників?', o: ['4–25 людей', '26–50 людей', '51–100 людей', '100+ людей'] },
      // question 4 depends on question 1: a New Year party picks between December and January, anything else picks a month
      { t: 'Коли проводимо свято?',
        ny: [{ l: 'Грудень', y: '2026', c: '#ec187e' }, { l: 'Січень', y: '2027', c: '#4635c9' }, { l: 'Інший місяць', c: '#efede8', dark: 1 }],
        months: [['Січень', '#4635c9'], ['Лютий', '#4635c9'], ['Березень', '#fdff83'], ['Квітень', '#fdff83'], ['Травень', '#fdff83'], ['Червень', '#ec187e'],
          ['Липень', '#ec187e'], ['Серпень', '#ec187e'], ['Вересень', '#efede8'], ['Жовтень', '#efede8'], ['Листопад', '#efede8'], ['Грудень', '#4635c9']] },
    ];
    Q.isNY = a => a[0] === 'Новорічний корпоратив';
    QUIZ_Q = Q;
    const prog = $('106:499'), fill = $('106:501'), timer = $('106:502'), title = $('106:503');
    $('106:497').classList.add('quiz-card');
    const answers = [];
    let step = 0, left = 180, tid = null;
    const tick = () => { timer.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); };
    const startTimer = () => { if (!tid) tid = setInterval(() => { left = Math.max(0, left - 1); tick(); if (!left) clearInterval(tid); }, 1000); };
    const setFill = n => { fill.style.width = (373.7 + (1434 - 373.7) * Math.min(n, 4) / 4) + 'px'; };
    fill.style.transition = `width .7s ${EASE}`;
    function render() {
      box.querySelectorAll('.q-step').forEach(o => {
        o.classList.add('is-out');
        if (reduce) return o.remove();
        o.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-12px)' }], { duration: 260, easing: EASE, fill: 'forwards' }).onfinish = () => o.remove();
      });
      const s = document.createElement('div'); s.className = 'q-step';
      setFill(step);
      prog.textContent = `Питання ${Math.min(step + 1, 4)} / 4`;
      title.style.top = '';
      const choose = (label, b) => {
        if (s.classList.contains('is-out')) return;
        answers[step] = label; startTimer(); setFill(step + 1);
        s.querySelectorAll('[aria-pressed]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
        setTimeout(() => { step++; render(); }, 420);
      };
      if (step === 3) {
        const q = Q[3]; title.textContent = q.t;
        if (Q.isNY(answers)) q.ny.forEach((o, j) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'q-opt q-opt--m';
          b.style.left = (439.4 + j * 393.1) + 'px';
          b.setAttribute('aria-pressed', String(answers[3] === o.l));
          b.innerHTML = `<span class="q-opt__ph" style="background:${o.c}"><span class="q-mon${o.dark ? ' is-dark' : ''}">${o.l}${o.y ? `<i>${o.y}</i>` : ''}</span></span><span class="q-opt__t">${o.l}</span>`;
          b.addEventListener('click', () => choose(o.l, b));
          s.appendChild(b);
        });
        else {
          const grid = document.createElement('div'); grid.className = 'q-months';
          q.months.forEach(([l, c]) => {
            const b = document.createElement('button'); b.type = 'button'; b.className = 'q-month';
            b.style.background = c; if (c === '#fdff83' || c === '#efede8') b.classList.add('is-dark'); if (l.length > 7) b.classList.add('is-long');
            b.setAttribute('aria-pressed', String(answers[3] === l)); b.textContent = l;
            b.addEventListener('click', () => choose(l, b));
            grid.appendChild(b);
          });
          s.appendChild(grid);
        }
      } else if (step < 3) {
        const q = Q[step], n = q.o.length, x0 = 960 - (n * 255 + (n - 1) * 138.1) / 2;
        title.textContent = q.t;
        q.o.forEach((label, j) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'q-opt';
          b.style.left = (x0 + j * 393.1) + 'px';
          b.setAttribute('aria-pressed', String(answers[step] === label));
          b.innerHTML = `<span class="q-opt__ph"><img src="assets/quiz/c${step}-${j}.webp" alt=""></span><span class="q-opt__t">${label}</span>`;
          b.addEventListener('click', () => choose(label, b));
          s.appendChild(b);
        });
      } else {
        title.textContent = 'Дякуємо за відповіді!'; title.style.top = '315.59px';
        const plot = document.querySelector('.qp__pick.is-chosen');
        s.innerHTML = `<div class="q-chips">${answers.map(a => `<span>${a}</span>`).join('')}</div>
          <form class="q-form" novalidate>
            <label><span class="sr">Ваше ім’я</span><input name="name" autocomplete="name" placeholder="Ваше ім’я" required></label>
            <label><span class="sr">Телефон</span><input name="phone" type="tel" autocomplete="tel" placeholder="+38 (0__) ___-__-__" required></label>
            <label><span class="sr">E-mail</span><input name="email" type="email" autocomplete="email" inputmode="email" placeholder="E-mail" required></label>
            <button class="q-send" type="submit">Отримати розрахунок</button>
            <p class="q-err" role="alert" hidden></p>
          </form>`;
        const f = s.querySelector('form');
        f.addEventListener('submit', async e => {
          e.preventDefault();
          const name = f.elements.name, phone = f.elements.phone, email = f.elements.email, err = f.querySelector('.q-err');
          const badN = !name.value.trim(), badP = phone.value.replace(/\D/g, '').length < 9, badE = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
          name.classList.toggle('is-bad', badN); phone.classList.toggle('is-bad', badP); email.classList.toggle('is-bad', badE);
          if (badN || badP || badE) { err.hidden = false; err.textContent = badN ? 'Вкажіть, як до вас звертатися.' : badP ? 'Перевірте номер телефону: потрібно щонайменше 9 цифр.' : 'Перевірте e-mail: наприклад, name@company.com.'; (badN ? name : badP ? phone : email).focus(); return; }
          err.hidden = true;
          const data = { occasion: answers[0], place: answers[1], people: answers[2], month: answers[3], plot: plot ? plot.dataset.plot : '', name: name.value.trim(), phone: phone.value.trim(), email: email.value.trim() };
          const send = f.querySelector('.q-send'); send.disabled = true;
          const res = await sendLead(data);
          send.disabled = false;
          if (res && !res.ok) { err.hidden = false; err.textContent = 'Не вдалося надіслати заявку. Спробуйте ще раз або натисніть «Залишити заявку».'; console.warn('Tilda:', res.error); return; }
          clearInterval(tid);
          title.textContent = 'Дякуємо! Заявку отримали';
          s.innerHTML = `<p class="q-done">З вами зв’яжеться менеджер</p>`;
        });
      }
      if (step > 0) {
        const back = document.createElement('button'); back.type = 'button'; back.className = 'q-back'; back.textContent = '← Попереднє питання';
        back.addEventListener('click', () => { step--; render(); });
        s.appendChild(back);
      }
      box.appendChild(s);
      if (!reduce) [...s.children].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 120 + i * 70, easing: EASE, fill: 'backwards' }));
    }
    preset(answers, n => { step = n; });
    render();
  })();

  /* ---------- 06 · the block first stands as an even grid (Figma 133:231), then the two photo stamps
     move out of their cells and tilt into place (Figma 100:2), one after another ---------- */
  (function stamps() {
    // offset of each stamp's grid cell from its final place, in frame px
    const MOVES = [['106:653', 15.5, 20.1], ['106:656', -15.5, -19.3]];
    const els = MOVES.map(([id, dx, dy]) => { const el = $(id) && $(id).firstElementChild; if (el) el.dataset.from = `${dx}px ${dy}px`; return el; }).filter(Boolean);
    if (reduce || !els.length) return;
    els.forEach(el => { el.style.rotate = '0deg'; el.style.translate = el.dataset.from; el.style.transition = `rotate 1.1s ${POP}, translate 1.1s ${POP}`; });
    let next = 0;
    onFrame.push(force => {
      if (!force || next >= els.length) return;
      const el = els[next], r = el.getBoundingClientRect();
      if (r.top + r.height / 2 < innerHeight * .62) {
        el.style.rotate = ''; el.style.translate = '';
        next++;
        if (next < els.length) setTimeout(() => { dirty = true; }, 450);
      }
    });
  })();

  /* ---------- 07 · hosts: arrows, thumbnails, smooth swap, next host every 10 s ---------- */
  (function hosts() {
    if (!$('106:684')) return;
    const HOSTS = [
      { name: 'Олексій', tags: ['З Q-team з 2016 року', 'Онлайн та офлайн', 'Українська та англійська'],
        desc: 'Викладач школи ведучих Q-team: виховав кілька поколінь наших ведучих. Пояснює складне так, що все одразу зрозуміло, і професійно веде бізнес-гру Cashflow.',
        label: 'Улюблена гра', quote: '«Різдвяний детектив»: тут майже немає невинних, і спостерігати, як люди вигадують собі алібі, окрема розвага.' },
      { name: 'Євгеній', tags: ['З Q-team з 2016 року', 'Київ', 'Онлайн та офлайн'],
        desc: 'Професійний актор, знімався в серіалах. Гумор у нього тонкий і влучний, а імпровізація сильна. Співає наживо й перевтілюється в кіногероїв, від Маски до Фредді Меркʼюрі. Вів свята для Ciklum, Genesis, Sixt та AltexSoft.',
        label: 'Улюблені ігри', quote: '«Ставки зроблено»: гангстери, інтриги, стиль Гетсбі. Для актора, який живе перевтіленнями, це просто подарунок!' },
      { name: 'Дар\'я', tags: ['Одеса', 'Онлайн та офлайн'],
        desc: 'Вміє передавати одеське сонце навіть через Zoom. Трохи одеського гумору, багато тепла, впевненості й щирого інтересу до людей.',
        label: 'Улюблена гра', quote: '«Спіритичний сеанс»: момент, коли дорослі серйозні люди хором викликають дух лорда Корнуелла!' },
      { name: 'Марія', tags: ['З Q-team з 2018 року', 'Онлайн', 'Українська та англійська'],
        desc: 'Учасниця та капітанка команди «Холостячки» в «Лізі сміху», працювала на радіо. Живе у Великій Британії й проводить онлайн-корпоративи українською та англійською.',
        label: 'Улюблена гра', quote: '«Зимовий детектив»: коли Грінч говорить про дедлайни, а Снігова королева вимагає KPI.' },
      { name: 'Тимофій', tags: ['З Q-team з 2017 року', 'Переважно онлайн'],
        desc: 'З ним швидко перестаєш відчувати себе на офіційному заході. Трохи гумору, дружня розмова, жодного офіціозу. Один із лідерів за кількістю онлайн-корпоративів.',
        label: 'Улюблена програма', quote: '«Капсула часу»: посміятися, подякувати колегам і залишити собі послання в майбутнє. Без пафосу та довгих промов.' },
      { name: 'Микита', tags: ['З Q-team з 2022 року', 'Київ', 'Онлайн та офлайн'],
        desc: 'Прийшов до Q-team уже досвідченим ведучим. Має великий запас інтерактивів і почувається як риба у воді навіть без жорсткого сценарію: будь-яку паузу чи несподіванку вирулить так, що гості не помітять.',
        label: 'Улюблена гра', quote: '«Козацький драйв»: подорожуємо Україною, змагаємося, сміємося і розуміємо, як багато у нас спільного.' },
      { name: 'Костянтин', tags: ['25+ років на сцені', 'Київ', 'Шоумен і MC'],
        desc: 'Шоумен і MC з 1999 року: починав у легендарному «Динамо Люкс», був резидентом провідних клубів Києва. Тримає драйв від першого привітання до фінального треку, жартує інтелігентно й обходиться без нав\'язливих шаблонів.',
        label: 'Його стихія', quote: 'Великі зали й гучні вечірки: новорічні, дні народження компаній, презентації брендів. Велика публіка для нього звична справа.', photo: 'assets/07-veduchi/host-kostia.webp' },
      { name: 'Олексій Самульов', tags: ['Засновник Q-team', 'Українська та англійська'],
        desc: 'Заснував Q-team і досі сам виходить до гостей. Знавець «Що? Де? Коли?». Пише питання під вашу компанію, із внутрішніми жартами, ще й двома мовами. Експерт у командоутворенні, підприємець, дослідник командної взаємодії, сценарист, спікер і фасилітатор стратегічних сесій.',
        cap: 'Самульов', label: 'Улюблені ігри', quote: '«Елітарний квіз» у стилі Black Tie. А для тих, хто хоче екзотики, «Втеча через Атлантику».', photo: 'assets/07-veduchi/host-oleksii.webp' },
    ];
    // per-host layout from the Figma states 139:2 … 139:454: text offsets, sticker and its arrow
    // st: sticker origin, inner width, quote width; cu: arrow transform (Figma relativeTransform) and size
    const DAR = { st: [1518.49, 660.57, 345.61, 311.32], cu: [-0.712, -0.702, 1551.437, -0.702, 0.712, 669.836, 75.86, 64.05] };
    const LAYOUT = [
      { name: 0, tags: 86.86, desc: 158.28, descW: 518.5, tagsW: 544, ...DAR },
      { name: 0, wrap: 1, tags: 118, desc: 194, descW: 699.35, tagsW: 673, st: [1368.99, 600.81, 467.74, 439.68], cu: [-0.929, -0.37, 1352.744, -0.37, 0.929, 634.339, 75.86, 64.05] },
      { name: 0, tags: 87, desc: 158.55, descW: 518.5, tagsW: 544, ...DAR },
      { name: 0, tags: 87, desc: 213, descW: 664.89, tagsW: 544, st: [1508.49, 660.57, 345.61, 311.32], cu: [-0.815, -0.579, 1491.406, -0.579, 0.815, 659.96, 94.13, 79.47] },
      { name: 50, tags: 118, desc: 188.55, descW: 559.86, tagsW: 544, nameW: 559.86, st: [1518.49, 621.06, 345.61, 311.32], cu: [-1, -0.023, 1514.611, -0.023, 1, 634.881, 75.86, 64.05] },
      { name: 0, tags: 87, desc: 213.1, descW: 633.65, tagsW: 544, st: [1485.31, 612.37, 368.79, 326.35], cu: [-0.941, -0.338, 1494.471, -0.338, 0.941, 615.709, 75.86, 64.05] },
      { name: 0, tags: 87, desc: 213.1, descW: 633.65, tagsW: 544, st: [1485.31, 612.37, 368.79, 326.35], cu: [-0.941, -0.338, 1494.471, -0.338, 0.941, 615.709, 75.86, 64.05] },
      { name: -50.5, wrap: 1, tags: 87, desc: 163.1, descW: 633.65, tagsW: 585, st: [1485.31, 562.37, 368.79, 326.35], cu: [-0.941, -0.338, 1494.471, -0.338, 0.941, 565.709, 75.86, 64.05] },
    ];
    HOSTS_ALL = HOSTS;
    const sec = document.getElementById('veduchi'), frame = sec.querySelector('.frame');
    const slots = [
      { box: $('106:684') },
      { box: $('106:687'), tag: $('106:689') }, { box: $('106:691'), tag: $('106:693') },
      { box: $('106:695'), tag: $('106:697') }, { box: $('106:699'), tag: $('106:701') },
      { box: $('106:665'), tag: $('106:667') },
    ];
    slots.forEach((s, i) => { s.img = s.box.querySelector('img'); HOSTS[i].photo = s.img.getAttribute('src'); });
    // thumbnails travel outside their own little frames while switching
    slots.forEach(s => { s.box.parentElement.style.overflow = 'visible'; });
    const text = $('106:702'), nameEl = $('106:703'), tagsEl = $('106:704'), descBox = $('106:709'), descEl = $('106:710');
    const labelEl = $('106:715'), quoteEl = $('106:716'), sw = $('106:711'), sticker = $('106:714');
    const tagTpl = tagsEl.firstElementChild.cloneNode(true);
    const curl = $('106:717'), stBox = sticker.firstElementChild.firstElementChild, curlIn = curl.firstElementChild.firstElementChild;
    nameEl.classList.add('host-name'); tagsEl.classList.add('host-tags');
    // the sticker and its arrow are placed with the Figma transforms, so each host gets its own
    [sticker.firstElementChild, curl.firstElementChild].forEach(el => Object.assign(el.style, { transform: 'none', rotate: 'none', scale: 'none' }));
    Object.assign(sticker.style, { transformOrigin: '0 0', transform: 'matrix(0.999, -0.035, 0.035, 0.999, 0, 0)', height: 'auto', display: 'block' });
    Object.assign(curl.style, { transformOrigin: '0 0', display: 'block' });
    const fade = [nameEl, tagsEl, descBox, sticker, curl];   // the arrows and dots stay put while the text swaps
    let cur = 0;
    function layout() {
      const L = LAYOUT[cur];
      nameEl.style.top = L.name + 'px'; nameEl.style.width = (L.nameW || 544) + 'px';
      nameEl.style.setProperty('white-space', L.wrap ? 'normal' : 'nowrap', 'important');   // one line wherever Figma has one
      tagsEl.style.width = L.tagsW + 'px';
      descEl.style.width = L.descW + 'px';
      // the Figma offsets, unless a longer text needs more room
      const t1 = Math.max(L.tags, L.name + nameEl.offsetHeight + 18), t2 = Math.max(L.desc, t1 + tagsEl.offsetHeight + 18);
      const t3 = Math.max(344.32, t2 + descEl.offsetHeight + 30);
      tagsEl.style.top = t1 + 'px'; descBox.style.top = t2 + 'px'; sw.style.top = t3 + 'px';
      const [sx, sy, sw0, qw] = L.st;
      Object.assign(sticker.style, { left: sx + 'px', top: sy + 'px', width: sw0 + 'px' });
      stBox.style.width = sw0 + 'px'; quoteEl.style.width = qw + 'px';
      const [a, b, tx, c, d, ty, cw, ch] = L.cu;
      Object.assign(curl.style, { left: '0px', top: '0px', width: cw + 'px', height: ch + 'px', transform: `matrix(${a}, ${c}, ${b}, ${d}, ${tx}, ${ty})` });
      curlIn.style.width = cw + 'px'; curlIn.style.height = ch + 'px';
      const h = Math.max(1158, text.offsetTop + t3 + 60.35 + 70) + 'px';
      frame.style.height = h; frame.firstElementChild.style.height = h;
    }
    function fill(slotsOnly) {
      slots.forEach((s, i) => {
        const k = i === 5 ? (cur + HOSTS.length - 1) % HOSTS.length : (cur + i) % HOSTS.length, h = HOSTS[k];
        s.img.src = h.photo; s.img.alt = h.name; s.img.loading = 'eager';
        if (s.tag) s.tag.textContent = (h.cap || h.name.split(' ')[0]) + ' ';
        if (i) { s.box.dataset.host = k; s.box.setAttribute('aria-label', 'Показати: ' + h.name); }
      });
      if (!slotsOnly) fillText();
    }
    function fillText() {
      const h = HOSTS[cur];
      nameEl.textContent = h.name;
      tagsEl.replaceChildren(...h.tags.map(t => { const n = tagTpl.cloneNode(true); n.firstElementChild.textContent = t; return n; }));
      descEl.textContent = h.desc;
      labelEl.textContent = h.label;
      const cut = h.quote.indexOf('»') + 1;
      quoteEl.children[0].textContent = h.quote.slice(0, cut);
      quoteEl.children[1].textContent = h.quote.slice(cut);
      const dl = sw.querySelectorAll('.host-dots i'); dl.forEach((d, i) => d.classList.toggle('is-on', i === cur));
      layout();
    }
    // photos travel between their places: the next host grows from its thumbnail into the big frame,
    // the current one shrinks into the thumbnail on the left, the rest slide one place along
    const ORDER = [5, 0, 1, 2, 3, 4];   // slots from left to right on the screen
    let busy = false;
    function show(k) {
      k = (k + HOSTS.length) % HOSTS.length;
      if (k === cur || busy) return;
      let delta = ((k - cur) % HOSTS.length + HOSTS.length) % HOSTS.length; if (delta > HOSTS.length / 2) delta -= HOSTS.length;
      if (reduce) { cur = k; return fill(); }
      busy = true;
      const before = ORDER.map(i => slots[i].box.getBoundingClientRect());
      // sticker and arrow keep their Figma transforms, so they only fade; the text also drifts a little
      const moves = el => el !== sticker && el !== curl;
      const out = fade.map(el => el.animate(moves(el) ? [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 10px' }] : [{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: EASE, fill: 'forwards' }));
      cur = k; fill(true);
      ORDER.forEach((i, q) => {
        const box = slots[i].box, from = q + delta, now = box.getBoundingClientRect();
        if (from < 0 || from > 5) {   // came round from the other end: appear in place
          box.animate([{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 250, easing: EASE, fill: 'backwards' });
          return;
        }
        const r = before[from], sx = r.width / now.width, sy = r.height / now.height;
        const dx = (r.left - now.left) / Z, dy = (r.top - now.top) / Z;
        box.style.zIndex = from === 1 || i === 0 ? 5 : 4;
        box.animate([{ transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
                     { transformOrigin: '0 0', transform: 'none' }], { duration: 1000, easing: EASE })
          .onfinish = () => { box.style.zIndex = ''; };
      });
      slots.forEach(sl => sl.tag && sl.tag.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 450, fill: 'backwards' }));
      out[0].onfinish = () => {
        fillText();
        fade.forEach(el => el.animate(moves(el) ? [{ opacity: 0, translate: '0 -10px' }, { opacity: 1, translate: '0 0' }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: EASE, fill: 'forwards' }));
      };
      setTimeout(() => { busy = false; }, 1000);
    }
    const back = $('106:712'), fwd = $('106:713');
    back.classList.add('chev', 'chev--l', 'chev--dark'); fwd.classList.add('chev', 'chev--r', 'chev--dark');
    // the Figma host states: two outline circles with the six dots between them
    sw.classList.add('host-ctl');
    const dotsEl = document.createElement('div'); dotsEl.className = 'host-dots'; dotsEl.setAttribute('aria-hidden', 'true');
    dotsEl.innerHTML = HOSTS.map(() => '<i></i>').join(''); back.after(dotsEl);
    button(back, 'Попередній ведучий', () => { show(cur - 1); restart(); });
    button(fwd, 'Наступний ведучий', () => { show(cur + 1); restart(); });
    slots.slice(1).forEach(s => button(s.box, 'Показати ведучого', () => { show(+s.box.dataset.host); restart(); }));
    // autoplay every 10 s while the block is on screen and the visitor is not pointing at it
    let seen = false, hover = false, timer = null;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .35 }).observe(sec);
    sec.addEventListener('mouseenter', () => { hover = true; });
    sec.addEventListener('mouseleave', () => { hover = false; });
    function restart() { clearInterval(timer); timer = setInterval(() => { if (seen && !hover && !document.hidden) show(cur + 1); }, 10000); }
    // ?host=2 opens on a given host and stays there, to check every Figma state
    const forced = +new URLSearchParams(location.search).get('host');
    if (forced >= 1 && forced <= HOSTS.length) { cur = forced - 1; fill(); } else { fill(); restart(); }
    if (document.fonts) document.fonts.ready.then(layout);   // the offsets depend on the loaded fonts
  })();

  /* ---------- 05 · filters that no longer fit next to the title move under it, from the left edge ---------- */
  (function plotFilters() {
    const head = document.querySelector('.qp__head'), title = document.querySelector('.qp__title'), fl = document.querySelector('.qp__filters');
    if (!head || !title || !fl) return;
    const check = () => { fl.classList.remove('is-under'); fl.classList.toggle('is-under', fl.offsetTop > title.offsetTop + title.offsetHeight / 2); };
    check(); addEventListener('resize', check); if (document.fonts) document.fonts.ready.then(check);
  })();

  /* ---------- 08 · the ornament sways, falls and breaks ---------- */
  (function ball() {
    const sec = document.getElementById('vidguky'); if (!sec) return;
    const whole = $('106:785'), broken = $('106:815'), canvas = whole.parentElement;
    // soft contact shadow drawn in CSS (was the grey rounded plate rect104.png)
    const floor = document.createElement('div'); floor.className = 'ball-floor'; floor.setAttribute('aria-hidden', 'true');
    floor.style.cssText = 'left:124.9px;top:854.4px;width:197.4px;height:67px';
    const shards = document.createElement('div'); shards.className = 'shards'; shards.style.cssText = 'left:222px;top:880px';
    canvas.append(floor, shards);
    whole.classList.add('ball'); broken.classList.add('ball-broken');
    let dropped = false;
    function breakNow() {
      whole.style.opacity = 0;
      broken.classList.add('on'); floor.classList.add('on');
      if (reduce) return;
      sec.querySelector('.frame').animate([{ translate: '0 0' }, { translate: '0 4px' }, { translate: '0 -2px' }, { translate: '0 0' }], { duration: 350 });
      const cols = ['#C8213F', '#F3D9C4', '#E8B04B', '#EC187E', '#9E1630'];
      for (let i = 0; i < 16; i++) {
        const b = document.createElement('i'); b.style.background = cols[i % cols.length]; shards.appendChild(b);
        const ang = Math.PI * (1.05 + Math.random() * .9), d = 60 + Math.random() * 140;
        b.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d * .55 + 30}px) rotate(${Math.random() * 540}deg)`, opacity: 0 }],
          { duration: 700, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
      }
    }
    function drop() {
      if (dropped) return; dropped = true;
      if (reduce) return breakNow();
      const sway = whole.animate([{ rotate: '0deg' }, { rotate: '7deg', offset: .18 }, { rotate: '-9deg', offset: .38 }, { rotate: '11deg', offset: .58 }, { rotate: '-6deg', offset: .78 }, { rotate: '3deg' }],
        { duration: 1700, easing: 'ease-in-out', fill: 'forwards' });
      sway.onfinish = () => {
        whole.animate([{ rotate: '3deg', translate: '0 0' }, { rotate: '24deg', translate: '-26px 588px' }], { duration: 620, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' });
        setTimeout(breakNow, 600);
      };
    }
    onFrame.push(force => {
      if (!force || dropped) return;
      const r = sec.getBoundingClientRect();
      if ((r.top <= 60 && r.bottom > innerHeight * .4) || r.top < innerHeight * .25) drop();
    });
  })();

  /* ---------- 08 · phone: the same ornament sways, falls onto the divider line (146:758, y 220) and breaks ----------
     Desktop pieces, shadow and shards, scaled by the size of the phone ornament (62 px against 126.4 px). */
  // o: the ornament, the line it falls on, its width, the line's y, the ornament's bottom y, the frame class (tablet: Figma 174:1447 over 174:1419)
  function mball(o) {
    const whole = $(o.ball), line = $(o.line); if (!whole || !line) return;
    const sec = whole.closest('.sec'), canvas = whole.parentElement, K = o.w / 126.4, LINE = o.y;
    const ph = (cls, css, html) => { const d = document.createElement('div'); d.className = cls; d.style.cssText = css; if (html) d.innerHTML = html; canvas.appendChild(d); return d; };
    const bw = 182.9 * K, bh = 289.9 * K, bl = o.left, bt = LINE - bh + 4;             // pieces stand on the line
    const floor = document.createElement('div'); floor.className = 'ball-floor'; floor.setAttribute('aria-hidden', 'true');
    floor.style.cssText = `left:${bl + (124.9 - 128.7) * K}px;top:${LINE - 67 * K * .62 - 20 * K}px;width:${197.4 * K}px;height:${67 * K}px`;
    canvas.appendChild(floor);
    const broken = ph('ball-broken', `position:absolute;left:${bl}px;top:${bt}px;width:${bw}px;height:${bh}px`,
      `<img src="assets/08-a-mozhe/imgImage408.webp" alt="" style="width:100%;height:100%;display:block;transform:scaleX(-1)">`);
    const shards = ph('shards', `left:${bl + bw * .52}px;top:${LINE - 6}px`);
    whole.classList.add('ball');
    let dropped = false;
    function breakNow() {
      whole.style.opacity = 0;
      broken.classList.add('on'); floor.classList.add('on');
      if (reduce) return;
      sec.querySelector(`${o.fr}.is-on, ${o.fr}`).animate([{ translate: '0 0' }, { translate: '0 3px' }, { translate: '0 -1px' }, { translate: '0 0' }], { duration: 350 });
      const cols = ['#C8213F', '#F3D9C4', '#E8B04B', '#EC187E', '#9E1630'];
      for (let i = 0; i < 12; i++) {
        const b = document.createElement('i'); b.style.background = cols[i % cols.length]; b.style.width = '6px'; b.style.height = '4px'; shards.appendChild(b);
        const ang = Math.PI * (1.05 + Math.random() * .9), d = 25 + Math.random() * 70;
        b.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d * .55 + 12}px) rotate(${Math.random() * 540}deg)`, opacity: 0 }],
          { duration: 650, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
      }
    }
    function drop() {
      if (dropped) return; dropped = true;
      if (reduce) return breakNow();
      const sway = whole.animate([{ rotate: '0deg' }, { rotate: '7deg', offset: .18 }, { rotate: '-9deg', offset: .38 }, { rotate: '11deg', offset: .58 }, { rotate: '-6deg', offset: .78 }, { rotate: '3deg' }],
        { duration: 1700, easing: 'ease-in-out', fill: 'forwards' });
      sway.onfinish = () => {
        // from the hook (y 60) until its bottom (y 149) touches the line
        whole.animate([{ rotate: '3deg', translate: '0 0' }, { rotate: '18deg', translate: `8px ${LINE - o.bottom - 4}px` }], { duration: 380, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' });
        setTimeout(breakNow, 360);
      };
    }
    onFrame.push(force => {
      if (!force || dropped || !sec.offsetParent) return;
      const r = sec.getBoundingClientRect();
      if ((r.top <= 60 && r.bottom > innerHeight * .4) || r.top < innerHeight * .25) drop();
    });
  }
  mball({ ball: '146:786', line: '146:758', w: 62, y: 220, bottom: 149, left: 2, fr: '.frame--m' });
  mball({ ball: '174:1447', line: '174:1419', w: 76, y: 278.4, bottom: 226, left: 31, fr: '.frame--t' });

  /* ---------- 08 · shorts slider: 7 videos, 3 visible, next one every 10 s ---------- */
  (function shorts() {
    const box = document.querySelector('.shorts'); if (!box) return;
    const track = box.querySelector('.shorts__track'), orig = [...track.children], n = orig.length;
    // endless ribbon: a copy of every video on each side, and after a move past either copy
    // the track jumps back by one full set without animation, so the loop never shows a rewind
    const copy = () => orig.map(c => { const k = c.cloneNode(true); k.tabIndex = -1; k.querySelectorAll('img').forEach(i => i.loading = 'lazy'); return k; });
    track.prepend(...copy()); track.append(...copy());
    const cards = [...track.children];
    const prev = document.querySelector('[data-shorts="prev"]'), next = document.querySelector('[data-shorts="next"]');
    const dots = document.querySelector('[data-shorts="dots"]');
    prev.classList.add('chev', 'chev--l', 'chev--dark'); next.classList.add('chev', 'chev--r', 'chev--dark');
    let pos = n;
    dots.innerHTML = orig.map((_, i) => `<button type="button" aria-label="Відео ${i + 1}"></button>`).join('');
    const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
    function put(i, anim) {
      pos = i;
      track.style.transition = anim ? '' : 'none';
      track.style.transform = `translateX(${-pos * step()}px)`;
      if (!anim) void track.offsetWidth;
      const k = ((pos % n) + n) % n;
      [...dots.children].forEach((d, j) => d.setAttribute('aria-current', String(j === k)));
    }
    function show(i) {
      // fast clicks can outrun the reset: shift by one set first so the track never runs out of cards
      if (i < 1 || i > 3 * n - 4) { const d = i < 1 ? n : -n; put(pos + d, false); i += d; }
      put(i, true);
    }
    track.addEventListener('transitionend', e => {
      if (e.target !== track || playing()) return;
      if (pos >= 2 * n) put(pos - n, false); else if (pos < n) put(pos + n, false);
    });
    const playing = () => !!track.querySelector('iframe');
    prev.addEventListener('click', () => { show(pos - 1); restart(); });
    next.addEventListener('click', () => { show(pos + 1); restart(); });
    prev.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); prev.click(); } });
    next.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next.click(); } });
    dots.addEventListener('click', e => { const d = e.target.closest('button'); if (d) { show(n + [...dots.children].indexOf(d)); restart(); } });
    function play(card) {
      if (!card || card.querySelector('iframe')) return;
      cards.forEach(c => { if (c !== card && c.querySelector('iframe')) c.innerHTML = c.dataset.poster; });
      card.dataset.poster = card.innerHTML;
      card.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${card.dataset.yt}?autoplay=1&playsinline=1&rel=0" title="Відео від команди" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    }
    track.addEventListener('click', e => play(e.target.closest('.short')));
    track.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(e.target.closest('.short')); } });
    let x0 = null;
    box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) { show(pos + (dx < 0 ? 1 : -1)); restart(); } });
    let hover = false, seen = false, timer = null;
    box.addEventListener('mouseenter', () => { hover = true; }); box.addEventListener('mouseleave', () => { hover = false; });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .3 }).observe(box);
    function restart() { clearInterval(timer); timer = setInterval(() => { if (seen && !hover && !playing() && !document.hidden) show(pos + 1); }, 10000); }
    put(n, false); addEventListener('resize', () => put(pos, false)); restart();
  })();
  /* ---------- phone frames (Figma 132:4): the same behaviour on the 390 px layouts ---------- */
  /* M maps each phone node id to its twin in the tablet frames (Figma 174:2); null = the phone itself */
  function phoneUI(M) {
    const FR = M ? '.frame--t' : '.frame--m', O = (M && M._) || {};
    const $ = id => { const nid = M ? M[id] : id; return nid ? document.querySelector(`[data-node-id="${nid}"]`) : null; };
    if (!document.querySelector(M ? '.sec--t' : '.sec--m')) return;
    const num = (el, key) => { const m = (el.getAttribute('class') || '').match(new RegExp(key + '-\\[([\\d.]+)px\\]')); return m ? +m[1] : 0; };
    // Figma dots: the current one is a long pink pill, the rest small dark circles
    function dotsCtl(box, count) {
      while (box.children.length < count) box.appendChild(box.lastElementChild.cloneNode(true));
      const all = [...box.children], big = num(all[0], 'w'), small = num(all[1], 'size');
      all.forEach((d, i) => { if (i >= count) d.style.display = 'none'; d.classList.add('mdot'); });
      return k => all.forEach((d, i) => { d.style.width = (i === k ? big : small) + 'px'; d.style.background = i === k ? '#e72788' : '#0b0908'; });
    }
    function arrows(p, n, what, fn) {
      p.classList.add('chev', 'chev--l', 'chev--dark'); n.classList.add('chev', 'chev--r', 'chev--dark');
      button(p, 'Попереднє: ' + what, () => fn(-1)); button(n, 'Наступне: ' + what, () => fn(1));
    }
    function swipe(el, fn) {
      let x0 = null, y0 = 0;
      el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      el.addEventListener('touchend', e => {
        if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) fn(dx < 0 ? 1 : -1);
      });
    }
    function slideImg(img, src, d) {   // the next picture slides in from the side it was asked from
      // fast taps: pictures from an unfinished slide go at once, so the newest one is always on top
      [...img.parentElement.children].forEach(c => { if (c.tagName === 'IMG' && c !== img) c.remove(); });
      img.getAnimations().forEach(a => a.cancel());
      if (reduce) { img.src = src; return img; }
      const nu = img.cloneNode(); nu.removeAttribute('loading'); nu.src = src;
      img.after(nu);
      let started = false;
      const go = () => {
        if (started || !nu.isConnected) return; started = true;
        nu.animate([{ transform: `translateX(${d * 100}%)` }, { transform: 'none' }], { duration: 600, easing: EASE });
        img.animate([{ transform: 'none' }, { transform: `translateX(${-d * 100}%)` }], { duration: 600, easing: EASE, fill: 'forwards' });
        setTimeout(() => img.remove(), 620);   // not onfinish: a cancelled animation never finishes
      };
      // a slow photo (phone network) does not hold the slide: after 350 ms it goes anyway
      (nu.decode ? nu.decode() : Promise.resolve()).catch(() => {}).then(go);
      setTimeout(go, 350);
      return nu;
    }

    // phone buttons (the drawn rectangles themselves: their Figma groups are display:contents, so a parent would be the whole frame):
    // «Розрахувати вартість» goes to the phone quiz, the others open the Tilda pop-up
    [['146:210', 'Залишити заявку', 1], ['146:353'], ['146:416'], ['146:470'], ['146:524'], ['146:578'], ['146:927', 'Забронювати дату', 1]].forEach(([id, label, popup]) => {
      const b = $(id); if (!b) return;
      b.dataset.href = '#kviz'; if (popup) b.setAttribute('data-popup', ''); b.setAttribute('role', 'link'); b.tabIndex = 0;
      b.setAttribute('aria-label', label || 'Розрахувати вартість'); b.classList.add('mbtn');
    });

    /* 01 · gallery under «Вам до нас»: one photo, arrows, dots, swipe */
    (function gallery() {
      const box = $('146:289'); if (!box) return;
      let img = box.querySelector('img'); box.style.overflow = 'hidden';
      img.src = PHOTOS[0] + '-s.webp';
      const N = PHOTOS.length, dots = dotsCtl($('146:292'), 10);
      let i = 0;
      function go(d) {
        i = (i + d + N) % N;
        img = slideImg(img, PHOTOS[i] + '-s.webp', d) || img;
        new Image().src = PHOTOS[(i + d + N) % N] + '-s.webp';   // the next one is ready before it is asked for
        dots(Math.round(i / (N - 1) * 9));
      }
      arrows($('146:291'), $('146:303'), 'фото', go);
      swipe(box, go); dots(0);
    })();

    /* 01 · polaroids on the phone tree: a tap brings one closer, as the mouse does on desktop */
    (function mtree() {
      const tree = $('146:15'); if (!tree) return;
      const frame = tree.closest(FR); let on = null;
      const close = () => { if (on) { on.classList.remove('is-big'); on = null; } };
      [...tree.children].forEach(p => {
        p.classList.add('mtree-ph');
        p.addEventListener('click', e => {
          e.stopPropagation();
          if (on === p) return close();
          close();
          // it grows towards the middle of the screen, so the edge never cuts it
          const f = frame.getBoundingClientRect(), r = p.getBoundingClientRect();
          const ox = clamp((r.left - f.left) / Math.max(1, f.width - r.width), 0, 1);
          p.style.transformOrigin = `${(ox * 100).toFixed(1)}% 50%`;
          p.classList.add('is-big'); on = p;
        });
      });
      document.addEventListener('click', close);
      addEventListener('scroll', close, { passive: true });
    })();

    /* 01 · advantages under the hero: soft lines between them, like the programme rows but lighter */
    (function advLines() {
      const ids = ['146:244', '146:247', '146:241', '146:256', '146:263', '146:250', '146:253'];
      const els = ids.map($).filter(Boolean); if (els.length < 2) return;
      const box = els[0].parentElement, lines = [];
      function place() {
        const it = els.map(e => ({ t: e.offsetTop, b: e.offsetTop + e.offsetHeight, l: e.offsetLeft, w: e.offsetWidth })).sort((a, b) => a.t - b.t);
        it.slice(1).forEach((x, i) => {
          const l = lines[i] || (lines[i] = box.appendChild(Object.assign(document.createElement('i'), { className: 'adv-line' })));
          Object.assign(l.style, { top: ((it[i].b + x.t) / 2).toFixed(1) + 'px', left: it[0].l + 'px', width: it[0].w + 'px' });
        });
      }
      place(); document.fonts && document.fonts.ready.then(place);
    })();

    /* 03 · programme: tap a row to open it (each open state is its own Figma frame) */
    (function accordion() {
      const sec = document.getElementById(M ? 'programa-t' : 'programa-m'); if (!sec) return;
      const frames = [...sec.querySelectorAll(FR)];
      const key = el => el.dataset.name.replace(/^Рядок · /, '').replace(/ · відкрито$/, '');
      const openKey = f => key(f.querySelector('[data-name^="Рядок · "][data-name$="· відкрито"]'));
      const byKey = new Map(frames.map(f => [openKey(f), f]));
      frames.forEach(f => f.querySelectorAll('[data-name^="Рядок · "]').forEach(r => {
        const k = key(r), to = byKey.get(k); if (!to) return;
        r.classList.add('macc');
        if (to === f) return;
        button(r, 'Відкрити: ' + k, () => {
          const top = r.getBoundingClientRect().top;
          frames.forEach(x => x.classList.toggle('is-on', x === to));
          // keep the tapped row where the finger was, so the list does not jump
          const nr = [...to.querySelectorAll('[data-name^="Рядок · "]')].find(x => key(x) === k);
          if (nr) scrollBy(0, nr.getBoundingClientRect().top - top);
          if (!reduce && nr) nr.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 500, easing: EASE });
        });
      }));
      // as on desktop: while scrolling, the row that has crossed the middle of the screen opens
      const rowsOf = f => [...f.querySelectorAll('[data-name^="Рядок · "]')].filter(r => byKey.has(key(r)));
      function openByScroll(k) {
        const to = byKey.get(k); if (!to || to.classList.contains('is-on') && to.offsetParent) return;
        frames.forEach(x => x.classList.toggle('is-on', x === to));
        const nr = rowsOf(to).find(x => key(x) === k);
        if (!reduce && nr) {
          nr.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 500, easing: EASE });
          const ph = [...to.querySelectorAll('img')].find(im => { const a = im.getBoundingClientRect(), b = nr.getBoundingClientRect(); return a.top < b.bottom && a.bottom > b.top && a.width > 80; });
          if (ph) ph.animate([{ opacity: 0, transform: 'scale(.9) rotate(-3deg)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE });
        }
      }
      onFrame.push(force => {
        if (!force || !sec.offsetParent) return;
        const vis = frames.find(f => f.offsetParent); if (!vis) return;
        const s = sec.getBoundingClientRect(); if (s.bottom < 0 || s.top > innerHeight) return;
        const mid = innerHeight / 2, rows = rowsOf(vis);
        rows.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
        let k = rows.length ? key(rows[0]) : null;   // until a row reaches the middle, the first one is open
        rows.forEach(r => { if (r.getBoundingClientRect().top < mid) k = key(r); });
        if (k) openByScroll(k);
      });
    })();

    /* 04 · quiz: 3 questions as 2 × 2 circles, then the request form */
    (function quiz() {
      const card = $('146:587'); if (!card || !QUIZ_Q.length) return;
      const prog = $('146:589'), fill = $('146:591'), timer = $('146:592'), title = $('146:593'), first = $('146:594');
      const track = fill.parentElement, f0 = num(fill, 'w');
      fill.style.transition = `width .7s ${EASE}`;
      const setFill = n => { const w = track.offsetWidth || 300, a = f0 / w; fill.style.width = ((a + (1 - a) * Math.min(n, 4) / 4) * 100) + '%'; };
      const opts = document.createElement('div'); opts.className = 'mq-opts'; first.after(opts);
      const answers = []; let step = 0, left = 180, tid = null;
      const tick = () => { timer.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); };
      const startTimer = () => { if (!tid) tid = setInterval(() => { left = Math.max(0, left - 1); tick(); if (!left) clearInterval(tid); }, 1000); };
      const pick = (label, el) => {
        if (card.classList.contains('is-busy')) return;
        answers[step] = label; startTimer(); setFill(step + 1); card.classList.add('is-busy');
        el.parentElement.querySelectorAll('.is-picked').forEach(x => x.classList.remove('is-picked')); el.classList.add('is-picked');
        setTimeout(() => { card.classList.remove('is-busy'); step++; render(); }, 420);
      };
      // the Figma answers of question 1, with their cut-out photos
      [...first.children].forEach((v, j) => { v.classList.add('mq-fig'); button(v, QUIZ_Q[0].o[j], () => pick(QUIZ_Q[0].o[j], v)); });
      function render() {
        setFill(step);
        prog.textContent = `Питання ${Math.min(step + 1, 4)} / 4`;
        first.style.display = step === 0 ? '' : 'none';
        opts.style.display = step === 0 ? 'none' : '';
        opts.innerHTML = ''; opts.classList.remove('is-months');
        if (step === 0) first.querySelectorAll('.is-picked').forEach(x => x.classList.remove('is-picked'));
        else if (step === 3) {
          const q = QUIZ_Q[3]; title.textContent = q.t;
          const list = QUIZ_Q.isNY(answers) ? q.ny.map(o => [o.l, o.c, o.y]) : q.months;
          opts.classList.toggle('is-months', !QUIZ_Q.isNY(answers));
          list.forEach(([l, c, y]) => {
            const b = document.createElement('button'); b.type = 'button'; b.className = 'mq-month';
            if (c === '#fdff83' || c === '#efede8') b.classList.add('is-dark');
            b.innerHTML = `<span class="mq-month__c" style="background:${c}">${l}${y ? `<i>${y}</i>` : ''}</span>`;
            if (answers[3] === l) b.classList.add('is-picked');
            b.addEventListener('click', () => pick(l, b));
            opts.appendChild(b);
          });
        } else if (step < 3) {
          const q = QUIZ_Q[step];
          title.textContent = q.t;
          q.o.forEach((label, j) => {
            const b = document.createElement('button'); b.type = 'button'; b.className = 'mq-opt';
            b.innerHTML = `<span class="mq-opt__ph"><img src="assets/quiz/c${step}-${j}.webp" alt=""></span><span class="mq-opt__t">${label}</span>`;
            if (answers[step] === label) b.classList.add('is-picked');
            b.addEventListener('click', () => pick(label, b));
            opts.appendChild(b);
          });
        } else {
          title.textContent = 'Дякуємо за відповіді!';
          const plot = document.querySelector('.qp__pick.is-chosen');
          opts.innerHTML = `<div class="mq-chips">${answers.map(a => `<span>${a}</span>`).join('')}</div>
            <form class="mq-form" novalidate>
              <label><span class="sr">Ваше ім’я</span><input name="name" autocomplete="name" placeholder="Ваше ім’я" required></label>
              <label><span class="sr">Телефон</span><input name="phone" type="tel" autocomplete="tel" placeholder="+38 (0__) ___-__-__" required></label>
              <label><span class="sr">E-mail</span><input name="email" type="email" autocomplete="email" inputmode="email" placeholder="E-mail" required></label>
              <p class="mq-err" role="alert" hidden></p>
              <button class="mq-send" type="submit">Отримати розрахунок</button>
            </form>`;
          const f = opts.querySelector('form');
          f.addEventListener('submit', async e => {
            e.preventDefault();
            const name = f.elements.name, phone = f.elements.phone, email = f.elements.email, err = f.querySelector('.mq-err');
            const badN = !name.value.trim(), badP = phone.value.replace(/\D/g, '').length < 9, badE = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
            name.classList.toggle('is-bad', badN); phone.classList.toggle('is-bad', badP); email.classList.toggle('is-bad', badE);
            if (badN || badP || badE) { err.hidden = false; err.textContent = badN ? 'Вкажіть, як до вас звертатися.' : badP ? 'Перевірте номер телефону: потрібно щонайменше 9 цифр.' : 'Перевірте e-mail: наприклад, name@company.com.'; (badN ? name : badP ? phone : email).focus(); return; }
            err.hidden = true;
            const data = { occasion: answers[0], place: answers[1], people: answers[2], month: answers[3], plot: plot ? plot.dataset.plot : '', name: name.value.trim(), phone: phone.value.trim(), email: email.value.trim() };
            const send = f.querySelector('.mq-send'); send.disabled = true;
            const res = await sendLead(data);
            send.disabled = false;
            if (res && !res.ok) { err.hidden = false; err.textContent = 'Не вдалося надіслати заявку. Спробуйте ще раз або натисніть «Залишити заявку».'; console.warn('Tilda:', res.error); return; }
            clearInterval(tid);
            title.textContent = 'Дякуємо! Заявку отримали';
            opts.innerHTML = `<p class="mq-done">З вами зв’яжеться менеджер</p>`;
          });
        }
        if (step === 0) title.textContent = QUIZ_Q[0].t;
        if (step > 0) {
          const back = document.createElement('button'); back.type = 'button'; back.className = 'mq-back'; back.textContent = '← Попереднє питання';
          back.addEventListener('click', () => { step--; render(); });
          opts.appendChild(back);
        }
        // the form is taller than the answers: the frame grows with the card instead of cutting it off
        const fr = card.closest(FR), need = Math.max(O.quizH || 653, card.offsetTop + card.offsetHeight + 40);
        fr.style.height = fr.firstElementChild.style.height = need + 'px';
        const band = $('146:586'); if (band) band.style.height = ((O.bandH || 295.187) + need - (O.quizH || 653)) + 'px';
        if (!reduce) [...(step ? opts : first).children].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: i * 60, easing: EASE, fill: 'backwards' }));
      }
      preset(answers, n => { step = n; });
      render();
    })();

    /* 07 · hosts: arrows, dots, the side thumbnails are the previous and the next host */
    (function hosts() {
      const big = $('146:723'); if (!big || !HOSTS_ALL.length) return;
      const H = HOSTS_ALL, n = H.length;
      const frame = big.closest(FR), root = frame.firstElementChild;
      const nameEl = $('146:725'), tags = $('146:726'), descBox = $('146:731'), desc = $('146:732');
      const label = $('146:734'), quote = $('146:735'), sticker = $('146:733'), curl = $('146:755'), text = $('146:724');
      const nextBox = $('146:737'), prevBox = $('146:739');
      const tpl = tags.firstElementChild.cloneNode(true);
      tags.style.flexWrap = 'wrap'; tags.style.width = '350px';
      const t0 = { desc: descBox.offsetTop, tags: tags.offsetTop, h: desc.offsetHeight, tagsH: tags.offsetHeight, sticker: sticker.offsetTop, curl: curl.offsetTop, frame: num(root, 'h') || root.offsetHeight };
      const dots = dotsCtl($('146:742'), n);
      let cur = 0;
      const imgOf = el => el.querySelector('img');
      function fill() {
        const h = H[cur];
        nameEl.textContent = h.name;
        nameEl.style.fontSize = ''; nameEl.style.whiteSpace = 'nowrap';
        if (nameEl.scrollWidth > 350) nameEl.style.fontSize = (parseFloat(getComputedStyle(nameEl).fontSize) * 350 / nameEl.scrollWidth).toFixed(2) + 'px';   // long names shrink to the column
        tags.replaceChildren(...h.tags.map(t => { const k = tpl.cloneNode(true); k.firstElementChild.textContent = t; return k; }));
        desc.textContent = h.desc;
        label.textContent = h.label;
        const cut = h.quote.indexOf('»') + 1;
        quote.children[0].textContent = h.quote.slice(0, cut); quote.children[1].textContent = h.quote.slice(cut);
        // longer texts push the sticker and the end of the frame down
        const dTags = tags.offsetHeight - t0.tagsH;
        descBox.style.top = (t0.desc + dTags) + 'px';
        const grow = Math.max(0, dTags + desc.offsetHeight - t0.h);
        text.style.height = 'auto';
        sticker.style.top = (t0.sticker + grow) + 'px'; curl.style.top = (t0.curl + grow) + 'px';
        frame.style.height = root.style.height = (t0.frame + grow) + 'px';
        [[nextBox, 1], [prevBox, -1]].forEach(([b, d]) => { const im = imgOf(b); im.loading = 'eager'; im.src = H[(cur + d + n) % n].photo; });
        dots(cur);
      }
      // as on desktop, the photos travel: the next host grows from its thumbnail into the big frame,
      // the current one shrinks into the thumbnail on the other side, a new thumbnail fades in
      let busy = false;
      const R = el => el.getBoundingClientRect();
      function flip(box, r, z) {
        const now = R(box), sx = r.width / now.width, sy = r.height / now.height;
        const dx = (r.left - now.left) / ZM, dy = (r.top - now.top) / ZM;
        box.style.zIndex = z;
        box.animate([{ transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
                     { transformOrigin: '0 0', transform: 'none' }], { duration: 900, easing: EASE })
          .onfinish = () => { box.style.zIndex = ''; };
      }
      function go(d) {
        if (busy) return;
        cur = (cur + d + n) % n;
        const was = { big: R(big), from: R(d > 0 ? nextBox : prevBox) };
        const bi = [...big.querySelectorAll('img')]; bi.slice(0, -1).forEach(i => i.remove());
        bi[bi.length - 1].src = H[cur].photo;   // already loaded as the thumbnail
        if (!reduce) [text, sticker].forEach(el => el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: EASE }));
        fill(); restart();
        if (reduce) return;
        busy = true; setTimeout(() => { busy = false; }, 900);
        flip(big, was.from, 6);
        flip(d > 0 ? prevBox : nextBox, was.big, 5);
        (d > 0 ? nextBox : prevBox).animate([{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 250, easing: EASE, fill: 'backwards' });
      }
      big.style.overflow = 'hidden';
      arrows($('146:741'), $('146:749'), 'ведучий', go);
      button(nextBox.parentElement, 'Наступний ведучий', () => go(1));
      button(prevBox.parentElement, 'Попередній ведучий', () => go(-1));
      swipe(big, go);
      let seen = false, timer = null;
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .35 }).observe(frame);
      function restart() { clearInterval(timer); timer = setInterval(() => { if (seen && !document.hidden) go(1); }, 10000); }
      imgOf(big).src = H[0].photo; fill(); restart();
    })();

    /* 08 · shorts: the same 7 videos as on desktop, one and a bit on screen */
    (function shorts() {
      const box = $('146:776'), src = document.querySelector('.shorts__track'); if (!box || !src) return;
      const vids = [...src.children].slice(0, 7);
      const n = vids.length;
      box.innerHTML = `<div class="mshorts${M ? ' mshorts--t' : ''}"></div>`;
      const track = box.firstElementChild;
      track.append(...vids.map(v => { const k = v.cloneNode(true); k.tabIndex = 0; k.querySelector('img').loading = 'lazy'; return k; }));
      const cards = [...track.children], dots = dotsCtl($('146:790'), n);
      let pos = 0;
      function put(i) { pos = (i + n) % n; track.style.transform = `translateX(${-pos * (O.step || 295.93)}px)`; dots(pos); }
      function stop() { cards.forEach(c => { if (c.querySelector('iframe')) c.innerHTML = c.dataset.poster; }); }
      const go = d => { stop(); put(pos + d); };
      function play(card) {
        if (!card || card.querySelector('iframe')) return;
        stop(); card.dataset.poster = card.innerHTML;
        card.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${card.dataset.yt}?autoplay=1&playsinline=1&rel=0" title="Відео від команди" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
      }
      track.addEventListener('click', e => { const c = e.target.closest('.short'); if (!c) return; const i = cards.indexOf(c); if (i !== pos) put(i); play(c); });
      track.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(e.target.closest('.short')); } });
      arrows($('146:789'), $('146:801'), 'відео', go);
      swipe(box, go); put(0);
    })();
  }
  phoneUI(null);
  // tablet frames (Figma 174:2) are rearranged copies of the phone ones: the same behaviour on their own nodes
  phoneUI({
    '146:210': '174:1006', '146:353': '174:1149', '146:416': '229:51', '146:470': '229:132', '146:524': '229:204', '146:578': '229:276',
    '146:927': '174:1588',
    '146:289': '174:1085', '146:292': '174:1088', '146:291': '174:1087', '146:303': '174:1099', '146:15': '174:811',
    '146:586': '174:1157', '146:587': '174:1158', '146:589': '174:1160', '146:591': '174:1162', '146:592': '174:1163', '146:593': '174:1164', '146:594': '174:1165',
    '146:776': '174:1437', '146:789': '174:1450', '146:790': '174:1451', '146:801': '174:1462',
    _: { quizH: 1073, bandH: 539.66, step: 429.1 },
  });

  /* ---------- 07 · tablet hosts (Figma 174:1383): big photo, text on the right, the next four hosts as thumbnails ---------- */
  (function tabletHosts() {
    const big = $('174:1384'); if (!big || !HOSTS_ALL.length) return;
    const H = HOSTS_ALL, n = H.length, frame = big.closest('.frame--t'), root = frame.firstElementChild;
    const nameEl = $('174:1386'), tags = $('174:1387'), desc = $('174:1393'), label = $('174:1395'), quote = $('174:1396');
    const sticker = $('174:1394'), curl = $('174:1416'), row = $('219:1144');
    const thumbs = [...row.children], tpl = tags.firstElementChild.cloneNode(true);
    const dotBox = $('174:1403'); while (dotBox.children.length < n) dotBox.appendChild(dotBox.lastElementChild.cloneNode(true));
    const dots = [...dotBox.children];
    const t0 = { sticker: sticker.offsetTop, curl: curl.offsetTop, curlL: curl.offsetLeft };
    const f0 = root.offsetHeight, pad0 = f0 - (row.offsetTop + row.offsetHeight);   // frame height and the space under the thumbnails
    // per-host layout from the Figma states 174:1383, 237:2, 237:51, 237:98, 237:147, 237:194 (positions in the 768 frame)
    // name, tags, desc top · desc font size · sticker and arrow top (Figma node y) · arrow x and rotation · thumbnails top
    const FIG = { sticker: 423.15, curl: 444.02, curlX: 663.19, curlR: 14.05 };
    const LT = [
      { name: 152.93, tags: 252.92, desc: 297.27, fs: 16, st: 423.15, cu: 444.02, row: 547.16 },
      { name: 142.93, tags: 238, desc: 312.48, fs: 14, st: 427.37, cu: 455.13, cuX: 659.45, cuR: 6.23, row: 541.37 },
      { name: 161.93, tags: 253.92, desc: 297.27, fs: 16, st: 395.15, cu: 416.02, row: 541.16 },
      { name: 152.93, tags: 202.31, desc: 277.53, fs: 16, st: 413.15, cu: 434.02, row: 542.16 },
      { name: 152.93, tags: 242.92, desc: 317.48, fs: 16, st: 425.37, cu: 446.24, row: 542 },
      { name: 145.93, tags: 237.01, desc: 313.48, fs: 15, st: 418.37, cu: 439.24, row: 542.37 },
      { name: 152.93, tags: 252.92, desc: 297.27, fs: 15, st: 423.15, cu: 444.02, row: 547.16 },
      { name: 152.93, tags: 252.92, desc: 297.27, fs: 15, st: 423.15, cu: 444.02, row: 547.16 },
    ];
    tags.style.flexWrap = 'wrap'; tags.style.width = '316px'; tags.style.rowGap = '5px';
    desc.style.height = 'auto';
    let cur = 0;
    const photo = el => el.querySelector('img');
    function fill() {
      const h = H[cur];
      nameEl.textContent = h.name;
      tags.replaceChildren(...h.tags.map(t => { const k = tpl.cloneNode(true); k.firstElementChild.textContent = t; return k; }));
      desc.textContent = h.desc; label.textContent = h.label;
      const cut = h.quote.indexOf('»') + 1;
      quote.children[0].textContent = h.quote.slice(0, cut); quote.children[1].textContent = h.quote.slice(cut);
      photo(big).src = h.photo;
      thumbs.forEach((t, i) => {
        const k = (cur + 1 + i) % n; t.dataset.k = k;
        const im = photo(t); im.loading = 'eager'; im.src = H[k].photo;
        t.querySelector('p').textContent = H[k].cap || H[k].name.split(' ')[0];
        t.setAttribute('aria-label', 'Показати ведучого: ' + H[k].name);
      });
      const L = LT[cur] || LT[0];
      // the Figma offsets are the minimum: a longer name, tags or text push everything under them down
      nameEl.style.top = L.name + 'px'; desc.style.fontSize = L.fs + 'px';
      const tTop = Math.max(L.tags, L.name + nameEl.offsetHeight + 16);
      tags.style.top = tTop + 'px';
      const dTop = Math.max(L.desc, tTop + tags.offsetHeight + 16);
      desc.style.top = dTop + 'px';
      const shift = Math.max(0, dTop + desc.offsetHeight + 22 - L.st);
      sticker.style.top = (t0.sticker + L.st - FIG.sticker + shift) + 'px';
      curl.style.top = (t0.curl + L.cu - FIG.curl + shift) + 'px';
      curl.style.left = (t0.curlL + (L.cuX || FIG.curlX) - FIG.curlX) + 'px';
      curl.style.transform = L.cuR ? 'rotate(' + (FIG.curlR - L.cuR) + 'deg)' : '';
      row.style.top = (L.row + shift) + 'px';
      frame.style.height = root.style.height = Math.max(f0, L.row + shift + row.offsetHeight + pad0) + 'px';
      dots.forEach((d, i) => { d.classList.add('mdot'); d.style.width = (i === cur ? 29.763 : 9.921) + 'px'; d.style.background = i === cur ? '#e72788' : '#0b0908'; });
    }
    function show(k) {
      cur = (k + n) % n; fill(); restart();
      if (reduce) return;
      [big, nameEl, tags, desc, sticker].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: i * 40, easing: EASE, fill: 'backwards' }));
      thumbs.forEach((t, i) => t.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 120 + i * 60, easing: EASE, fill: 'backwards' }));
    }
    thumbs.forEach(t => { t.classList.add('tthumb'); button(t, 'Показати ведучого', () => show(+t.dataset.k)); });
    const prev = $('174:1402'), next = $('174:1410');
    prev.classList.add('chev', 'chev--l', 'chev--dark'); next.classList.add('chev', 'chev--r', 'chev--dark');
    button(prev, 'Попередній ведучий', () => show(cur - 1)); button(next, 'Наступний ведучий', () => show(cur + 1));
    let x0 = null;
    big.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    big.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1)); });
    let seen = false, timer = null;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .35 }).observe(frame);
    function restart() { clearInterval(timer); timer = setInterval(() => { if (seen && !document.hidden && frame.offsetParent) show(cur + 1); }, 10000); }
    fill(); restart();
  })();

  /* ---------- 11 · FAQ: one answer open at a time; the questions of a row share one height ---------- */
  (() => {
    const root = document.querySelector('.nfaq'); if (!root) return;
    const items = [...root.querySelectorAll('.nfaq__item')], heads = items.map(i => i.querySelector('.nfaq__q'));
    const grid = root.querySelector('.nfaq__grid');
    let raf = 0;
    const even = () => {
      root.style.setProperty('--nfaq-h', '0px');
      if (getComputedStyle(grid).gridTemplateColumns.split(' ').length < 2) return;   // one column: natural heights
      root.style.setProperty('--nfaq-h', Math.max(...heads.map(h => Math.ceil(h.getBoundingClientRect().height))) + 'px');
    };
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(even); };
    if (window.ResizeObserver) new ResizeObserver(later).observe(grid); else addEventListener('resize', later);
    if (document.fonts) document.fonts.ready.then(later);
    const set = (item, open) => {
      item.classList.toggle('is-open', open);
      item.querySelector('.nfaq__q').setAttribute('aria-expanded', String(open));
      item.querySelector('.nfaq__a').hidden = !open;
    };
    heads.forEach((h, k) => h.addEventListener('click', () => {
      const open = h.getAttribute('aria-expanded') !== 'true';
      items.forEach((it, j) => set(it, j === k && open));
    }));
  })();
})();
