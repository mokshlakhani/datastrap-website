// DataStrap website: motion and the few live pieces. No libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const ECG = 'M0,60 L118,60 L130,52 L140,60 L170,60 L178,70 L190,14 L202,100 L212,60 L246,60 L258,48 L272,60 L400,60';

  // The portrait is personal and git-ignored: fall back to the app's placeholder if it isn't deployed.
  $$('img[src="portrait.webp"]').forEach(img => img.addEventListener('error', () => { img.src = 'placeholder-man.webp'; }, { once: true }));

  // Placeholder links (data-dummy) go nowhere and don't jump to the top.
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('a[data-dummy]')) e.preventDefault(); });

  // ---------- Icons (Phosphor, from the app's icons.js) ----------
  $$('[data-ph]').forEach(el => { el.innerHTML = ph(el.dataset.ph, '', el.dataset.w || 'regular'); });

  // ---------- Headings: split into words that rise from behind a mask ----------
  $$('[data-words]').forEach(el => {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split(/\s+/).map((w, i) => `<span class="w" aria-hidden="true"><span style="--wi:${i}">${w}</span></span>`).join(' ');
  });

  // Within each section, things arrive in order: heading words, then copy, then cards.
  $$('section').forEach(sec => $$('.reveal, .reveal-card', sec).forEach((el, i) => el.style.setProperty('--d', `${120 + i * 80}ms`)));

  // ---------- Intro: the ECG draws, the screen splits on it ----------
  const intro = $('.intro');
  const start = () => document.body.classList.add('ready');
  if (reduced) { intro.classList.add('done'); start(); }
  else {
    document.body.classList.add('intro-on');
    setTimeout(() => { intro.classList.add('split'); start(); }, 680);
    setTimeout(() => { intro.classList.add('done'); document.body.classList.remove('intro-on'); }, 1400);
  }

  // ---------- Count-ups ----------
  const fmt = (v, dp) => v.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
  function countUp(el, delay = 0) {
    if (el.dataset.done) return;
    el.dataset.done = 1;
    const to = parseFloat(el.dataset.count), dp = +(el.dataset.dp || 0);
    if (reduced) { el.textContent = fmt(to, dp); return; }
    el.textContent = fmt(0, dp);
    const T = 1100;
    setTimeout(() => {
      const t0 = performance.now();
      const tick = now => {
        const p = clamp((now - t0) / T, 0, 1), e = 1 - Math.pow(1 - p, 4);
        el.textContent = fmt(to * e, dp);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, delay);
  }
  $$('.portrait [data-count]').forEach((el, i) => { el.textContent = '0'; setTimeout(() => countUp(el), reduced ? 0 : 1300 + i * 90); });

  // ---------- Reveal on scroll ----------
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target;
      el.classList.add('in');
      $$('[data-count]', el).forEach(n => countUp(n, 200));
      if (el.id === 'strain-card') drawHR();
      if (el.id === 'mode-stage') renderMode(stage.dataset.mode);
      if (el.contains($('#setup-term'))) typeSetup();
      io.unobserve(el);
    }
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .reveal-card, [data-words], .idx, #hypno').forEach(el => io.observe(el));

  // ---------- Heart-rate day (strain card) ----------
  // A believable day: low and steady asleep, a run at 7, a desk day, the gym at 6.
  const hr = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let m = 0; m < 1440; m += 5) {
    const h = m / 60;
    let v = h < 6.8 ? 54 - 4 * Math.sin(h / 6.8 * Math.PI) : 72 + 6 * Math.sin(h * 1.3);
    if (h >= 7 && h < 7.9) v = 150 + 22 * Math.sin((h - 7) / 0.9 * Math.PI) + rnd() * 8;
    if (h >= 7.9 && h < 8.3) v = 110 - (h - 7.9) * 80;
    if (h >= 12.4 && h < 12.9) v = 98;
    if (h >= 18 && h < 19.2) v = 118 + 34 * Math.abs(Math.sin((h - 18) * 9)) + rnd() * 6;
    if (h >= 22.8) v = 60 - (h - 22.8) * 3;
    hr.push(v + (rnd() - 0.5) * 6);
  }
  const X = i => i / (hr.length - 1) * 1000, Y = v => 260 - (v - 40) / (190 - 40) * 260;
  const d = hr.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('');
  $('#hr-line').setAttribute('d', d);
  $('#hr-area').setAttribute('d', `${d}L1000,260L0,260Z`);
  function drawHR() {
    const line = $('#hr-line'), scan = $('#hr-scan');
    if (reduced) { line.style.strokeDashoffset = 0; return; }
    const T = 1600, t0 = performance.now() + 250;
    const tick = now => {
      const p = clamp((now - t0) / T, 0, 1), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      line.style.strokeDashoffset = 1 - e;
      scan.setAttribute('x1', e * 1000); scan.setAttribute('x2', e * 1000);
      scan.style.opacity = p > 0 && p < 1 ? .7 : 0;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ---------- Hypnogram ----------
  const STAGES = { wake: [0, 'var(--st-wake)'], rem: [1, 'var(--st-rem)'], light: [2, 'var(--st-light)'], deep: [3, 'var(--st-deep)'] };
  const night = [['wake', 2], ['light', 14], ['deep', 34], ['light', 22], ['rem', 12], ['light', 26], ['deep', 26], ['light', 18], ['wake', 3], ['light', 20],
    ['rem', 24], ['light', 30], ['deep', 14], ['light', 28], ['rem', 30], ['wake', 4], ['light', 34], ['rem', 36], ['light', 18], ['wake', 5]];
  const total = night.reduce((s, [, m]) => s + m, 0);
  let acc = 0;
  $('#hypno-plot').innerHTML = night.map(([st, m], i) => {
    const [row, c] = STAGES[st], left = acc / total * 100, w = m / total * 100;
    acc += m;
    return `<span class="seg" style="left:${left}%;width:calc(${w}% - 2px);top:${row * 25 + 2.5}%;--c:${c};transition-delay:${200 + i * 35}ms"></span>`;
  }).join('');

  // ---------- Three rings, scrubbed by scroll ----------
  const RINGS = [
    { label: 'Recovery', to: 74, unit: '%', sub: 'Optimal', glow: 'var(--green)', frac: .74 },
    { label: 'Sleep score', to: 86, unit: '', sub: '7h 42m asleep', glow: 'var(--periwinkle)', frac: .86 },
    { label: 'Day strain', to: 14.6, unit: '/21', sub: 'Strenuous', glow: 'var(--blue)', frac: 14.6 / 21, dp: 1 },
  ];
  const arcs = $$('.dial .arc');
  arcs.forEach(a => { const C = 2 * Math.PI * a.r.baseVal.value; a.style.strokeDasharray = C; a.style.strokeDashoffset = C; a._C = C; });
  const ringsSec = $('#rings'), steps = $$('.ring-step'), visual = $('.rings-visual');
  const numEl = $('#dial-num'), unitEl = $('#dial-unit'), labelEl = $('#dial-label'), subEl = $('#dial-sub');
  let lastStep = -1;
  function ringsFrame() {
    const r = ringsSec.getBoundingClientRect();
    const mobile = innerWidth <= 899;
    const span = mobile ? r.height - innerHeight * .6 : r.height - innerHeight;
    const p = clamp(-r.top / Math.max(1, span), 0, 1) * 3;
    const active = clamp(Math.floor(p), 0, 2);
    arcs.forEach((a, i) => {
      const f = clamp((p - i) * 1.25, 0, 1), e = 1 - Math.pow(1 - f, 3);
      a.style.strokeDashoffset = a._C * (1 - RINGS[i].frac * e);
      a.classList.toggle('dim', i !== active && p > 0.02);
    });
    const R = RINGS[active], f = clamp((p - active) * 1.6, 0, 1), e = 1 - Math.pow(1 - f, 3);
    numEl.textContent = fmt(R.to * e, R.dp || 0);
    if (active !== lastStep) {
      lastStep = active;
      unitEl.textContent = R.unit; labelEl.textContent = R.label; subEl.textContent = R.sub;
      visual.style.setProperty('--glow', R.glow);
      subEl.style.color = R.glow;
      steps.forEach((s, i) => s.classList.toggle('on', i === active));
      if (!reduced) $('.dial-center').animate([{ opacity: 0, transform: 'scale(.92)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.1,1)' });
    }
  }

  // ---------- Modes: the app's own takeover animations ----------
  const MODES = {
    std: {
      name: 'Standard', desc: 'Recovery, sleep and steps. Nothing else.',
      tabs: [['house', 'Today'], ['moon', 'Sleep'], ['walk', 'Activity'], ['heart', 'Heart']],
      tiles: [['battery-charging', 'Recovery', '74', '%', 'var(--green)'], ['moon', 'Sleep score', '86', '', 'var(--periwinkle)'], ['footprints', 'Steps', '9,412', '', 'var(--blue)'],
        ['heart', 'Resting HR', '52', 'bpm', 'var(--rose)'], ['audio-waveform', 'HRV', '68', 'ms', 'var(--rose)'], ['droplet', 'SpO₂', '97', '%', 'var(--amber)']],
    },
    perf: {
      name: 'Performance', desc: 'Strain, stress, body age and every driver behind them.',
      tabs: [['house', 'Today'], ['battery-charging', 'Recovery'], ['moon', 'Sleep'], ['zap', 'Strain'], ['heart', 'Heart']],
      tiles: [['zap', 'Strain', '14.6', '/21', 'var(--blue)'], ['brain', 'Stress', '31', '', 'var(--rose)'], ['thermometer', 'Skin temp', '+0.2', '°C', 'var(--cyan)'],
        ['wind', 'Breathing', '14.1', '/min', 'var(--cyan)'], ['gauge', 'VO₂ max', '52', '', 'var(--green)'], ['hourglass', 'Body age', '21.4', 'y', 'var(--yellow)'],
        ['flame', 'Zone minutes', '68', 'min', 'var(--amber)'], ['dumbbell', 'Workouts', '2', '', 'var(--blue)'], ['audio-waveform', 'HRV', '68', 'ms', 'var(--rose)']],
    },
  };
  const stage = $('#mode-stage'), layer = $('.mt-layer', stage);
  const spark = i => {
    let s = 11 + i * 3; const pts = [];
    for (let k = 0; k < 12; k++) { s = (s * 9301 + 49297) % 233280; pts.push(`${k ? 'L' : 'M'}${k * 9.1},${(4 + s / 233280 * 18).toFixed(1)}`); }
    return `<svg class="spark" viewBox="0 0 100 26" preserveAspectRatio="none"><path pathLength="1" d="${pts.join('')}"/></svg>`;
  };
  function renderMode(m) {
    const M = MODES[m];
    stage.dataset.mode = m;
    $$('[data-mode-btn]', stage).forEach(b => b.setAttribute('aria-pressed', b.dataset.modeBtn === m));
    $('#mode-name').textContent = M.name;
    $('#mode-desc').textContent = M.desc;
    $('#mode-tabs').innerHTML = M.tabs.map(([ic, t], i) => `<li style="--i:${i}">${ph(ic)}${t}</li>`).join('');
    $('#mode-tiles').innerHTML = M.tiles.map(([ic, n, v, u, c], i) =>
      `<div class="m-tile" style="--c:${c};--i:${i}"><span class="card-label">${ph(ic)}${n}</span><b>${v}<small>${u}</small></b>${spark(i)}</div>`).join('');
  }
  renderMode('std');
  let switching = false;
  function setMode(next) {
    if (switching || stage.dataset.mode === next) return;
    if (reduced) { renderMode(next); return; }
    switching = true;
    const lin = { easing: 'linear', fill: 'both' };
    layer.className = `mt-layer ${next}`;
    let T, R0;
    if (next === 'perf') {
      T = 1150; R0 = .56;
      const ease = 'cubic-bezier(.62,0,.18,1)';
      layer.innerHTML = `<div class="h t"><i class="e"></i></div><div class="h b"><i class="e"></i></div>
        <svg viewBox="0 0 400 120" preserveAspectRatio="none"><path class="glow" d="${ECG}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><path class="core" d="${ECG}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>`;
      $$('.h', layer).forEach((h, i) => h.animate([
        { opacity: 0, transform: 'translateY(0)', easing: 'ease-out' }, { opacity: 1, transform: 'translateY(0)', offset: .1 },
        { opacity: 1, transform: 'translateY(0)', offset: R0, easing: ease }, { opacity: 1, transform: `translateY(${i ? '' : '-'}101%)` }], { duration: T, ...lin }));
      $$('.e', layer).forEach(e => e.animate([{ opacity: 0 }, { opacity: 0, offset: R0 - .02 }, { opacity: 1, offset: R0 + .02 }, { opacity: 1, offset: .9 }, { opacity: 0 }], { duration: T, ...lin }));
      $$('svg path', layer).forEach(p => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: T * .46, delay: T * .05, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'both' }));
      $('svg', layer).animate([{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: R0 }, { opacity: 0, offset: R0 + .1 }, { opacity: 0 }], { duration: T, ...lin });
    } else {
      T = 1350; R0 = .58;
      layer.innerHTML = '<div class="mt-light"></div><div class="mt-orb"></div>';
      layer.animate([{ opacity: 0, easing: 'ease-out' }, { opacity: 1, offset: .12 }, { opacity: 1, offset: R0, easing: 'cubic-bezier(.4,0,.2,1)' }, { opacity: 0 }], { duration: T, ...lin });
      $('.mt-light', layer).animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(.6)', opacity: .7, offset: .3 }, { transform: 'scale(2.1)', opacity: 1, offset: .9 }, { transform: 'scale(2.8)', opacity: 0 }], { duration: T * .92, delay: T * .08, ...lin });
      $('.mt-orb', layer).animate([{ transform: 'scale(.55)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .12, easing: 'ease-in-out' },
        { transform: 'scale(.86)', opacity: .85, offset: .22, easing: 'ease-in-out' }, { transform: 'scale(1.02)', opacity: 1, offset: .32, easing: 'ease-in-out' },
        { transform: 'scale(.92)', opacity: .95, offset: R0 }, { transform: 'scale(2.8)', opacity: 0, offset: .82 }, { transform: 'scale(2.8)', opacity: 0 }], { duration: T, ...lin });
    }
    $$('[data-mode-btn]', stage).forEach(b => b.setAttribute('aria-pressed', b.dataset.modeBtn === next));
    stage.dataset.mode = next;
    setTimeout(() => {
      renderMode(next);
      $('.mode-body', stage).animate(next === 'perf'
        ? [{ transform: 'scaleY(.9) scaleX(.97)' }, { transform: 'none' }]
        : [{ transform: 'scale(.86)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: T * (1 - R0), easing: 'cubic-bezier(.3,0,.2,1)' });
    }, T * R0 - 20);
    setTimeout(() => { layer.innerHTML = ''; layer.className = 'mt-layer'; layer.getAnimations().forEach(a => a.cancel()); switching = false; }, T + 30);
  }
  $$('[data-mode-btn]', stage).forEach(b => b.addEventListener('click', () => setMode(b.dataset.modeBtn)));

  // ---------- setup.py, typed line by line (its real output) ----------
  const SETUP = [
    '<span class="c-dim">$</span> python3 setup.py', '',
    '<span class="c-b">[1/6]</span> Preparing a private Python environment',
    '<span class="c-b">[2/6]</span> Connecting to Google Health', '  Connected.',
    '<span class="c-b">[3/6]</span> Downloading the last 90 days (a few minutes the first time)',
    '<span class="c-b">[4/6]</span> Building your dashboard',
    '<span class="c-b">[5/6]</span> Scheduling a daily update at 10:00',
    '<span class="c-b">[6/6]</span> Opening your dashboard', '',
    '<span class="c-g">All set.</span> Open the dashboard any time with: python3 serve.py',
  ];
  const term = $('#setup-term');
  let typed = false;
  function typeSetup() {
    if (typed) return;
    typed = true;
    if (reduced) { term.innerHTML = SETUP.join('\n'); return; }
    let i = 0;
    const next = () => {
      term.innerHTML = SETUP.slice(0, i + 1).join('\n') + (i < SETUP.length - 1 ? '<span class="caret"></span>' : '');
      if (++i < SETUP.length) setTimeout(next, i === 1 ? 400 : 110 + Math.random() * 200);
    };
    setTimeout(next, 300);
  }

  // ---------- Closing: a bedside monitor, drawn live ----------
  // A sweep draws the trace left to right, erasing a gap just ahead of it,
  // with phosphor fade behind. The heart and the number pulse on every R wave.
  const cv = $('#monitor-trace'), cx = cv.getContext('2d');
  const bpmEl = $('#bpm'), beatEl = $('.beat');
  const g = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
  const wave = p => 0.11 * g(p, 0.12, 0.024) - 0.14 * g(p, 0.215, 0.008) + g(p, 0.24, 0.011) - 0.32 * g(p, 0.266, 0.01) + 0.26 * g(p, 0.46, 0.045);
  let W = 0, H = 0, sx = 0, sy = 0, clock = 0, beatAt = 0, period = 60 / 64, fired = false, running = false, last = 0;
  function sizeMonitor() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sx = 0; sy = H * .62;
  }
  const yAt = p => H * .62 - wave(p) * H * .52;
  function staticTrace() {
    cx.clearRect(0, 0, W, H);
    cx.beginPath();
    for (let x = 0; x <= W; x++) { const p = (x / (W / 3.4)) % 1; x ? cx.lineTo(x, yAt(p)) : cx.moveTo(x, yAt(p)); }
    cx.strokeStyle = '#30E5A0'; cx.lineWidth = 2.2; cx.shadowColor = '#30E5A0'; cx.shadowBlur = 10; cx.stroke();
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const speed = W / 3.6;                                  // one sweep ≈ 3.6 s
    // Phosphor: everything already drawn fades a little each frame.
    cx.globalCompositeOperation = 'destination-out';
    cx.fillStyle = 'rgba(0,0,0,0.018)';
    cx.fillRect(0, 0, W, H);
    cx.globalCompositeOperation = 'source-over';
    cx.lineWidth = 2.4; cx.lineJoin = 'round'; cx.lineCap = 'round';
    cx.strokeStyle = '#30E5A0'; cx.shadowColor = 'rgba(48,229,160,.9)'; cx.shadowBlur = 12;
    cx.beginPath(); cx.moveTo(sx, sy);
    let px = dt * speed;
    while (px > 0) {
      const step = Math.min(1, px); px -= step;
      sx += step; clock += step / speed;
      let p = (clock - beatAt) / period;
      if (p >= 1) { beatAt += period; period = 60 / (61 + Math.random() * 6); fired = false; p = (clock - beatAt) / period; }
      if (!fired && p >= 0.24) {
        fired = true;
        bpmEl.textContent = Math.round(60 / period);
        beatEl.classList.remove('on'); void beatEl.offsetWidth; beatEl.classList.add('on');
      }
      sy = yAt(p);
      if (sx > W) { cx.stroke(); sx = 0; cx.beginPath(); cx.moveTo(sx, sy); continue; }
      cx.lineTo(sx, sy);
    }
    cx.stroke();
    cx.shadowBlur = 0;
    cx.clearRect(sx + 3, 0, 26, H);                         // the gap ahead of the sweep
    cx.fillStyle = '#d9fff0'; cx.shadowColor = '#30E5A0'; cx.shadowBlur = 16;
    cx.beginPath(); cx.arc(sx, sy, 2.6, 0, Math.PI * 2); cx.fill();
    cx.shadowBlur = 0;
    requestAnimationFrame(frame);
  }
  sizeMonitor();
  if (reduced) staticTrace();
  new IntersectionObserver(([e]) => {
    const on = e.isIntersecting && !reduced;
    if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    if (!on) running = false;
  }).observe(cv);

  // ---------- Scroll: nav, progress, active link, parallax, phone tilt, rings ----------
  const nav = $('#nav'), bar = $('.progress'), phone = $('#phone'), phoneSec = $('#iphone'), portrait = $('.portrait'), ind = $('.nav-ind');
  const links = $$('.nav-links a').map(a => [a, $(a.getAttribute('href'))]);
  let lastY = scrollY, ticking = false, curLink = null;
  // Section positions are measured once (and again whenever the layout
  // changes), so scrolling does arithmetic instead of reading layout.
  const geo = { links: [], rTop: 0, rH: 0, pTop: 0, pH: 0, max: 1 };
  function measure() {
    const y = scrollY;
    geo.links = links.map(([a, sec]) => [a, sec ? sec.getBoundingClientRect().top + y : Infinity]);
    const r = ringsSec.getBoundingClientRect(); geo.rTop = r.top + y; geo.rH = r.height;
    const p = phoneSec.getBoundingClientRect(); geo.pTop = p.top + y; geo.pH = p.height;
    geo.max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  }
  let mRaf = 0;
  new ResizeObserver(() => { cancelAnimationFrame(mRaf); mRaf = requestAnimationFrame(() => { measure(); onScroll(); }); }).observe(document.body);
  function onScroll() {
    ticking = false;
    const y = scrollY;
    bar.style.setProperty('--p', (y / geo.max).toFixed(4));
    const hide = y > lastY && y > 400;
    if (hide !== nav.classList.contains('hide')) nav.classList.toggle('hide', hide);
    lastY = y;
    let cur = null;
    for (const [a, top] of geo.links) if (top - y < innerHeight * .4) cur = a;
    if (cur !== curLink) {
      curLink = cur;
      links.forEach(([a]) => a.classList.toggle('on', a === cur));
      if (cur) { ind.style.transform = `translateX(${cur.offsetLeft}px)`; ind.style.width = cur.offsetWidth + 'px'; ind.style.opacity = 1; }
      else ind.style.opacity = 0;
    }
    // Only do the rings' work while the rings section is on screen.
    if (y > geo.rTop - innerHeight && y < geo.rTop + geo.rH) ringsFrame();
    if (!reduced) {
      if (y < innerHeight * 1.2) portrait.style.setProperty('--py', `${(y * 0.14).toFixed(1)}px`);
      const top = geo.pTop - y;
      phoneScrollP = clamp(1 - (top + geo.pH / 2) / (innerHeight + geo.pH / 2), 0, 1);
    }
  }
  let phoneScrollP = 0;
  measure();
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  let rT;
  addEventListener('resize', () => { onScroll(); clearTimeout(rT); rT = setTimeout(() => { sizeMonitor(); if (reduced) staticTrace(); curLink = undefined; onScroll(); }, 150); });
  onScroll();

  // ---------- Pointer: portrait tilt, and a light along card edges ----------
  if (!reduced && finePointer) {
    addEventListener('pointermove', e => {
      const r = portrait.getBoundingClientRect();
      if (r.bottom > 0) {
        const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth, dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
        portrait.style.setProperty('--ry', `${(dx * 8).toFixed(2)}deg`);
        portrait.style.setProperty('--rx', `${(-dy * 6).toFixed(2)}deg`);
      }
      const card = e.target.closest && e.target.closest('.card, .term');
      if (card) {
        const c = card.getBoundingClientRect();
        card.style.setProperty('--x', `${e.clientX - c.left}px`);
        card.style.setProperty('--y', `${e.clientY - c.top}px`);
      }
    }, { passive: true });
  }

  // Shared pointer state for the phone and the ASCII field (touch counts too).
  const ptr = { x: -1, y: -1, at: -1e9, moved: false };
  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = performance.now(); ptr.moved = true; }, { passive: true });
  addEventListener('pointerdown', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = performance.now(); ptr.moved = true; }, { passive: true });

  // ---------- The phone: follows the cursor on a spring, floats when idle ----------
  // It leans toward the pointer (up to ~24°), bobs gently, and the gloss and
  // frame highlight slide with the tilt so the light seems fixed in the room.
  const ph3d = $('#phone3d'), shadow = $('.phone-shadow');
  const cur = { rx: 8, ry: -18, fy: 0 }, vel = { rx: 0, ry: 0 };
  let phoneOn = false;
  function phoneFrame(now) {
    if (!phoneOn) return;
    const t = now / 1000;
    const r = ph3d.getBoundingClientRect();
    const recent = now - ptr.at < 2500 && ptr.x >= 0;
    let tx, ty;
    if (recent) {
      const nx = clamp((ptr.x - (r.left + r.width / 2)) / (innerWidth / 2), -1, 1);
      const ny = clamp((ptr.y - (r.top + r.height / 2)) / (innerHeight / 2), -1, 1);
      ty = nx * 24 + Math.sin(t * .7) * 1.5;
      tx = -ny * 16 + Math.cos(t * .6) * 1;
    } else {
      ty = -18 + phoneScrollP * 30 + Math.sin(t * .6) * 5;
      tx = 8 - phoneScrollP * 12 + Math.cos(t * .5) * 3;
    }
    // A soft spring: a little overshoot, then it settles.
    vel.ry = (vel.ry + (ty - cur.ry) * .045) * .82;
    vel.rx = (vel.rx + (tx - cur.rx) * .045) * .82;
    cur.ry += vel.ry; cur.rx += vel.rx;
    cur.fy = Math.sin(t * .9) * 7;
    phone.style.setProperty('--ry', `${cur.ry.toFixed(2)}deg`);
    phone.style.setProperty('--rx', `${cur.rx.toFixed(2)}deg`);
    phone.style.setProperty('--rz', `${(-cur.ry * .05).toFixed(2)}deg`);
    phone.style.setProperty('--fy', `${cur.fy.toFixed(1)}px`);
    phone.style.setProperty('--la', `${(cur.ry * 1.6).toFixed(1)}deg`);
    phone.style.setProperty('--gx', `${(45 - cur.ry * 2.4).toFixed(1)}%`);
    phone.style.setProperty('--gy', `${(25 + cur.rx * 2.6).toFixed(1)}%`);
    shadow.style.setProperty('--sx', `${(-cur.ry * 1.6).toFixed(1)}px`);
    shadow.style.setProperty('--ss', (1 - cur.fy / 70).toFixed(3));
    requestAnimationFrame(phoneFrame);
  }
  if (!reduced) new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !phoneOn) { phoneOn = true; requestAnimationFrame(phoneFrame); }
    if (!e.isIntersecting) phoneOn = false;
  }, { rootMargin: '100px' }).observe(ph3d);

  // ---------- ASCII field: across the page, only in empty space ----------
  // A fixed canvas behind everything. Characters appear in a small, quiet
  // trail around the cursor and run behind the whole page: cards and the
  // portrait simply cover it. Behind bare text it fades smoothly to a third
  // (over ~40px, no hard edge), so the words always sit clearly on top.
  const field = $('#ascii-field'), fx = field.getContext('2d');
  const RAMP = ' .·:-=+*#';
  const CELL = 16, R = 150;
  const trail = [];
  const TEXT = $$('h1, h2, h3, p, dl, .cta-row, .ring-steps, .platforms, .zone-legend, .vital, .idx, .dial-center, .hr-axis');
  const FADE = 40, UNDER_TEXT = .3;
  let FW = 0, FH = 0, fieldRunning = false, prevBox = null, lastTrail = { x: -1e4, y: -1e4 }, lastScroll = scrollY;
  function sizeField() {
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    FW = innerWidth; FH = innerHeight;
    field.width = FW * dpr; field.height = FH * dpr;
    fx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fx.font = `500 12px ${getComputedStyle(document.body).getPropertyValue('--mono') || 'monospace'}`;
    fx.textAlign = 'center'; fx.textBaseline = 'middle';
    prevBox = null;
  }
  // Text boxes near the trail (grown by the fade distance).
  function textNear(x0, y0, x1, y1) {
    const out = [];
    for (const el of TEXT) {
      const r = el.getBoundingClientRect();
      if (!r.width || r.right < x0 - FADE || r.left > x1 + FADE || r.bottom < y0 - FADE || r.top > y1 + FADE) continue;
      out.push([r.left, r.top, r.right, r.bottom]);
    }
    return out;
  }
  // 1 far from text, easing down to UNDER_TEXT inside it (smoothstep, no edge).
  function textDim(cx, cy, boxes) {
    let d = Infinity;
    for (const b of boxes) {
      const dx = Math.max(b[0] - cx, 0, cx - b[2]), dy = Math.max(b[1] - cy, 0, cy - b[3]);
      d = Math.min(d, Math.hypot(dx, dy));
      if (!d) break;
    }
    if (d >= FADE) return 1;
    const k = d / FADE, s = k * k * (3 - 2 * k);
    return UNDER_TEXT + (1 - UNDER_TEXT) * s;
  }
  function fieldFrame(now) {
    const t = now / 1000;
    const dy = scrollY - lastScroll; lastScroll = scrollY;
    // The last trail point rides with the page, so scrolling under a still
    // cursor moves the page past it and keeps laying down new points.
    lastTrail.y -= dy;
    if (ptr.x >= 0 && (ptr.moved || dy !== 0) && Math.hypot(ptr.x - lastTrail.x, ptr.y - lastTrail.y) > 10) {
      trail.push({ x: ptr.x, y: ptr.y, life: 1 });
      lastTrail = { x: ptr.x, y: ptr.y };
    }
    ptr.moved = false;
    for (const p of trail) { p.life -= .022; p.y -= dy; }        // the trail stays attached to the page
    while (trail.length && trail[0].life <= 0) trail.shift();
    if (trail.length > 36) trail.splice(0, trail.length - 36);

    if (prevBox) fx.clearRect(prevBox[0], prevBox[1], prevBox[2] - prevBox[0], prevBox[3] - prevBox[1]);
    prevBox = null;
    if (!trail.length) { fieldRunning = false; return; }            // sleeps until the pointer moves again
    let x0 = FW, y0 = FH, x1 = 0, y1 = 0;
    for (const p of trail) { x0 = Math.min(x0, p.x - R); y0 = Math.min(y0, p.y - R); x1 = Math.max(x1, p.x + R); y1 = Math.max(y1, p.y + R); }
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(FW, x1); y1 = Math.min(FH, y1);
    prevBox = [x0 - CELL, y0 - CELL, x1 + CELL, y1 + CELL];
    const boxes = textNear(x0, y0, x1, y1);
    const yOff = ((scrollY % CELL) + CELL) % CELL, worldRow = Math.floor(scrollY / CELL);  // grid scrolls with the page
    for (let r = Math.floor((y0 + yOff) / CELL); r <= Math.ceil((y1 + yOff) / CELL); r++) {
      const cy = r * CELL - yOff + CELL / 2;
      for (let c = Math.floor(x0 / CELL); c <= Math.ceil(x1 / CELL); c++) {
        const cx = c * CELL + CELL / 2;
        let I = 0;
        for (const p of trail) {
          const d2 = (cx - p.x) ** 2 + (cy - p.y) ** 2;
          if (d2 < R * R) I += p.life * (1 - Math.sqrt(d2) / R) ** 1.7 * .55;
        }
        if (I < .06) continue;
        I = Math.min(1, I) * textDim(cx, cy, boxes);
        if (I < .03) continue;
        const wr = r + worldRow;
        const n = .5 + .5 * Math.sin(c * .5 + t * 1.2 + Math.cos(wr * .4 - t * .8) * 1.5);
        const v = I * (.6 + .4 * n);
        const ch = RAMP[Math.min(RAMP.length - 1, 1 + Math.floor(v * (RAMP.length - 1)))];
        fx.fillStyle = v > .55 ? `rgba(48,229,160,${Math.min(.85, v * .9).toFixed(3)})` : `rgba(175,175,182,${(.08 + v * .6).toFixed(3)})`;
        fx.fillText(ch, cx, cy);
      }
    }
    requestAnimationFrame(fieldFrame);
  }
  function wake() { if (!fieldRunning && !reduced && !document.hidden) { fieldRunning = true; requestAnimationFrame(fieldFrame); } }
  sizeField();
  addEventListener('resize', sizeField);
  addEventListener('pointermove', wake, { passive: true });
  addEventListener('pointerdown', wake, { passive: true });
  addEventListener('scroll', () => { if (ptr.x >= 0) wake(); }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { ptr.x = -1; });
})();
