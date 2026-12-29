(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // Details from config.js; blanks stay hidden
  const cfg = window.APEX || {};
  $$('[data-fill]').forEach(el => { const v = cfg[el.dataset.fill]; if (v) el.textContent = (el.dataset.pre || '') + v + (el.dataset.post || ''); });
  $$('[data-need]').forEach(el => { if (!cfg[el.dataset.need]) el.hidden = true; });

  // Nav
  const nav = $('#nav'), burger = $('.burger'), bar = $('.bar'), home = document.body.classList.contains('home');
  const menu = open => { nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
  $('#menu').addEventListener('click', e => e.target.closest('a') && menu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });

  // Service tabs
  const tabs = $$('[role=tab]');
  const pick = t => tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; pick(n); n.focus(); }
    });
  });

  // Before / after
  $$('.ba').forEach(b => { const r = $('input', b); const f = () => b.style.setProperty('--x', r.value + '%'); r.addEventListener('input', f); f(); });

  // Process: scroll pulls the squeegee across
  const proc = $('.proc');
  if (proc && !calm) {
    proc.classList.add('pin');
    const p2 = $('.p2', proc), p3 = $('.p3', proc), edge = $('.edge', proc);
    const ease = t => t * t * (3 - 2 * t);
    const run = () => {
      const r = proc.getBoundingClientRect(), t = clamp(-r.top / (r.height - innerHeight));
      const a = ease(clamp((t - .2) / .26)), b = ease(clamp((t - .62) / .26));
      p2.style.setProperty('--p', a); p3.style.setProperty('--p', b);
      const live = b > 0 ? b : a;
      edge.style.setProperty('--p', live);
      edge.style.visibility = live > 0 && live < 1 ? 'visible' : 'hidden';
    };
    let q = false; const ask = () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; run(); }); } };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); run();
  }

  if (!home) return;
  const hero = $('.hero');
  let last = 0;
  const onScroll = () => {
    const y = scrollY, past = y > hero.offsetHeight - 90;
    nav.classList.toggle('solid', past || y > 10);
    nav.classList.toggle('away', past && y > last + 2 && !nav.classList.contains('open'));
    if (y < last - 2 || !past) nav.classList.remove('away');
    bar.classList.toggle('on', past); last = y;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (calm) return;

  // Hero clip sits over the still once it can play
  const vid = $('video', hero);
  if (vid && !(navigator.connection && navigator.connection.saveData)) {
    vid.src = vid.dataset.src;
    vid.addEventListener('playing', () => vid.classList.add('on'), { once: true });
    new IntersectionObserver(([e]) => { if (e.isIntersecting) vid.play().catch(() => {}); else vid.pause(); }).observe(hero);
  }

  // Hero grime: dust on the glass, wiped by the blade, then by the visitor
  const cv = $('canvas', hero), g = cv.getContext('2d'), blade = $('.blade', hero);
  let W, H, B, spent = false;
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
  const dirt = () => {
    W = cv.clientWidth; H = cv.clientHeight; B = H * .37;
    const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(176,168,148,.66)'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) { // cloudy patches
      const x = rnd() * W, y = rnd() * H, r = (.08 + rnd() * .2) * W, c = g.createRadialGradient(x, y, 0, x, y, r), k = rnd() > .5 ? '112,100,78' : '214,208,192';
      c.addColorStop(0, `rgba(${k},.2)`); c.addColorStop(1, `rgba(${k},0)`); g.fillStyle = c; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 34; i++) { // dried drips
      const x = rnd() * W, y = rnd() * H * .7, l = H * (.1 + rnd() * .4);
      g.strokeStyle = `rgba(92,82,62,${.08 + rnd() * .14})`; g.lineWidth = 1 + rnd() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rnd() * 6 - 3, y + l / 2, x + rnd() * 8 - 4, y + l); g.stroke();
    }
    for (let i = 0; i < W * H / 900; i++) { // specks and water spots
      const x = rnd() * W, y = rnd() * H, r = rnd() * rnd() * 5 + .4;
      g.beginPath(); g.arc(x, y, r, 0, 7);
      if (r > 2.4) { g.strokeStyle = 'rgba(92,82,62,.24)'; g.lineWidth = 1; g.stroke(); } else { g.fillStyle = `rgba(80,70,52,${.12 + rnd() * .2})`; g.fill(); }
    }
  };
  const wipe = (x0, y0, x1, y1, size, cap = 'round') => {
    g.globalCompositeOperation = 'destination-out'; g.lineCap = cap; g.lineWidth = size; g.strokeStyle = '#000';
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  const place = (x, y, size, rot = 0) => { blade.style.height = size + 'px'; blade.style.transform = `translate(${x - 8}px,${y - size / 2}px) rotate(${rot}deg)`; };
  const small = matchMedia('(max-width:760px),(max-aspect-ratio:1/1)').matches, touch = matchMedia('(hover:none)').matches;
  dirt();
  const E = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  const passes = () => { const full = small || touch, o = B * .55;
    return [[W + o, .16, -o, .16], [-o, .5, W + o, .5], [W + o, .84, full ? -o : W * .62, .84]]; };
  const intro = (ps, then) => {
    const dur = 950; let i = 0, t0 = 0, px;
    blade.style.opacity = 1;
    const tick = now => {
      if (!t0) { t0 = now; px = ps[i][0]; }
      const p = ps[i], k = E(clamp((now - t0) / dur)), x = p[0] + (p[2] - p[0]) * k, y = p[1] * H;
      wipe(px + Math.sign(px - x) * 2, y, x, y, B, 'butt'); place(x, y, B); px = x;
      if (now - t0 >= dur) { i++; t0 = 0; if (i >= ps.length) return then(); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const finish = () => {
    if (small || touch) { blade.style.opacity = 0; g.clearRect(0, 0, W, H); spent = true; return; }
    ready = true;
    // Nobody took over? The badger finishes the job.
    setTimeout(() => { if (moved || spent) return; ready = false; intro([[W * .62, .84, -B, .84]], () => { spent = true; blade.style.opacity = 0; g.clearRect(0, 0, W, H); }); }, 2200);
  };
  let ready = false, moved = false, prev = null;
  hero.addEventListener('pointermove', e => {
    if (!ready || spent || e.pointerType === 'touch') return;
    const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = B * .5;
    if (prev) wipe(prev[0], prev[1], x, y, s);
    prev = [x, y]; moved = true; blade.style.opacity = 1; place(x, y, s);
  });
  hero.addEventListener('pointerleave', () => { prev = null; blade.style.opacity = ready ? 0 : 1; });
  let rw = innerWidth;
  addEventListener('resize', () => { if (Math.abs(innerWidth - rw) > 2) { rw = innerWidth; spent = true; g.clearRect(0, 0, cv.width, cv.height); blade.style.opacity = 0; } });
  setTimeout(() => intro(passes(), finish), 700);
})();
