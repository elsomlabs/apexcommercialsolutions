(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const cfg = window.APEX || {}, form = $('form'), done = $('#done');
  const el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); n.append(...k); return n; };

  // Validation
  const msg = { name: 'Enter your full name.', email: 'Enter an email address like name@company.com.', phone: 'Enter a phone number with at least 10 digits.' };
  const bad = i => !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value.trim())) || (i.type === 'tel' && i.value.replace(/\D/g, '').length < 10);
  const check = i => { const b = bad(i); i.setAttribute('aria-invalid', b); $('#' + i.id + '-e').textContent = b ? msg[i.id] : ''; return !b; };
  const need = $$('[required]', form);
  need.forEach(i => {
    i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') check(i); });
    // Wait out the click that caused the blur, so a message appearing never moves the button under it
    i.addEventListener('blur', () => setTimeout(() => { if (i.value) check(i); }, 250));
  });

  // Sending: to the endpoint when there is one, otherwise a ready-to-send email
  async function send(subject, lines) {
    const err = $('#form-e'), btn = $('[type=submit]', form); err.textContent = '';
    const h = $('h2', done), p = $('.lede', done), link = $('#mailto');
    if (cfg.formEndpoint) {
      btn.disabled = true;
      try {
        const r = await fetch(cfg.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ subject, ...Object.fromEntries(lines) }) });
        if (!r.ok) throw 0;
      } catch { err.textContent = 'Your request did not go through. Try again, or call (555) 555-0142.'; return; }
      finally { btn.disabled = false; }
    } else {
      const url = 'mailto:' + cfg.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.filter(l => l[1]).map(l => l[0] + ': ' + l[1]).join('\r\n'));
      h.textContent = 'One more step: press send.';
      p.replaceChildren('Your request is written up in your email app, addressed to ', el('strong', { textContent: cfg.email }), '. Send it and we will take it from there. No email app? Call ', el('a', { href: 'tel:+15555550142', textContent: '(555) 555-0142' }), '.');
      link.href = url; link.hidden = false; location.href = url;
    }
    form.hidden = true; done.hidden = false; const s = $('#sum'); if (s) s.hidden = true;
    done.focus({ preventScroll: true }); scrollTo({ top: done.getBoundingClientRect().top + scrollY - 110 });
  }
  $('#again').addEventListener('click', () => { location.href = location.pathname; });
  const v = id => ($('#' + id) || {}).value || '';
  const valid = () => { const b = need.filter(i => !check(i)); if (b[0]) b[0].focus(); return !b.length; };

  if (form.id === 'free') {
    form.addEventListener('submit', e => {
      e.preventDefault(); if (!valid()) return;
      send('Free estimate request', [['Full name', v('name')], ['Company', v('company')], ['Email', v('email')], ['Phone', v('phone')], ['Best way to reach you', v('reach')], ['Property type', v('type')], ['Approx. square footage', v('sqft')], ['Property address', v('address')],
        ['What needs taking on', $$('[name=services]:checked').map(x => x.value).join(', ')], ['How often', v('often')], ['Preferred hours', v('hours')], ['Ideal start date', v('start')], ['Details', v('notes')]]);
    });
    return;
  }

  // Plan builder
  const F = ['Daily', '3x a week', 'Weekly', 'Bi-weekly', 'Monthly', 'Quarterly', 'One-time'];
  const SEMI = ['floor', 'carpet', 'strip']; // these also offer Semi-annual
  const freqs = id => SEMI.includes(id) ? [...F.slice(0, -1), 'Semi-annual', 'One-time'] : F;
  const L = [['rest', 'Restroom cleaning & restocking', 'Daily'], ['trash', 'Trash & recycling removal', 'Daily'], ['dust', 'Dusting & surface wiping', 'Weekly'], ['vac', 'Vacuuming & mopping', '3x a week'], ['break', 'Break room & kitchen', 'Daily'], ['lobby', 'Lobby & common areas', 'Daily'], ['glass', 'Glass & entry doors', 'Weekly'], ['disinfect', 'Disinfecting high-touch points', 'Daily'], ['floor', 'Floor cleaning', 'Weekly'], ['carpet', 'Carpet cleaning', 'Monthly'], ['strip', 'Stripping, waxing & buffing', 'Quarterly']];
  const add = (new URLSearchParams(location.search).get('add') || '').split(',').filter(x => L.some(l => l[0] === x));
  const st = { on: new Set(add.length ? add : ['rest', 'trash', 'vac', 'floor']), fq: Object.fromEntries(L.map(l => [l[0], l[2]])), n: { 'Restrooms': 2, 'Kitchens / break rooms': 1 }, areas: [] };
  const list = $('#pick'), boxes = {};
  L.forEach(([id, label]) => {
    const c = boxes[id] = el('input', { type: 'checkbox', checked: st.on.has(id) });
    const s = el('select', {}, ...freqs(id).map(f => el('option', { textContent: f }))); s.value = st.fq[id]; s.setAttribute('aria-label', 'How often: ' + label);
    c.addEventListener('change', () => { c.checked ? st.on.add(id) : st.on.delete(id); draw(); });
    s.addEventListener('change', () => { st.fq[id] = s.value; draw(); });
    list.append(el('li', {}, el('label', {}, c, label), s));
  });
  const setAll = on => { L.forEach(([id]) => { boxes[id].checked = on; on ? st.on.add(id) : st.on.delete(id); }); draw(); };
  $('#all').onclick = () => setAll(true); $('#none').onclick = () => setAll(false);
  const counter = (name, get, set, min) => { const o = el('output', { textContent: get() }); const b = (t, l, d) => { const x = el('button', { type: 'button', className: 'q', textContent: t }); x.setAttribute('aria-label', l + ' ' + name.toLowerCase()); x.onclick = () => { set(Math.max(min, get() + d)); o.textContent = get(); draw(); }; return x; }; return [b('−', 'Fewer', -1), o, b('+', 'More', 1)]; };
  $$('[data-count]').forEach(d => { const k = d.dataset.count; d.append(...counter(k, () => st.n[k], x => { st.n[k] = x; }, 0)); });
  const rows = $('#areas');
  const addArea = name => {
    const f = name && st.areas.find(a => a.name === name); if (f) f.count++; else st.areas.push({ name, count: 1 });
    drawAreas(); if (!name) $('.area-row:last-child input').focus();
  };
  const drawAreas = () => { rows.replaceChildren(...st.areas.map(a => {
    const i = el('input', { type: 'text', value: a.name, placeholder: 'Area name' }); i.setAttribute('aria-label', 'Area name'); i.oninput = () => { a.name = i.value; draw(); };
    const x = el('button', { type: 'button', className: 'txt', textContent: 'Remove' }); x.setAttribute('aria-label', 'Remove ' + (a.name || 'area')); x.onclick = () => { st.areas.splice(st.areas.indexOf(a), 1); drawAreas(); $('#addarea').focus(); };
    return el('div', { className: 'area-row' }, i, el('div', { className: 'count' }, ...counter(a.name || 'area', () => a.count, n => { a.count = n; }, 1)), x);
  })); draw(); };
  ['Offices', 'Conference rooms', 'Lobby / reception', 'Hallways', 'Stairwells', 'Locker rooms', 'Showroom'].forEach(q => $('#chips').append(el('button', { type: 'button', textContent: '+ ' + q, onclick: () => addArea(q) })));
  $('#addarea').onclick = () => addArea('');
  $('#biz').onchange = $('#sqft').oninput = () => draw();

  const picks = () => L.filter(l => st.on.has(l[0])).map(l => [l[1], st.fq[l[0]]]);
  const prop = () => [['Business', v('biz')], ['Square footage', v('sqft') ? v('sqft') + ' sq ft' : 'Not given yet'], ...Object.entries(st.n).map(([k, n]) => [k, String(n)]), ...st.areas.filter(a => a.name.trim()).map(a => [a.name, String(a.count)])];
  const lines = r => r.map(([a, b]) => el('div', {}, el('span', { textContent: a }), el('span', { textContent: b })));
  let step = 1;
  function draw() {
    const p = picks(); $('#s-n').textContent = p.length + (p.length === 1 ? ' service' : ' services');
    $('#s-svc').replaceChildren(...(p.length ? lines(p) : [el('p', { textContent: 'No services selected yet. Pick at least one to build your plan.' })]));
    $('#s-prop').replaceChildren(...lines(prop())); if (p.length) $('#pick-e').textContent = '';
  }
  const go = n => {
    if (n > 1 && !st.on.size) { if (step !== 1) show(1); $('#pick-e').textContent = 'Pick at least one service to build your plan.'; return false; }
    show(n); return true;
  };
  const show = n => {
    step = n; $$('[data-step]').forEach(s => { s.hidden = +s.dataset.step !== n; });
    $$('.steps button').forEach(b => +b.dataset.go === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    const t = $('.steps').getBoundingClientRect().top + scrollY - 100; if (scrollY > t || t - scrollY > innerHeight * .5) scrollTo({ top: t });
    $(`[data-step="${n}"] h2`).focus({ preventScroll: true });
  };
  $$('[data-go]').forEach(b => b.addEventListener('click', () => go(+b.dataset.go)));
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && step < 3 && e.target.tagName === 'INPUT') e.preventDefault(); });
  const submit = () => {
    if (!go(3) || !valid()) return;
    send('Plan estimate request', [['Full name', v('name')], ['Company', v('company')], ['Email', v('email')], ['Phone', v('phone')], ['Property address', v('address')], ['Services', picks().map(p => p.join(' (') + ')').join(', ')], ...prop(), ['Notes', v('notes')]]);
  };
  form.addEventListener('submit', e => { e.preventDefault(); submit(); });
  $('#s-go').onclick = () => step === 3 ? submit() : go(3);
  draw();
})();
