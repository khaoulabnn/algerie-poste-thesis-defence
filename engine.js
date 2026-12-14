/* Presentation engine: scaling, navigation, build steps, transitions, chrome, presenter controls */
(function () {
  const $ = s => document.querySelector(s);
  const vp = $('#vp'), stage = $('#stage'), canvas = $('#gl'), chrome = $('#chrome'), chap = $('#chap'), pg = $('#pg'), intro = $('#intro');
  const slides = [...document.querySelectorAll('.slide')];
  const N = slides.length;
  const CHN = ['', 'Chapter 1 · Introduction', 'Chapter 2 · Literature review', 'Chapter 3 · Methodology', 'Chapter 4 · Data analysis', 'Chapter 5 · Findings, conclusion and recommendations', 'References'];
  const CHS = ['Cover', 'Introduction', 'Literature review', 'Methodology', 'Data analysis', 'Findings', 'References'];
  let S = 1, cur = 0, visit = null, master = null, introOn = false, introTl = null, FF = false, lite = false, glOk = false, curCh = -1, toastShown = false;

  /* sounds never fire while an animation is being skipped to its end */
  const rawPlay = SFX.play;
  SFX.play = (n, o) => { if (!FF) rawPlay(n, o); };
  function ff(t) { if (!t) return; FF = true; try { t.progress(1); } finally { FF = false; } }

  function glShow(on, fade) {
    if (!glOk) return;
    gsap.killTweensOf(canvas);
    canvas.style.transform = '';
    canvas.style.transition = fade ? 'opacity .8s ease' : 'none';
    canvas.style.opacity = on ? 1 : 0;
  }
  window.DECK = {
    rect(el) {
      const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
      return { x: (r.left - s.left) / S, y: (r.top - s.top) / S, w: r.width / S, h: r.height / S };
    },
    glShow,
    lowPower() { return lite || (navigator.hardwareConcurrency || 8) <= 4; }
  };

  /* ---------- scaling ---------- */
  function resize() {
    const W = window.innerWidth, H = window.innerHeight;
    S = Math.min(W / 1920, H / 1080);
    const ox = (W - 1920 * S) / 2, oy = (H - 1080 * S) / 2;
    stage.style.transform = `translate(${ox}px,${oy}px) scale(${S})`;
    const tL = document.getElementById('top'); if (tL) tL.style.transform = stage.style.transform;
    canvas.style.left = ox + 'px'; canvas.style.top = oy + 'px';
    if (glOk) GL.resize(Math.round(1920 * S), Math.round(1080 * S), window.devicePixelRatio || 1);
  }

  /* ---------- set-up ---------- */
  FX.buildRoseSymbol();
  try { BG.init(); } catch (e) { console.error('bg', e); }
  slides.forEach(sl => { const f = SLIDES.init[sl.id]; if (f) { try { f(sl); } catch (e) { console.error(sl.id, e); } } });
  document.querySelectorAll('.refs a').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
  try { glOk = !!GL.init(canvas); } catch (e) { glOk = false; }
  if (!glOk) vp.classList.add('nogl');
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { lite = true; vp.classList.add('lite'); }
  const black = document.createElement('div'); black.id = 'black'; vp.appendChild(black);
  /* chapter cards live in a layer above the WebGL canvas, scaled like the stage */
  const topL = document.createElement('div'); topL.id = 'top'; vp.insertBefore(topL, black);
  topL.appendChild(document.getElementById('chapcard'));
  resize();
  window.addEventListener('resize', resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { try { GL.refreshTextures(); } catch (e) { /* */ } });

  /* ---------- progress rail ---------- */
  const railSvg = $('#rail svg');
  const RX = i => Math.max(0, (i - 1)) / (N - 2) * 1560;
  let railFill, railEnv;
  (function buildRail() {
    FX.el('line', { x1: 0, y1: 12, x2: 1560, y2: 12, stroke: 'currentColor', 'stroke-width': 1, opacity: .3 }, railSvg);
    const starts = [];
    slides.forEach((sl, i) => { if (i && sl.dataset.ch !== slides[i - 1].dataset.ch) starts.push(i); });
    for (let i = 1; i < N; i++) {
      const big = starts.includes(i);
      FX.el('line', { x1: RX(i), x2: RX(i), y1: big ? 4 : 9, y2: big ? 20 : 15, stroke: 'currentColor', 'stroke-width': big ? 1.6 : 1, opacity: big ? .75 : .38 }, railSvg);
    }
    railFill = FX.el('line', { x1: 0, y1: 12, x2: 0, y2: 12, stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, railSvg);
    railEnv = FX.el('g', { class: 'rail-env' }, railSvg);
    FX.el('circle', { r: 11, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2, opacity: .45 }, railEnv);
    FX.el('circle', { r: 5.5, fill: 'currentColor' }, railEnv);
    railEnv.setAttribute('transform', 'translate(0 12)');
  })();
  const railState = { x: 0 };
  function railTo(i, instant) {
    const x = RX(Math.max(1, i));
    const upd = () => { railFill.setAttribute('x2', railState.x.toFixed(1)); railEnv.setAttribute('transform', `translate(${railState.x.toFixed(1)} 12)`); };
    gsap.killTweensOf(railState);
    if (instant) { railState.x = x; upd(); return; }
    gsap.to(railState, { x, duration: 1.1, ease: 'expo.inOut', onUpdate: upd });
  }

  /* ---------- chrome (chapter label, page number) ---------- */
  function chromeTo(i, instant) {
    const sl = slides[i], ch = +sl.dataset.ch;
    chrome.classList.toggle('hide', i === 0);
    chrome.classList.toggle('dk', sl.classList.contains('dark'));
    chrome.classList.toggle('split', sl.dataset.chrome === 'split');
    pg.innerHTML = `${i + 1}<small>/ ${N}</small>`;
    railTo(i, instant);
    if (ch > 0 && ch !== curCh) {
      const tx = chap.querySelector('.tx'), olds = [...tx.querySelectorAll('span')];
      const ns = document.createElement('span'); ns.textContent = CHN[ch]; tx.appendChild(ns);
      const num = chap.querySelector('.pm span');
      if (instant || curCh <= 0) { olds.forEach(o => o.remove()); num.textContent = ch === 6 ? 'R' : ch; }
      else {
        gsap.fromTo(ns, { yPercent: 105 }, { yPercent: 0, duration: .8, ease: 'expo.out', delay: .15 });
        olds.forEach(o => gsap.to(o, { yPercent: -105, duration: .45, ease: 'power3.in', onComplete: () => o.remove() }));
        gsap.fromTo(chap.querySelector('.pm svg'), { rotation: -120, transformOrigin: '50% 50%' }, { rotation: 0, duration: 1.2, ease: 'expo.out' });
        gsap.to(num, { opacity: 0, duration: .2, onComplete: () => { num.textContent = ch === 6 ? 'R' : ch; gsap.to(num, { opacity: 1, duration: .4 }); } });
      }
    }
    if (ch > 0) curCh = ch;
  }

  /* ---------- visits: one gsap context per time a slide is shown ---------- */
  function newVisit(i, arrived) {
    const sl = slides[i];
    const v = { i, ctx: gsap.context(() => { }), steps: [], stepI: 0, stepTl: null, tl: null };
    v.ctx.add(() => {
      let b = null;
      try { const f = SLIDES.build[sl.id]; b = f ? f(sl, { arrived }) : null; } catch (e) { console.error(sl.id, e); }
      v.tl = (b && b.tl) || gsap.timeline();
      v.steps = (b && b.steps) || [];
      v.amb = (b && b.amb) || null; v.ambAt = (b && b.ambAt) || 0;
    });
    return v;
  }
  function endVisit(v) {
    if (!v) return;
    try { v.ctx.revert(); } catch (e) { console.error(e); }
    FX.restoreCounts(slides[v.i]);
  }
  function runAllSteps(v) {
    FF = true;
    try {
      while (v.stepI < v.steps.length) {
        const k = v.stepI;
        v.ctx.add(() => { const t = v.steps[k](); if (t) t.progress(1); });
        v.stepI++;
      }
    } finally { FF = false; }
  }
  function finishRunning() {
    if (master && master.progress() < 1) ff(master);
    if (visit && visit.stepTl && visit.stepTl.progress() < 1) ff(visit.stepTl);
  }

  function coverGL(on, fade) {
    if (!glOk) return;
    if (on && !lite) { GL.coverIdle(true); glShow(true, fade); }
    else { GL.coverIdle(false); glShow(false, fade); }
  }

  /* ---------- navigation ---------- */
  function show(i, how) {
    if (i < 0 || i >= N || i === cur) return;
    if (introOn) endIntro(true);
    finishRunning();
    const from = slides[cur], to = slides[i], fi = cur;
    const name = how === 'next' ? (from.dataset.t || 'depth') : how === 'prev' ? 'back' : 'jump';
    const T = TRANS[name] || TRANS.depth;
    const gl = glOk && !lite;
    const arrived = (how === 'next' && T.arrives && (!lite || T.liteOK !== false) && (!T.gl || gl)) ? T.arrives : null;
    to.classList.add('on');
    const old = visit;
    const v = newVisit(i, arrived);
    if (how === 'prev') { ff(v.tl); runAllSteps(v); if (v.amb) v.amb.play(0); }
    visit = v; cur = i;
    const tl = gsap.timeline({ paused: true });
    const c = { tl, from, to, fi, ti: i, lite, gl, junk: [] };
    const tctx = gsap.context(() => { });
    let r = null;
    tctx.add(() => { try { r = T.run(c); } catch (e) { console.error(name, e); r = null; } });
    if (!r) r = { intro: 0, done: .01, swap: 0 };
    if (how !== 'prev') { tl.add(v.tl, r.intro); if (v.amb) tl.add(() => v.amb.play(0), r.intro + v.ambAt); }
    tl.add(() => onSwap(i, T), r.swap);
    tl.add(() => endTransition(from, to, old, tctx, c), r.done);
    master = tl;
    tl.play();
    updateUI();
    setHash(i);
  }
  function onSwap(i, T) {
    chromeTo(i);
    if (i === 0) coverGL(true, true);
    else if (!T.gl) glShow(false, true);
    if ($('#notes').classList.contains('on')) renderNotes();
  }
  function endTransition(from, to, old, tctx, c) {
    try { tctx.revert(); } catch (e) { console.error(e); }
    c.junk.forEach(n => n.remove());
    $('#fx').innerHTML = '';
    const cc = $('#chapcard'); cc.className = ''; cc.querySelector('.bgc').style.background = '';
    [from, to].forEach(s => { s.style.zIndex = ''; s.style.clipPath = ''; });
    if (from !== to) from.classList.remove('on');
    if (old && old !== visit) endVisit(old);
    $('#bd').classList.remove('on');
    if (cur !== 0) { if (glOk) GL.coverIdle(false); }
  }

  function next() {
    if (introOn) { endIntro(); return; }
    if (master && master.progress() < 1) {
      const rem = master.duration() - master.time();
      ff(master);
      if (rem > 1.5) return;
    }
    const v = visit;
    if (!v) return;
    if (v.stepTl && v.stepTl.progress() < 1) ff(v.stepTl);
    if (v.stepI < v.steps.length) {
      const k = v.stepI;
      v.ctx.add(() => { v.stepTl = v.steps[k](); });
      v.stepI++;
      updateUI();
      return;
    }
    if (cur < N - 1) show(cur + 1, 'next');
  }
  function prev() {
    if (introOn) return;
    if (cur > 0) show(cur - 1, 'prev');
    else finishRunning();
  }
  function home() { if (cur === 0) replayIntro(); else show(0, 'jump'); }

  /* arrive directly (first load with a slide address) */
  function goDirect(i) {
    cur = i;
    slides.forEach((s, k) => s.classList.toggle('on', k === i));
    visit = newVisit(i, null);
    master = gsap.timeline(); master.add(visit.tl, .15);
    if (visit.amb) { const am = visit.amb; master.add(() => am.play(0), .15 + visit.ambAt); }
    chromeTo(i, true);
    if (i === 0) coverGL(true, true);
    updateUI();
    hintOnce();
  }

  /* ---------- the identity reveal before the cover ---------- */
  const IL = { lock: intro.querySelector('.lock'), ar: intro.querySelector('.ar'), fr: intro.querySelector('.fr'), ln: intro.querySelector('.ln2'), hint: intro.querySelector('.hint'), beam: intro.querySelector('.beam'), logo: intro.querySelector('#apLogo') };
  function playIntro() {
    introOn = true;
    intro.classList.add('on');
    chrome.classList.add('hide');
    if (introTl) introTl.kill();
    gsap.set([intro, IL.lock, IL.hint], { clearProps: 'opacity,transform,filter' });
    const hasLogo = IL.logo && IL.logo.getAttribute('src');
    if (hasLogo) IL.logo.style.display = 'block';
    const t = introTl = gsap.timeline();
    t.fromTo(IL.beam, { x: 0 }, { x: 2800, duration: 3, ease: 'power2.inOut' }, .15);
    if (hasLogo) t.fromTo(IL.logo, { opacity: 0, scale: .9, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.6, ease: 'expo.out' }, .2);
    t.fromTo(IL.ar, { opacity: 0, y: 28, filter: 'blur(14px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.7, ease: 'expo.out' }, .35);
    t.fromTo(IL.ar.querySelector('.shine'), { backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0', duration: 2.6, ease: 'power2.inOut' }, .8);
    t.fromTo(IL.fr, { opacity: 0, y: 20, letterSpacing: '.24em' }, { opacity: 1, y: 0, letterSpacing: '.02em', duration: 1.9, ease: 'expo.out' }, .75);
    t.fromTo(IL.fr.querySelector('.shine'), { backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0', duration: 2.6, ease: 'power2.inOut' }, 1.1);
    t.fromTo(IL.ln, { scaleX: 0 }, { scaleX: 1, duration: 1.5, ease: 'expo.inOut' }, 1.1);
    t.fromTo(IL.hint, { opacity: 0 }, { opacity: 1, duration: .8 }, 3.2);
    t.to(IL.hint, { opacity: 0, duration: 1.2 }, 9.5);
  }
  function endIntro(instant) {
    if (!introOn) return;
    introOn = false;
    if (introTl) introTl.kill();
    if (instant) { intro.classList.remove('on'); return; }
    const t = gsap.timeline({ onComplete: () => { intro.classList.remove('on'); gsap.set([intro, IL.lock], { clearProps: 'opacity,transform,filter' }); } });
    t.to(IL.hint, { opacity: 0, duration: .3 }, 0);
    t.to(IL.lock, { scale: .92, opacity: 0, filter: 'blur(8px)', duration: .9, ease: 'power2.in' }, 0);
    t.to(intro, { opacity: 0, duration: 1, ease: 'power2.inOut' }, .55);
    t.add(() => SFX.play('shimmer', { gain: .02, len: 2.2 }), 0);
    startCover(.55);
  }
  function replayIntro() {
    finishRunning();
    playIntro();
  }
  function startCover(delay) {
    finishRunning();
    if (visit) { endVisit(visit); }
    slides.forEach((s, k) => s.classList.toggle('on', k === 0));
    cur = 0;
    visit = newVisit(0, null);
    master = gsap.timeline({ delay: delay || 0 });
    master.add(visit.tl, 0);
    if (visit.amb) { const am = visit.amb; master.add(() => am.play(0), visit.ambAt); }
    chromeTo(0, true);
    if (glOk && !lite) {
      GL.coverIdle(true);
      canvas.style.transition = 'none';
      gsap.fromTo(canvas, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 2, ease: 'expo.out', delay: (delay || 0) + .35, onComplete: () => { canvas.style.transform = ''; } });
    }
    updateUI();
    setHash(0);
    hintOnce(2.6);
  }

  /* ---------- presenter UI ---------- */
  const bCnt = $('#bCnt'), bSteps = $('#bSteps'), bSnd = $('#bSnd'), sndTag = $('#snd-tag'), toastEl = $('#toast');
  function updateUI() {
    bCnt.textContent = `${cur + 1} / ${N}`;
    const v = visit, n = v ? v.steps.length : 0;
    bSteps.innerHTML = '';
    for (let k = 0; k < n; k++) { const d = document.createElement('i'); if (k < v.stepI) d.className = 'd'; bSteps.appendChild(d); }
    bSteps.title = n ? `${v.stepI} of ${n} build steps shown` : '';
    document.querySelectorAll('#ovg button').forEach((b, k) => b.classList.toggle('cur', k === cur));
  }
  function setHash(i) { try { history.replaceState(null, '', '#slide-' + (i + 1)); } catch (e) { /* */ } }
  let toastT;
  function toast(msg, ms) {
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), ms || 2600);
  }
  function hintOnce(delay) {
    if (toastShown) return; toastShown = true;
    setTimeout(() => toast('→ next  ·  ← back  ·  M sound  ·  N notes  ·  ? all shortcuts', 5200), (delay || 1) * 1000);
  }
  let tagT;
  function toggleSound() {
    const on = SFX.toggle();
    if (on === false && !SFX.on) { toast('Sound is off'); }
    bSnd.setAttribute('aria-pressed', String(SFX.on));
    bSnd.querySelector('.w1').style.display = bSnd.querySelector('.w2').style.display = SFX.on ? '' : 'none';
    bSnd.querySelector('.x').style.display = SFX.on ? 'none' : '';
    sndTag.textContent = SFX.on ? 'Sound on' : 'Sound off';
    sndTag.classList.add('on'); clearTimeout(tagT); tagT = setTimeout(() => sndTag.classList.remove('on'), 1700);
  }
  function toggleLite(force) {
    lite = force != null ? !!force : !lite;
    vp.classList.toggle('lite', lite);
    $('#bLite').setAttribute('aria-pressed', String(lite));
    if (cur === 0 && !introOn) coverGL(!lite, true);
    toast(lite ? 'Lite motion: lighter transitions for a slow computer or call' : 'Full motion');
  }
  function toggleFs() {
    const d = document;
    if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    const el = d.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    const no = () => toast('Full screen is not available here. Use your browser’s full-screen mode instead.', 3600);
    if (!f) { no(); return; }
    try { const p = f.call(el); if (p && p.catch) p.catch(no); } catch (e) { no(); }
  }
  function renderNotes() {
    const box = $('#notes'); box.innerHTML = '';
    const h = document.createElement('h4'); h.textContent = `Speaker notes · slide ${cur + 1} of ${N}`; box.appendChild(h);
    const t = document.createElement('p'); t.className = 'nt'; t.textContent = slides[cur].dataset.name; box.appendChild(t);
    ((window.NOTES && window.NOTES[cur]) || []).forEach(s => { const p = document.createElement('p'); p.textContent = s; box.appendChild(p); });
  }
  const panels = { notes: $('#notes'), help: $('#help'), ov: $('#ov') };
  const pbtn = { notes: $('#bNotes'), ov: $('#bOv'), help: $('#bHelp') };
  function togglePanel(k, force) {
    const p = panels[k], on = force != null ? force : !p.classList.contains('on');
    if (on && k !== 'notes') Object.keys(panels).forEach(o => { if (o !== k && o !== 'notes') panels[o].classList.remove('on'); });
    p.classList.toggle('on', on);
    if (pbtn[k]) pbtn[k].setAttribute('aria-pressed', String(on));
    if (on && k === 'notes') renderNotes();
    if (on && k === 'ov') { const b = $('#ovg').children[cur]; if (b) b.focus(); }
  }
  function closePanels() { Object.keys(panels).forEach(k => togglePanel(k, false)); }
  (function buildOverview() {
    const g = $('#ovg');
    slides.forEach((sl, i) => {
      const b = document.createElement('button');
      const sm = document.createElement('small'); sm.textContent = `${i + 1} · ${CHS[+sl.dataset.ch]}`;
      const sp = document.createElement('span'); sp.textContent = sl.dataset.name;
      b.appendChild(sm); b.appendChild(sp);
      b.addEventListener('click', e => { e.stopPropagation(); togglePanel('ov', false); if (i !== cur) show(i, 'jump'); });
      g.appendChild(b);
    });
  })();

  /* controls */
  const on = (id, fn) => $(id).addEventListener('click', e => { e.stopPropagation(); fn(); e.currentTarget.blur(); });
  on('#bPrev', prev); on('#bNext', next); on('#bSnd', toggleSound); on('#bNotes', () => togglePanel('notes'));
  on('#bOv', () => togglePanel('ov')); on('#bLite', () => toggleLite()); on('#bFs', toggleFs); on('#bHelp', () => togglePanel('help'));

  let digits = '', digitT;
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (black.classList.contains('on')) { black.classList.remove('on'); e.preventDefault(); return; }
    if (/^[0-9]$/.test(k)) {
      digits = (digits + k).slice(-2); clearTimeout(digitT);
      digitT = setTimeout(() => { digits = ''; }, 2000);
      toast(`Go to slide ${digits}: press Enter`, 2000); e.preventDefault(); return;
    }
    switch (k) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Spacebar': next(); break;
      case 'Enter':
        if (e.target && e.target.closest && e.target.closest('#ovg')) return;
        if (digits) { const n = +digits; digits = ''; clearTimeout(digitT); toastEl.classList.remove('on'); if (n >= 1 && n <= N) { if (introOn) endIntro(true); if (n - 1 === cur) break; show(n - 1, 'jump'); } }
        else next();
        break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace': prev(); break;
      case 'Home': home(); break;
      case 'End': if (introOn) endIntro(true); show(N - 1, 'jump'); break;
      case 'm': case 'M': toggleSound(); break;
      case 'n': case 'N': togglePanel('notes'); break;
      case 'g': case 'G': togglePanel('ov'); break;
      case 'l': case 'L': toggleLite(); break;
      case 'f': case 'F': toggleFs(); break;
      case 'b': case 'B': case '.': black.classList.add('on'); break;
      case 'Escape': closePanels(); break;
      case '?': case '/': togglePanel('help'); break;
      default: return;
    }
    e.preventDefault();
  });
  vp.addEventListener('click', e => {
    if (e.target.closest('#ctl, .panel, a, button')) return;
    if (black.classList.contains('on')) { black.classList.remove('on'); return; }
    next();
  });
  let tx0 = null, ty0 = 0;
  vp.addEventListener('touchstart', e => { const t = e.changedTouches[0]; tx0 = t.clientX; ty0 = t.clientY; }, { passive: true });
  vp.addEventListener('touchend', e => {
    if (tx0 == null) return;
    const t = e.changedTouches[0], dx = t.clientX - tx0, dy = t.clientY - ty0; tx0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { e.preventDefault(); dx < 0 ? next() : prev(); }
  });
  let uiT;
  function ui() { vp.classList.add('ui'); clearTimeout(uiT); uiT = setTimeout(() => vp.classList.remove('ui'), 2600); }
  window.addEventListener('mousemove', ui);

  /* ---------- start ---------- */
  const m = /^#slide-(\d+)$/.exec(location.hash || '');
  if (m) goDirect(Math.min(N, Math.max(1, +m[1])) - 1);
  else playIntro();
  updateUI();
  window.addEventListener('hashchange', () => {
    const h = /^#slide-(\d+)$/.exec(location.hash || '');
    if (!h) return;
    const i = Math.min(N, Math.max(1, +h[1])) - 1;
    if (introOn) { endIntro(true); chrome.classList.remove('hide'); goDirect(i); return; }
    if (i !== cur) show(i, 'jump');
  });

  /* testing helpers: jump to a finished slide, or freeze a transition at a given time */
  window.DECK.dbg = {
    go(i) { if (introOn) { endIntro(true); chrome.classList.remove('hide'); } if (i !== cur) show(i, 'jump'); finishRunning(); if (visit) runAllSteps(visit); updateUI(); return cur; },
    next() { next(); return cur; },
    seek(t) { if (master) { master.pause(); master.time(t); } return master ? master.duration() : 0; },
    play() { if (master) master.play(); },
    dur() { return master ? master.duration() : 0; }
  };
  window.DECK.state = () => ({ cur, introOn, steps: visit ? visit.steps.length : 0, stepI: visit ? visit.stepI : 0, busy: !!(master && master.progress() < 1), lite, glOk, sound: SFX.on });
  window.DECK.next = next; window.DECK.prev = prev; window.DECK.show = (i, how) => show(i, how || 'jump');
})();
