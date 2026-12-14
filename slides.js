/* Per-slide set-up (once) and choreography (each visit). build() returns {tl, steps:[fn -> timeline]} */
window.SLIDES = (function () {
  const E = 'expo.out', P3 = 'power3.out', IO = 'power3.inOut';
  const q = (sl, s) => sl.querySelector(s);
  const qa = (sl, s) => [...sl.querySelectorAll(s)];
  const snd = (n, o) => () => SFX.play(n, o);
  const lite = () => document.getElementById('vp').classList.contains('lite');

  function titleIn(sl, tl, at) {
    const t = q(sl, '.title');
    if (t) tl.from(FX.split(t), { yPercent: 118, duration: 1.05, ease: E, stagger: .035 }, at);
    const s = q(sl, '.sub');
    if (s) tl.from(s, { opacity: 0, y: 16, duration: .9, ease: P3 }, at + .35);
    return tl;
  }
  function orn(sl, tl) {
    qa(sl, '.orn').forEach(o => tl.from(o, { rotation: -18, opacity: 0, transformOrigin: '50% 50%', duration: 2.4, ease: E }, 0));
  }
  function cnt(sl, sel, tl, at, o) { qa(sl, sel).forEach((s, i) => tl.add(FX.count(s, o), at + i * ((o && o.stagger) || 0))); }

  /* golden paths for model diagrams */
  function goldPaths(sl) {
    FX.ensureGlow();
    const svg = q(sl, '.diag .paths');
    const out = {};
    qa(sl, '.diag .paths path[data-h]').forEach(p => {
      const h = p.dataset.h, w = parseFloat(p.dataset.w || 3);
      p.setAttribute('class', 'path-base');
      const g = p.cloneNode(); g.setAttribute('class', 'path-gold'); g.style.strokeWidth = w; g.removeAttribute('data-h');
      svg.appendChild(g);
      const head = FX.arrowHead(p, svg, 10 + w * 1.6, 'ah'); head.setAttribute('fill', '#e9d29c');
      const cm = FX.comet(svg, 5 + w * .4);
      out[h] = { base: p, gold: g, head, comet: cm, ns: !!p.dataset.ns };
    });
    sl._paths = out;
    return out;
  }
  function hide(gp) { Object.values(gp).forEach(o => { FX.prepDraw(o.gold); }); }
  function runPath(tl, o, at, dur, opt) {
    opt = opt || {};
    const d = dur || 1;
    tl.set(o.gold, { opacity: 1 }, at);
    tl.add(FX.draw(o.gold, { duration: d, ease: 'power2.inOut' }), at);
    tl.to(o.comet, { opacity: 1, duration: .15 }, at);
    tl.add(FX.travel(o.gold, o.comet, { duration: d, ease: 'power2.inOut' }), at);
    tl.to(o.comet, { opacity: 0, duration: .3 }, at + d - .05);
    tl.fromTo(o.head, { opacity: 0, scale: .4, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: .3, ease: 'back.out(3)' }, at + d - .1);
    return at + d;
  }
  function popLabel(tl, el, at) {
    tl.fromTo(el, { opacity: 0, scale: .55 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(2.4)' }, at);
  }

  const init = {}, build = {};

  /* ---------------- 1 cover ---------------- */
  init.s1 = () => { };
  build.s1 = (sl, o) => {
    const tl = gsap.timeline();
    const ph = q(sl, '.ph'), net = q(sl, '.net'), trl = q(sl, '.trl');
    if (ph) tl.fromTo(ph, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 3, ease: 'power2.out' }, 0);
    if (net) tl.from(net, { opacity: 0, duration: 2.2, ease: 'power1.inOut' }, .5);
    if (trl) tl.from(trl, { opacity: 0, duration: 2, ease: 'power1.inOut' }, .3);
    tl.from(q(sl, '.kick i'), { scaleX: 0, transformOrigin: '0 50%', duration: .9, ease: E }, .35);
    tl.from(q(sl, '.kick'), { opacity: 0, x: -24, duration: .9, ease: P3 }, .35);
    tl.from(qa(sl, 'h1 .ln>span'), { yPercent: 112, duration: 1.25, ease: E, stagger: .13 }, .5);
    tl.from(q(sl, '.cv-rule'), { scaleX: 0, duration: 1.3, ease: 'expo.inOut' }, 1.05);
    tl.from(qa(sl, '.cv-meta>*'), { opacity: 0, y: 18, duration: .9, ease: P3, stagger: .1 }, 1.3);
    if (document.getElementById('vp').matches('.nogl, .lite')) tl.from(q(sl, '.cv-fb'), { opacity: 0, y: 30, scale: .94, duration: 1.4, ease: E }, .6);
    return { tl, steps: [] };
  };

  /* ---------------- 2 phenomenon ---------------- */
  init.s2 = sl => { sl._map = FX.buildMap(q(sl, '#dz')); };
  build.s2 = (sl) => {
    const tl = gsap.timeline(); orn(sl, tl); titleIn(sl, tl, .05);
    qa(sl, '.zl').forEach((row, i) => {
      const at = .45 + i * .32;
      tl.from(row.querySelectorAll('.zr i'), { scale: 1.7, opacity: 0, transformOrigin: '50% 50%', duration: 1, ease: E, stagger: .07 }, at);
      tl.from(row.querySelector('p'), { opacity: 0, x: 34, duration: .9, ease: P3 }, at + .12);
    });
    tl.from(q(sl, '.why'), { opacity: 0, x: -24, duration: .9, ease: P3 }, 1.5);
    const cd = q(sl, '.card3d');
    if (cd) {
      tl.from(cd, { opacity: 0, y: 60, rotationY: -70, rotationX: 20, duration: 1.5, ease: E }, 1.25);
      tl.fromTo(cd, { '--shx': '130%' }, { '--shx': '-40%', duration: 1.4, ease: 'power2.inOut' }, 2.0);
      tl.fromTo(q(sl, '.card3d figcaption'), { opacity: 0 }, { opacity: 1, duration: .8 }, 2.1);
    }
    const m = sl._map;
    tl.add(FX.draw(m.out, { duration: 2, ease: 'power2.inOut' }), .35);
    tl.from(m.fill, { opacity: 0, duration: 1.4 }, 1.0);
    const algI = m.nodes.findIndex(n => n.dataset.c === 'alg');
    tl.from(m.nodes, { scale: 0, transformOrigin: '50% 50%', duration: .55, ease: 'back.out(3)', stagger: { each: .05, from: algI } }, 1.45);
    m.edges.forEach((e, i) => tl.add(FX.draw(e, { duration: .7, ease: 'power1.inOut' }), 1.7 + i * .045));
    tl.from(q(sl, '.mstat'), { opacity: 0, y: 24, duration: .9, ease: P3 }, 1.8);
    cnt(sl, '.mstat .cnt', tl, 1.8, { duration: 1.9 });
    tl.from(q(sl, '.did'), { yPercent: 50, opacity: 0, duration: 1.1, ease: E }, 2.0);
    cnt(sl, '.did .cnt', tl, 2.05, { duration: 1.6 });
    tl.fromTo(q(sl, '.did .sweep'), { xPercent: -100 }, { xPercent: 480, duration: 1.8, ease: 'power2.inOut' }, 2.5);
    // the postal network: light travelling between offices
    const E2 = m.edges, chains = [[1, 2], [7, 8, 16, 18, 19], [0, 6, 13, 14]];
    const net = gsap.timeline({ repeat: 3, repeatDelay: 1.6, paused: true });
    chains.forEach((ch, k) => {
      const dot = m.pulses[k], halo = m.halo[k];
      let t = k * .35;
      net.set([dot, halo], { opacity: 1 }, t);
      ch.forEach(ei => { net.add(FX.travel(E2[ei], dot, { duration: .5, ease: 'none' }), t); net.add(FX.travel(E2[ei], halo, { duration: .5, ease: 'none' }), t); t += .5; });
      net.to([dot, halo], { opacity: 0, duration: .3 }, t);
    });
    return { tl, steps: [], amb: net, ambAt: 2.7 };
  };

  /* ---------------- 3 problem ---------------- */
  init.s3 = sl => {
    FX.ensureGlow();
    qa(sl, '.thr').forEach(svg => {
      svg.setAttribute('viewBox', '0 0 180 56');
      FX.el('path', { d: 'M10 28 L162 28', stroke: '#d2d8e2', 'stroke-width': 2, fill: 'none' }, svg);
      const g = FX.el('path', { d: 'M10 28 L162 28', stroke: '#c9a45e', 'stroke-width': 2.5, fill: 'none', class: 'g', 'stroke-linecap': 'round' }, svg);
      const h = FX.arrowHead(g, svg, 12, 'h'); h.setAttribute('fill', '#a8813a');
      FX.comet(svg, 4.5);
    });
  };
  build.s3 = (sl) => {
    const tl = gsap.timeline(); orn(sl, tl); titleIn(sl, tl, .05);
    tl.from(q(sl, '.prob'), { clipPath: 'inset(0% 100% 0% 0% round 20px)', duration: 1.15, ease: 'expo.inOut' }, .3);
    tl.fromTo(q(sl, '.prob .edge'), { x: 0, opacity: 1 }, { x: 1680, duration: 1.15, ease: 'expo.inOut' }, .3);
    tl.to(q(sl, '.prob .edge'), { opacity: 0, duration: .3 }, 1.4);
    tl.from(qa(sl, '.prob .l, .prob .t'), { opacity: 0, y: 14, duration: .8, ease: P3, stagger: .12 }, .85);
    tl.from(qa(sl, '.rq .hd>*'), { opacity: 0, y: 12, duration: .7, ease: P3, stagger: .1 }, 1.15);
    qa(sl, '.rq .row').forEach((r, i) => {
      const at = 1.35 + i * .2, pills = r.querySelectorAll('.pill'), g = r.querySelector('.g'), c = r.querySelector('.cometg'), h = r.querySelector('.h');
      tl.from(pills[0], { opacity: 0, x: -44, duration: .75, ease: P3 }, at);
      tl.add(FX.draw(g, { duration: .55, ease: 'power1.inOut' }), at + .32);
      tl.to(c, { opacity: 1, duration: .1 }, at + .32);
      tl.add(FX.travel(g, c, { duration: .55, ease: 'power1.inOut' }), at + .32);
      tl.to(c, { opacity: 0, duration: .2 }, at + .85);
      tl.from(h, { opacity: 0, duration: .2 }, at + .8);
      tl.from(pills[1], { opacity: 0, x: 44, duration: .75, ease: P3 }, at + .62);
    });
    tl.from(q(sl, '.abbr'), { opacity: 0, duration: .9 }, 2.9);
    return { tl, steps: [] };
  };

  /* ---------------- 4 literature ---------------- */
  init.s4 = sl => {
    qa(sl, '.rel svg').forEach(svg => {
      svg.setAttribute('viewBox', '0 0 74 22');
      const p = FX.el('path', { d: 'M4 11 L62 11', stroke: '#c9a45e', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }, svg);
      FX.el('path', { d: 'M58 4 L70 11 L58 18', stroke: '#c9a45e', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'hd' }, svg);
      p.classList.add('ln');
    });
  };
  build.s4 = (sl) => {
    const tl = gsap.timeline(); orn(sl, tl); titleIn(sl, tl, .05);
    tl.from(qa(sl, '.tr.h .sc'), { opacity: 0, y: 10, duration: .7, ease: P3, stagger: .1 }, .5);
    tl.fromTo(q(sl, '.tr.h .hl'), { x: -200, opacity: 1 }, { x: 1700, duration: 1.5, ease: 'power2.inOut' }, .6);
    tl.to(q(sl, '.tr.h .hl'), { opacity: 0, duration: .3 }, 1.9);
    tl.from(q(sl, '.tr.h'), { borderBottomColor: 'rgba(11,29,69,0)', duration: .9 }, .5);
    const rows = qa(sl, '.tr:not(.h)');
    tl.from(rows, { opacity: 0, x: 90, rotationY: -14, transformPerspective: 1500, transformOrigin: '0% 50%', duration: 1.1, ease: E, stagger: .13 }, .75);
    rows.forEach((r, i) => {
      tl.add(FX.draw(r.querySelector('.ln'), { duration: .5, ease: 'power2.out' }), 1.05 + i * .13);
      tl.from(r.querySelector('.hd'), { opacity: 0, x: -8, duration: .3 }, 1.4 + i * .13);
    });
    return { tl, steps: [] };
  };

  /* ---------------- 5 gap ---------------- */
  init.s5 = sl => {
    FX.ensureGlow();
    qa(sl, '.ar svg').forEach(svg => {
      svg.setAttribute('viewBox', '0 0 110 30');
      const g = FX.el('path', { d: 'M6 15 L94 15', stroke: '#c9a45e', 'stroke-width': 2.6, fill: 'none', 'stroke-linecap': 'round', class: 'g' }, svg);
      const h = FX.arrowHead(g, svg, 14, 'h'); h.setAttribute('fill', '#a8813a');
      FX.comet(svg, 5);
    });
  };
  function gapRow(tl, row, at) {
    const a = row.querySelector('.gc.a'), b = row.querySelector('.gc.b'), g = row.querySelector('.g'), c = row.querySelector('.cometg'), h = row.querySelector('.h');
    tl.from(a, { opacity: 0, x: -40, duration: .85, ease: P3 }, at);
    tl.add(FX.draw(g, { duration: .55, ease: 'power1.inOut' }), at + .45);
    tl.to(c, { opacity: 1, duration: .1 }, at + .45);
    tl.add(FX.travel(g, c, { duration: .55, ease: 'power1.inOut' }), at + .45);
    tl.to(c, { opacity: 0, duration: .2 }, at + 1);
    tl.from(h, { opacity: 0, duration: .2 }, at + .95);
    tl.from(b, { opacity: 0, rotationY: 62, transformPerspective: 1400, transformOrigin: '0% 50%', duration: 1.05, ease: E }, at + .85);
    tl.add(snd('tick'), at + .95);
    return tl;
  }
  build.s5 = (sl) => {
    const tl = gsap.timeline(); orn(sl, tl); titleIn(sl, tl, .05);
    tl.from(qa(sl, '.gr.h .sc'), { opacity: 0, y: 10, duration: .7, ease: P3, stagger: .12 }, .45);
    gapRow(tl, q(sl, '.g1'), .7);
    const r2 = q(sl, '.g2'), r3 = q(sl, '.g3'), med = q(sl, '.med');
    gsap.set([...r2.children, ...r3.children, med], { opacity: 0 });
    const steps = [
      () => { const t = gsap.timeline(); gsap.set(r2.children, { opacity: 1 }); gapRow(t, r2, 0); return t; },
      () => {
        const t = gsap.timeline(); gsap.set(r3.children, { opacity: 1 }); gapRow(t, r3, 0);
        t.fromTo(med, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .9, ease: P3 }, 1.2);
        t.fromTo(med.querySelector('b'), { color: '#e2b950' }, { color: '#7a5b1d', duration: 1.4 }, 1.5);
        return t;
      }
    ];
    return { tl, steps };
  };

  /* ---------------- model (6 & 17) ---------------- */
  init.s6 = sl => { hide(goldPaths(sl)); };
  build.s6 = (sl) => {
    const tl = gsap.timeline(); orn(sl, tl); titleIn(sl, tl, .05);
    const P = sl._paths, N = n => q(sl, `.node[data-n="${n}"]`), L = h => q(sl, `[data-l="${h}"]`);
    Object.values(P).forEach(o => { FX.prepDraw(o.gold); gsap.set([o.head, o.comet], { opacity: 0 }); });
    tl.from([N('dti'), N('deu'), N('dsp')], { opacity: 0, x: -70, scale: .94, duration: 1.1, ease: E, stagger: .12 }, .45);
    tl.from(N('cs'), { opacity: 0, x: 70, scale: .94, duration: 1.1, ease: E }, .75);
    tl.from(N('sq'), { opacity: 0, y: -50, scale: .94, duration: 1.1, ease: E }, .9);
    tl.from(qa(sl, '.path-base'), { opacity: 0, duration: 1 }, 1.25);
    gsap.set(qa(sl, '.hp, .ann'), { opacity: 0 });
    const steps = [
      () => { // direct paths
        const t = gsap.timeline();
        ['h4', 'h5', 'h6'].forEach((h, i) => { const e = runPath(t, P[h], i * .28, 1.1); popLabel(t, L(h), e - .15); t.add(snd('chime', { f: 784 + i * 98, gain: .035, len: .9 }), e - .1); });
        return t;
      },
      () => { // H1 then H2
        const t = gsap.timeline();
        let e = runPath(t, P.h1, 0, .7); popLabel(t, L('h1'), e - .1); t.add(snd('chime', { f: 880, gain: .04 }), e - .1);
        e = runPath(t, P.h2, e - .05, 1.1); popLabel(t, L('h2'), e - .1); t.add(snd('chime', { f: 1046.5, gain: .04 }), e - .1);
        return t;
      },
      () => { // H3: the indirect route
        const t = gsap.timeline();
        t.add(snd('shimmer'), 0);
        [0, 1].forEach(k => {
          const at = k * 1.55;
          t.to(P.h1.comet, { opacity: 1, scale: 1.6, duration: .1 }, at);
          t.add(FX.travel(P.h1.gold, P.h1.comet, { duration: .55, ease: 'power1.in' }), at);
          t.to(P.h1.comet, { opacity: 0, duration: .1 }, at + .55);
          t.to(P.h2.comet, { opacity: 1, scale: 1.6, duration: .1 }, at + .55);
          t.add(FX.travel(P.h2.gold, P.h2.comet, { duration: .85, ease: 'power1.out' }), at + .55);
          t.to(P.h2.comet, { opacity: 0, duration: .2 }, at + 1.35);
        });
        t.to([P.h1.gold, P.h2.gold], { strokeWidth: 6.5, duration: .5, ease: 'power2.out' }, .2);
        t.fromTo(N('sq'), { boxShadow: '0 0 0 8px rgba(233,210,156,.12),0 22px 44px rgba(2,8,24,.4)' }, { boxShadow: '0 0 0 18px rgba(233,210,156,.28),0 22px 44px rgba(2,8,24,.4)', duration: .6, yoyo: true, repeat: 1, ease: 'sine.inOut' }, .5);
        t.fromTo(L('h3'), { opacity: 1, clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'power2.inOut' }, .4);
        return t;
      }
    ];
    return { tl, steps };
  };

  init.s17 = sl => { hide(goldPaths(sl)); };
  build.s17 = (sl, o) => {
    const tl = gsap.timeline(); orn(sl, tl); titleIn(sl, tl, .05);
    const P = sl._paths, N = n => q(sl, `.node[data-n="${n}"]`), L = h => q(sl, `[data-l="${h}"]`);
    Object.values(P).forEach(p => { FX.prepDraw(p.gold); gsap.set([p.head, p.comet], { opacity: 0 }); });
    const morphed = o.arrived === 'morph';
    if (!morphed) tl.from([N('dti'), N('sq'), N('cs')], { opacity: 0, scale: .94, duration: 1, ease: E, stagger: .1 }, .3);
    tl.from([N('deu'), N('dsp')], { opacity: 0, x: -60, duration: 1, ease: E, stagger: .12 }, .25);
    tl.from(qa(sl, '.path-base'), { opacity: 0, duration: .9 }, .6);
    const lead = q(sl, '.lead'); gsap.set(lead, { opacity: 0 });
    const tally = qa(sl, '.tally span');
    tl.fromTo(tally, { opacity: 0, y: -12 }, { opacity: .28, y: 0, duration: .6, ease: P3, stagger: .05 }, .5);
    gsap.set(qa(sl, '.hp'), { opacity: 0 });
    const order = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
    const steps = order.map((h, i) => () => {
      const t = gsap.timeline();
      if (h === 'h3') {
        t.add(snd('shimmer'), 0);
        t.to(P.h1.comet, { opacity: 1, scale: 1.7, duration: .1 }, 0);
        t.add(FX.travel(P.h1.gold, P.h1.comet, { duration: .55, ease: 'power1.in' }), 0);
        t.to(P.h1.comet, { opacity: 0, duration: .1 }, .55);
        t.to(P.h2.comet, { opacity: 1, scale: 1.7, duration: .1 }, .55);
        t.add(FX.travel(P.h2.gold, P.h2.comet, { duration: .85, ease: 'power1.out' }), .55);
        t.to(P.h2.comet, { opacity: 0, duration: .2 }, 1.35);
        t.fromTo(N('sq'), { boxShadow: '0 0 0 8px rgba(233,210,156,.12),0 22px 44px rgba(2,8,24,.4)' }, { boxShadow: '0 0 0 20px rgba(233,210,156,.3),0 22px 44px rgba(2,8,24,.4)', duration: .55, yoyo: true, repeat: 1, ease: 'sine.inOut' }, .45);
        popLabel(t, L('h3'), .7);
      } else if (P[h].ns) {
        const p = P[h];
        const e = runPath(t, p, 0, 1.0);
        t.to(p.gold, { stroke: '#93a0bb', strokeWidth: 2, duration: .5 }, e + .05);
        t.set(p.gold, { strokeDasharray: '10 10', strokeDashoffset: 0 }, e + .3);
        t.to(p.head, { fill: '#93a0bb', duration: .4 }, e + .05);
        popLabel(t, L(h), e + .1);
        t.add(snd('low'), e + .1);
      } else {
        const e = runPath(t, P[h], 0, h === 'h1' ? .8 : 1.1);
        if (h === 'h1') t.fromTo(lead, { opacity: 0 }, { opacity: 1, duration: .4 }, e - .2);
        popLabel(t, L(h), e - .12);
        t.add(snd('notify'), e - .1);
      }
      t.to(tally[i], { opacity: 1, scale: 1.18, duration: .25, yoyo: true, repeat: 1, ease: 'power2.out' }, h === 'h3' ? 1.0 : .9);
      t.set(tally[i], { opacity: 1 }, 1.6);
      return t;
    });
    return { tl, steps };
  };

  /* ---------------- 7 hypotheses (stamps) ---------------- */
  build.s7 = (sl, o) => {
    const tl = gsap.timeline(); titleIn(sl, tl, .05);
    const st = qa(sl, '.st'), sw = qa(sl, '.sw');
    const morphed = o.arrived === 'morph';
    if (!morphed) tl.from(qa(sl, '.st .h'), { opacity: 0, scale: .6, duration: .6, ease: 'back.out(2)', stagger: .1 }, .25);
    tl.fromTo(st, { clipPath: `circle(${morphed ? 54 : 0}px at 71px 63px)` }, { clipPath: 'circle(150% at 71px 63px)', duration: 1.25, ease: 'power3.inOut', stagger: .1 }, morphed ? .05 : .4);
    if (!morphed) tl.from(sw, { y: 36, scale: .98, duration: 1.3, ease: E, stagger: .08 }, .4);
    tl.from(qa(sl, '.st .tk'), { scale: 0, opacity: 0, duration: .8, ease: 'back.out(2.2)', stagger: .07 }, morphed ? .4 : .9);
    tl.from(qa(sl, '.st .tx, .st .hl'), { opacity: 0, y: 10, duration: .7, ease: P3, stagger: .06 }, morphed ? .45 : .8);
    tl.from(qa(sl, '.st .th'), { opacity: 0, duration: .8, stagger: .06 }, morphed ? .7 : 1.05);
    tl.add(snd('glass', { gain: .025 }), morphed ? .1 : .45);
    return { tl, steps: [] };
  };

  /* ---------------- 8 design (journey) ---------------- */
  init.s8 = sl => {
    qa(sl, '.stn svg').forEach(svg => {
      FX.el('circle', { cx: 58, cy: 58, r: 54, fill: '#ffffff', stroke: '#0d2452', 'stroke-width': 2.2 }, svg);
      FX.el('circle', { cx: 58, cy: 58, r: 45, fill: 'none', stroke: '#2f6bff', 'stroke-width': 1.2, opacity: .45 }, svg);
      FX.el('circle', { cx: 58, cy: 58, r: 66, fill: 'none', stroke: '#9fb0cf', 'stroke-width': 1, opacity: .5 }, svg);
      FX.el('circle', { cx: 58, cy: 58, r: 54, fill: 'none', stroke: '#c9a45e', 'stroke-width': 4, class: 'gl', opacity: 0 }, svg);
    });
    const svg = q(sl, '.rt');
    const g = FX.el('g', { class: 'lt' }, svg);
    FX.ensureGlow && FX.ensureGlow();
    FX.el('circle', { r: 26, fill: 'rgba(233,210,156,.22)' }, g);
    FX.el('circle', { r: 15, fill: 'rgba(255,248,228,.55)' }, g);
    FX.el('circle', { r: 8, fill: '#ffffff', stroke: '#c9a45e', 'stroke-width': 3 }, g);
    sl._lt = g;
  };
  build.s8 = (sl, o) => {
    const tl = gsap.timeline(); orn(sl, tl); titleIn(sl, tl, .05);
    const rg = q(sl, '.rgold'), lt = sl._lt, stn = qa(sl, '.stn'), cds = qa(sl, '.cd');
    const viaRoute = o.arrived === 'route';
    if (!viaRoute) tl.add(FX.draw(rg, { duration: 1.4, ease: 'power2.inOut' }), .2);
    else FX.prepDraw(rg), gsap.set(rg, { strokeDashoffset: 0 });
    gsap.set(lt, { opacity: 0 });
    const t0 = viaRoute ? .1 : .6, D = 2.4;
    const inv = p => p < .5 ? Math.sqrt(p / 2) : 1 - Math.sqrt((1 - p) / 2);
    tl.to(lt, { opacity: 1, duration: .3 }, t0);
    tl.add(FX.travel(rg, lt, { duration: D, ease: 'power1.inOut' }), t0);
    tl.to(lt, { opacity: 0, duration: .4 }, t0 + D);
    stn.forEach((s, i) => {
      const at = t0 + D * inv(i / 3);
      tl.from(s, { scale: 0, opacity: 0, duration: .55, ease: 'back.out(2.2)' }, at - .25);
      tl.fromTo(s.querySelector('.gl'), { opacity: 1, scale: 1, transformOrigin: '50% 50%' }, { opacity: 0, scale: 1.5, duration: .9, ease: 'power2.out' }, at);
      tl.from(cds[i], { opacity: 0, rotationX: -85, transformPerspective: 1300, duration: 1.05, ease: E }, at + .05);
      tl.add(snd('tick'), at);
    });
    tl.from(q(sl, '.wq'), { opacity: 0, y: 26, duration: .9, ease: P3 }, t0 + D - .2);
    return { tl, steps: [] };
  };

  /* ---------------- 9 sample (unit chart) ---------------- */
  init.s9 = sl => {
    const box = q(sl, '.dots');
    FX.reseed(263);
    const excl = new Set();
    while (excl.size < 22) excl.add(Math.floor(FX.rnd() * 285));
    const dots = [];
    for (let i = 0; i < 384; i++) {
      const d = document.createElement('i');
      const c = i % 16, r = Math.floor(i / 16);
      d.style.left = (c * 22 + 3.5) + 'px'; d.style.top = (r * 22 + 3.5) + 'px';
      if (i >= 285) d.className = 't'; else if (excl.has(i)) d.className = 'x';
      box.appendChild(d); dots.push(d);
    }
    sl._dots = dots;
  };
  build.s9 = (sl) => {
    const tl = gsap.timeline(); titleIn(sl, tl, .05);
    tl.from(qa(sl, '.c'), { opacity: 0, y: 34, duration: .9, ease: P3, stagger: .1 }, .3);
    const d = sl._dots, resp = d.filter(x => x.className !== 't'), tgt = d.filter(x => x.className === 't'), ex = d.filter(x => x.className === 'x');
    tl.from(tgt, { opacity: 0, duration: .5, stagger: .003 }, .4);
    tl.from(resp, { scale: 0, duration: .4, ease: 'back.out(2)', stagger: .0042 }, .6);
    const lg = qa(sl, '.lg>div');
    tl.from(lg, { opacity: 0, x: 20, duration: .7, ease: P3, stagger: .12 }, .5);
    const c = qa(sl, '.lg .cnt');
    tl.add(FX.count(c[3], { duration: 1 }), .45);
    tl.add(FX.count(c[0], { duration: 1.2 }), .6);
    tl.to(ex, { backgroundColor: '#c9a45e', duration: .3, stagger: .02 }, 2.1);
    tl.add(FX.count(c[1], { duration: .6 }), 2.1);
    tl.to(ex, { backgroundColor: 'rgba(201,164,94,0)', boxShadow: 'inset 0 0 0 2px #c9a45e', scale: .8, duration: .5, stagger: .015 }, 2.75);
    tl.add(FX.count(c[2], { duration: 1, from: 285 }), 2.8);
    tl.from(q(sl, '.sim'), { opacity: 0, duration: .9 }, 2.4);
    return { tl, steps: [] };
  };

  /* ---------------- 10 instrument ---------------- */
  init.s10 = sl => {
    const svg = q(sl, '.lk svg');
    const defs = FX.el('defs', null, svg);
    const lg = FX.el('linearGradient', { id: 'lkG' }, defs);
    FX.el('stop', { offset: 0, 'stop-color': '#aeb8c9' }, lg); FX.el('stop', { offset: 1, 'stop-color': '#c9a45e' }, lg);
    FX.el('path', { d: 'M24 30 L346 30', stroke: 'url(#lkG)', 'stroke-width': 2.5, class: 'ln', fill: 'none' }, svg);
    for (let i = 0; i < 5; i++) {
      const g = FX.el('g', { transform: `translate(${24 + i * 80.5} 30)`, class: 'pt' }, svg);
      FX.el('circle', { r: 19, fill: i === 4 ? '#c9a45e' : '#fffdf8', stroke: i === 4 ? '#a8813a' : '#0d2452', 'stroke-width': 2 }, g);
      const t = FX.el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': 'Inter, sans-serif', 'font-weight': 600, 'font-size': 18, fill: i === 4 ? '#0b1d45' : '#0d2452' }, g);
      t.textContent = i + 1;
    }
  };
  build.s10 = (sl) => {
    const tl = gsap.timeline(); orn(sl, tl); titleIn(sl, tl, .05);
    tl.add(FX.draw(q(sl, '.lk .ln'), { duration: 1, ease: 'power2.inOut' }), .45);
    tl.from(qa(sl, '.lk .pt'), { scale: 0, transformOrigin: '50% 50%', duration: .5, ease: 'back.out(2.5)', stagger: .14 }, .5);
    tl.from(qa(sl, '.tr.h .sc'), { opacity: 0, y: 10, duration: .6, ease: P3, stagger: .1 }, .6);
    tl.from(qa(sl, '.tr:not(.h)'), { opacity: 0, rotationX: -72, transformPerspective: 1500, duration: 1, ease: E, stagger: .12 }, .8);
    tl.from(q(sl, '.src'), { opacity: 0, duration: .9 }, 1.9);
    return { tl, steps: [] };
  };

  /* ---------------- 11 timeline (milestone dials) ---------------- */
  init.s11 = sl => {
    qa(sl, '.pmk svg').forEach(svg => FX.ring(svg, { c: 75 }));
    qa(sl, '.wv').forEach(svg => FX.signal(svg, 250, 46, '#0d2452'));
  };
  build.s11 = (sl) => {
    const tl = gsap.timeline(); orn(sl, tl); titleIn(sl, tl, .05);
    qa(sl, '.ev').forEach((ev, i) => {
      const at = .45 + i * .48;
      const pm = ev.querySelector('.pmk');
      tl.add(FX.draw(pm.querySelector('.rg'), { duration: .7, ease: 'power2.inOut' }), at);
      tl.from(pm.querySelectorAll('.tick'), { opacity: 0, duration: .25, stagger: .008 }, at + .1);
      tl.from(pm.querySelector('.dt'), { opacity: 0, scale: .8, duration: .5, ease: 'back.out(2)' }, at + .35);
      tl.fromTo(pm.querySelector('.pu'), { scale: .9, opacity: .6 }, { scale: 1.5, opacity: 0, transformOrigin: '50% 50%', duration: .9, ease: 'power2.out' }, at + .55);
      tl.add(snd('blip', { f: 880 + i * 110 }), at + .45);
      ev.querySelectorAll('.wv path').forEach((p, k) => tl.add(FX.draw(p, { duration: .65, ease: 'power1.out' }), at + .45 + k * .06));
      tl.from(ev.querySelector('h3'), { opacity: 0, y: 14, duration: .7, ease: P3 }, at + .35);
      tl.from(ev.querySelector(':scope > p'), { opacity: 0, y: 14, duration: .7, ease: P3 }, at + .45);
    });
    tl.from(qa(sl, '.ctr>div'), { opacity: 0, y: 24, duration: .8, ease: P3, stagger: .1 }, 2.35);
    cnt(sl, '.ctr .cnt', tl, 2.4, { duration: 1.4, stagger: .15 });
    tl.from(q(sl, '.bar i'), { scaleX: 0, duration: 1.4, ease: 'expo.out' }, 2.55);
    tl.from(q(sl, '.bar u'), { opacity: 0, duration: .6 }, 3.3);
    tl.from(q(sl, '.note.bt'), { opacity: 0, duration: .9 }, 3.0);
    return { tl, steps: [] };
  };

  /* ---------------- 12 measurement ---------------- */
  init.s12 = sl => {
    qa(sl, '.rg').forEach(rg => {
      const mn = +rg.dataset.min, mx = +rg.dataset.max, a = +rg.dataset.a, b = +rg.dataset.b;
      const pc = v => ((v - mn) / (mx - mn) * 100).toFixed(2) + '%';
      rg.innerHTML = `<i class="ax"></i>${mn < 0 ? `<i class="z" style="left:${pc(0)}"></i>` : ''}<i class="sg" style="left:${pc(a)};width:calc(${pc(b)} - ${pc(a)})"></i><span class="lm" style="left:0%">${mn < 0 ? '−' + Math.abs(mn) : mn}</span><span class="lm" style="left:100%">${mx > 0 && mn < 0 ? '+' + mx : mx}</span>`;
    });
  };
  build.s12 = (sl) => {
    const tl = gsap.timeline(); titleIn(sl, tl, .05);
    tl.from(q(sl, '.al h3'), { opacity: 0, y: 12, duration: .7, ease: P3 }, .35);
    tl.from(qa(sl, '.arow b'), { opacity: 0, x: -14, duration: .6, ease: P3, stagger: .1 }, .45);
    tl.from(qa(sl, '.trk i'), { scaleX: 0, duration: 1.4, ease: E, stagger: .12 }, .55);
    cnt(sl, '.arow .cnt', tl, .55, { duration: 1.4, stagger: .12 });
    tl.from(q(sl, '.thr'), { scaleY: 0, transformOrigin: '50% 0%', duration: .8, ease: P3 }, 1.6);
    tl.from(q(sl, '.al .note'), { opacity: 0, duration: .8 }, 1.9);
    tl.from(qa(sl, '.ti'), { opacity: 0, y: 30, rotationX: -24, transformPerspective: 1200, duration: .9, ease: P3, stagger: .12 }, .8);
    cnt(sl, '.ti .cnt', tl, .9, { duration: 1.3 });
    qa(sl, '.rg .sg').forEach((s, i) => tl.from(s, { scaleX: 0, transformOrigin: '50% 50%', duration: .9, ease: E }, 1.3 + i * .12));
    tl.from(q(sl, '.sum'), { opacity: 0, y: 30, duration: 1, ease: P3 }, 2.1);
    return { tl, steps: [] };
  };

  /* ---------------- 13 profile ---------------- */
  build.s13 = (sl, o) => {
    const tl = gsap.timeline(); titleIn(sl, tl, .05);
    const landed = o.arrived === 'bars';
    tl.from(qa(sl, '.k'), { opacity: 0, y: 26, duration: .9, ease: P3, stagger: .12 }, .25);
    cnt(sl, '.k .cnt', tl, .3, { duration: 1.5, stagger: .12 });
    if (!landed) {
      tl.from(qa(sl, '.ch'), { opacity: 0, y: 34, duration: .9, ease: P3, stagger: .1 }, .4);
      tl.from(qa(sl, '.col i'), { scaleY: 0, duration: 1.2, ease: E, stagger: .06 }, .8);
      tl.from(qa(sl, '.tk i'), { scaleX: 0, duration: 1.2, ease: E, stagger: .06 }, .9);
    }
    tl.from(qa(sl, '.ch h3, .ch .sm, .col .bl, .hr .hl'), { opacity: 0, y: 8, duration: .6, ease: P3, stagger: .02 }, landed ? .2 : .9);
    tl.from(qa(sl, '.col .bv'), { opacity: 0, y: 10, duration: .6, ease: P3, stagger: .05 }, landed ? .35 : 1.2);
    cnt(sl, '.col .cnt, .hr .cnt', tl, landed ? .35 : 1.2, { duration: 1.2, stagger: .03 });
    return { tl, steps: [] };
  };

  /* ---------------- 14 correlation ---------------- */
  init.s14 = sl => {
    qa(sl, 'td.c[data-r]').forEach(td => {
      const r = +td.dataset.r, a = Math.max(.12, Math.min(1, (r - .64) / (.83 - .64)));
      td.querySelector('.bgc').style.background = `rgba(19,48,108,${(.18 + a * .82).toFixed(3)})`;
      if (a > .38) td.classList.add('lt');
    });
  };
  build.s14 = (sl) => {
    const tl = gsap.timeline(); titleIn(sl, tl, .05);
    tl.from(qa(sl, '.cap>*'), { opacity: 0, y: 10, duration: .7, ease: P3, stagger: .1 }, .3);
    tl.from(qa(sl, 'th'), { opacity: 0, duration: .6, stagger: .05 }, .45);
    tl.from(qa(sl, 'tbody td:first-child'), { opacity: 0, x: -20, duration: .7, ease: P3, stagger: .07 }, .55);
    qa(sl, 'tbody tr').forEach((tr, r) => {
      [...tr.children].forEach((td, c) => {
        if (!td.classList.contains('c')) return;
        const at = .8 + (r + c) * .09;
        tl.from(td.querySelector('.bgc'), { scale: .3, opacity: 0, duration: .6, ease: 'back.out(1.8)' }, at);
        const s = td.querySelector('.cnt');
        if (s) tl.add(FX.count(s, { duration: .9 }), at); else tl.from(td.querySelector('span'), { opacity: 0, duration: .4 }, at);
      });
    });
    tl.from(q(sl, '.tn'), { opacity: 0, duration: .8 }, 1.9);
    const ring = q(sl, '.ring');
    tl.from(ring, { opacity: 0, scale: 1.35, duration: .6, ease: 'power3.out' }, 2.1);
    const path = q(sl, '.link path');
    tl.add(() => {
      const R = DECK.rect(q(sl, 'td.hi')), V = DECK.rect(q(sl, '.side .v'));
      const x1 = R.x + R.w - 5, y1 = R.y + 5, x2 = V.x - 14, y2 = V.y + V.h * .55;
      path.setAttribute('d', `M${x1} ${y1} C ${x1 + 70} ${y1 - 140}, ${x2 - 150} ${y2}, ${x2} ${y2}`);
      FX.prepDraw(path);
    }, 2.15);
    tl.to(path, { strokeDashoffset: 0, duration: .9, ease: 'power2.inOut' }, 2.2);
    tl.from(q(sl, '.side .v'), { opacity: 0, x: -20, duration: .8, ease: P3 }, 2.65);
    cnt(sl, '.side .cnt', tl, 2.65, { duration: 1.3 });
    tl.add(snd('chime', { f: 987.8, gain: .04 }), 2.7);
    tl.from(qa(sl, '.side .pr, .side .t'), { opacity: 0, y: 14, duration: .8, ease: P3, stagger: .12 }, 2.9);
    return { tl, steps: [] };
  };

  /* ---------------- 15 regression ---------------- */
  build.s15 = (sl) => {
    const tl = gsap.timeline(); titleIn(sl, tl, .05);
    tl.from(qa(sl, '.kt'), { opacity: 0, y: 30, duration: .9, ease: P3, stagger: .1 }, .3);
    cnt(sl, '.kt .cnt', tl, .35, { duration: 1.4, stagger: .1 });
    tl.from(qa(sl, '.mt i'), { scaleX: 0, duration: 1.3, ease: E, stagger: .1 }, .5);
    tl.from(qa(sl, '.mt u'), { scaleX: 0, duration: .8, ease: E, stagger: .1 }, 1.5);
    tl.from(q(sl, '.cap'), { opacity: 0, y: 10, duration: .7, ease: P3 }, 1.1);
    tl.from(qa(sl, '.rr'), { opacity: 0, x: -24, duration: .7, ease: P3, stagger: .08 }, 1.2);
    tl.from(qa(sl, '.bt i'), { scaleX: 0, duration: 1, ease: E, stagger: .1 }, 1.6);
    tl.from(q(sl, '.rn'), { opacity: 0, duration: .8 }, 2.1);
    return { tl, steps: [] };
  };

  /* ---------------- 16 mediation ---------------- */
  init.s16 = sl => {
    hide(goldPaths(sl));
    const pos = v => ((+v + .1) / 1.1 * 100).toFixed(2) + '%';
    qa(sl, '.fp').forEach(fp => {
      const ci = fp.querySelector('.ci'), pt = fp.querySelector('.pt'), z = fp.querySelector('.z');
      ci.style.left = pos(ci.dataset.a); ci.style.width = `calc(${pos(ci.dataset.b)} - ${pos(ci.dataset.a)})`;
      pt.style.left = pos(pt.dataset.v); z.style.left = pos(0);
    });
    qa(sl, '.axl span').forEach(s => { s.style.left = pos(s.dataset.v); });
    qa(sl, '.dn').forEach(d => { const a = d.querySelector('.arc'), C = 2 * Math.PI * 50; a.style.strokeDasharray = C; a.style.strokeDashoffset = C * (1 - d.dataset.p / 100); });
    const tok = document.createElement('p'); tok.className = 'pl tok'; tok.innerHTML = '<i>a</i> × <i>b</i> = 0.412';
    tok.style.cssText = 'left:560px;top:268px;transform:translateX(-50%);opacity:0'; sl.appendChild(tok); sl._tok = tok;
  };
  build.s16 = (sl) => {
    const tl = gsap.timeline(); orn(sl, tl); titleIn(sl, tl, .05);
    const P = sl._paths, N = n => q(sl, `.node[data-n="${n}"]`), L = h => q(sl, `[data-l="${h}"]`), R = e => q(sl, `.er[data-e="${e}"]`);
    Object.values(P).forEach(p => { FX.prepDraw(p.gold); gsap.set([p.head, p.comet], { opacity: 0 }); });
    tl.from(N('dti'), { opacity: 0, x: -50, scale: .92, duration: 1, ease: E }, .4);
    tl.from(N('sq'), { opacity: 0, y: -50, scale: .92, duration: 1, ease: E }, .55);
    tl.from(N('cs'), { opacity: 0, x: 50, scale: .92, duration: 1, ease: E }, .7);
    tl.from(qa(sl, '.path-base'), { opacity: 0, duration: .9 }, 1);
    tl.from(qa(sl, '.tbl .c1, .tbl .c2'), { opacity: 0, y: 12, duration: .7, ease: P3, stagger: .1 }, .8);
    const rows = qa(sl, '.er'), sh = q(sl, '.sh'), note = q(sl, '.mn'), axl = q(sl, '.axl'), tok = sl._tok;
    gsap.set([...rows, sh, note, axl, ...qa(sl, '.pl:not(.tok)')], { opacity: 0 });
    const rowIn = (t, e, at) => {
      const r = R(e);
      t.fromTo(r, { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: .7, ease: P3 }, at);
      t.add(FX.count(r.querySelector('.cnt'), { duration: 1.1 }), at);
      t.from(r.querySelector('.fp .ci'), { scaleX: 0, duration: .9, ease: E }, at + .2);
      t.from(r.querySelector('.fp .pt'), { scale: 0, duration: .45, ease: 'back.out(3)' }, at + .45);
    };
    const pathStep = (h, lab, chime) => () => {
      const t = gsap.timeline();
      const e = runPath(t, P[h], 0, 1.0);
      const l = L(lab);
      t.fromTo(l, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .6, ease: P3 }, e - .3);
      t.add(FX.count(l.querySelector('.cnt'), { duration: 1 }), e - .3);
      t.add(snd('chime', { f: chime, gain: .04 }), e - .1);
      return t;
    };
    const steps = [
      pathStep('a', 'a', 880),
      pathStep('b', 'b', 1046.5),
      () => { // indirect pathway a x b
        const t = gsap.timeline();
        gsap.set(tok, { x: 0, y: 0, scale: 1 });
        t.add(snd('shimmer'), 0); t.add(snd('boom'), 0);
        [0, 1].forEach(k => {
          const at = k * 1.35;
          t.to(P.a.comet, { opacity: 1, scale: 1.8, duration: .1 }, at);
          t.add(FX.travel(P.a.gold, P.a.comet, { duration: .6, ease: 'power1.in' }), at);
          t.to(P.a.comet, { opacity: 0, duration: .1 }, at + .6);
          t.to(P.b.comet, { opacity: 1, scale: 1.8, duration: .1 }, at + .6);
          t.add(FX.travel(P.b.gold, P.b.comet, { duration: .6, ease: 'power1.out' }), at + .6);
          t.to(P.b.comet, { opacity: 0, duration: .2 }, at + 1.15);
        });
        t.to([P.a.gold, P.b.gold], { strokeWidth: 7, duration: .5 }, .2);
        t.fromTo(N('sq'), { boxShadow: '0 0 0 8px rgba(233,210,156,.12),0 22px 44px rgba(2,8,24,.4)' }, { boxShadow: '0 0 0 22px rgba(233,210,156,.3),0 22px 44px rgba(2,8,24,.4)', duration: .6, yoyo: true, repeat: 1, ease: 'sine.inOut' }, .5);
        const B = DECK.rect(R('ind').querySelector('.b')), T = DECK.rect(tok);
        t.fromTo(tok, { opacity: 0, scale: .6, x: 0, y: 0 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2)' }, .7);
        t.to(tok, { x: B.x + B.w - (T.x + T.w), y: B.y + B.h / 2 - (T.y + T.h / 2), scale: .8, duration: 1, ease: IO }, 1.6);
        t.to(tok, { opacity: 0, duration: .3 }, 2.45);
        rowIn(t, 'ind', 2.45);
        t.fromTo(axl, { opacity: 0 }, { opacity: 1, duration: .6 }, 2.6);
        t.fromTo(qa(sl, '.fp .z'), { backgroundColor: '#e8ecf5' }, { backgroundColor: '#ffd36b', duration: .3, yoyo: true, repeat: 3 }, 3.1);
        return t;
      },
      () => { // direct path c'
        const t = pathStep('c', 'c', 784)();
        rowIn(t, 'dir', .9); rowIn(t, 'tot', 1.3);
        return t;
      },
      () => { // covariates and shares
        const t = gsap.timeline();
        rowIn(t, 'cov', 0);
        t.fromTo(sh, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .8, ease: P3 }, .5);
        qa(sl, '.dn').forEach((d, i) => {
          const a = d.querySelector('.arc'), C = 2 * Math.PI * 50;
          t.fromTo(a, { strokeDashoffset: C }, { strokeDashoffset: C * (1 - d.dataset.p / 100), duration: 1.4, ease: E }, .7 + i * .2);
          t.add(FX.count(d.querySelector('.cnt'), { duration: 1.3 }), .7 + i * .2);
        });
        t.fromTo(note, { opacity: 0 }, { opacity: 1, duration: .8 }, 1.4);
        t.add(snd('notify'), .8);
        return t;
      }
    ];
    return { tl, steps };
  };

  /* ---------------- 18 findings ---------------- */
  init.s18 = sl => {
    const ft = q(sl, '.ft');
    qa(sl, '.fr').forEach((r, i) => { const l = document.createElement('i'); l.className = 'fl' + (i === 0 ? ' k' : ''); sl.appendChild(l); });
    sl._place = () => {
      const top = ft.offsetTop;
      qa(sl, '.fr').forEach((r, i) => { const l = sl.querySelectorAll('.fl')[i]; l.style.top = (top + r.offsetTop + r.offsetHeight - (i === 0 ? 1 : 0)) + 'px'; });
    };
  };
  build.s18 = (sl, o) => {
    sl._place();
    const tl = gsap.timeline(); orn(sl, tl); titleIn(sl, tl, .05);
    const viaLines = o.arrived === 'lines';
    if (!viaLines) tl.from(qa(sl, '.fl'), { scaleX: 0, duration: 1.1, ease: 'expo.inOut', stagger: .06 }, .3);
    tl.from(qa(sl, '.fr.h .sc'), { opacity: 0, y: 10, duration: .6, ease: P3, stagger: .08 }, .3);
    qa(sl, '.fr:not(.h)').forEach((r, i) => {
      const at = .5 + i * .14;
      tl.from(r.querySelector('.q'), { opacity: 0, x: -24, duration: .7, ease: P3 }, at);
      tl.from(r.querySelector('.an b'), { opacity: 0, scale: .5, duration: .5, ease: 'back.out(2.5)' }, at + .1);
      tl.from(qa(r, '.an, .si, .di'), { opacity: 0, y: 12, duration: .7, ease: P3, stagger: .08 }, at + .12);
    });
    return { tl, steps: [] };
  };

  /* ---------------- 19 conclusion (one composition) ---------------- */
  const CN = { dti: [790, 392], deu: [790, 532], dsp: [790, 672], sq: [960, 330], cs: [1130, 532] };
  init.s19 = sl => {
    FX.ensureGlow();
    const svg = q(sl, '.cst');
    const lines = { p1: ['dti', 'sq'], p2: ['sq', 'cs'], p4: ['dti', 'cs'], p5: ['deu', 'cs'], p6: ['dsp', 'cs'] };
    const r = 48, P = {};
    const seg = (a, b) => { const [x1, y1] = CN[a], [x2, y2] = CN[b], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L; return [x1 + ux * r, y1 + uy * r, x2 - ux * (r + 4), y2 - uy * (r + 4)]; };
    const halo = FX.el('circle', { cx: 960, cy: 500, r: 330, fill: 'none', stroke: 'rgba(233,210,156,.18)', 'stroke-width': 1, 'stroke-dasharray': '2 8', class: 'hal' }, svg);
    for (const k in lines) {
      const [x1, y1, x2, y2] = seg(...lines[k]);
      const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`;
      FX.el('path', { d, class: 'path-base' }, svg);
      const g = FX.el('path', { d, class: k === 'p5' ? 'path-no' : 'path-gold', 'stroke-width': k === 'p5' ? 2 : 3.2 }, svg);
      const h = FX.arrowHead(g, svg, 13, 'ah'); h.setAttribute('fill', k === 'p5' ? '#93a0bb' : '#e9d29c');
      P[k] = { g, h };
    }
    P.p3 = { a: P.p1.g, b: P.p2.g, c: FX.comet(svg, 6.5) };
    const ng = {};
    for (const k in CN) {
      const g = FX.el('g', { transform: `translate(${CN[k][0]} ${CN[k][1]})`, class: 'cn ' + (k === 'cs' ? 'oc' : '') }, svg);
      FX.el('circle', { r, fill: k === 'cs' ? '#e3c789' : (k === 'sq' ? '#234e9f' : '#163470'), stroke: k === 'sq' || k === 'cs' ? '#f3e3b6' : 'rgba(233,210,156,.55)', 'stroke-width': k === 'sq' ? 2.5 : 1.5 }, g);
      const t = FX.el('text', {}, g); t.textContent = k.toUpperCase();
      ng[k] = g;
    }
    sl._c = { P, ng, halo };
  };
  build.s19 = (sl) => {
    const tl = gsap.timeline(); titleIn(sl, tl, .05);
    const { P, ng, halo } = sl._c;
    tl.from(halo, { opacity: 0, scale: .7, transformOrigin: '50% 50%', duration: 2, ease: E }, .2);
    tl.from(Object.values(ng), { scale: 0, transformOrigin: '50% 50%', duration: .7, ease: 'back.out(2.2)', stagger: .09 }, .35);
    tl.from(qa(sl, '.cst .path-base'), { opacity: 0, duration: .8 }, .8);
    ['p1', 'p2', 'p4', 'p5', 'p6'].forEach(k => { gsap.set(P[k].h, { opacity: 0 }); FX.prepDraw(P[k].g); gsap.set(P[k].g, { strokeDashoffset: FX.len(P[k].g) }); });
    gsap.set(P.p3.c, { opacity: 0 });
    const cards = qa(sl, '.ro');
    cards.forEach((c, i) => {
      const at = 1.0 + i * .34, k = c.dataset.p, left = i < 3;
      tl.from(c, { opacity: 0, x: left ? -90 : 90, duration: 1, ease: E }, at);
      if (k === 'p3') {
        tl.to(P.p3.c, { opacity: 1, duration: .1 }, at + .2);
        tl.add(FX.travel(P.p3.a, P.p3.c, { duration: .45, ease: 'power1.in' }), at + .2);
        tl.add(FX.travel(P.p3.b, P.p3.c, { duration: .5, ease: 'power1.out' }), at + .65);
        tl.to(P.p3.c, { opacity: 0, duration: .25 }, at + 1.15);
        tl.fromTo(ng.sq, { scale: 1 }, { scale: 1.12, transformOrigin: '50% 50%', duration: .3, yoyo: true, repeat: 1 }, at + .55);
      } else {
        const g = P[k].g;
        if (k === 'p5') { tl.set(g, { strokeDasharray: '10 10', strokeDashoffset: 0, opacity: 0 }, at); tl.to(g, { opacity: 1, duration: .6 }, at + .2); }
        else tl.to(g, { strokeDashoffset: 0, duration: .65, ease: 'power2.inOut' }, at + .2);
        tl.to(P[k].h, { opacity: 1, duration: .25 }, at + .75);
      }
    });
    tl.add(snd('shimmer', { gain: .02, len: 2.6 }), 3.3);
    tl.from(q(sl, '.msg'), { opacity: 0, y: 24, duration: 1.1, ease: P3 }, 3.2);
    tl.fromTo(q(sl, '.msg .sh'), { backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0', duration: 1.9, ease: 'power2.inOut' }, 3.4);
    return { tl, steps: [] };
  };

  /* ---------------- 20 recommendations ---------------- */
  build.s20 = (sl) => {
    const tl = gsap.timeline(); titleIn(sl, tl, .05);
    tl.from(qa(sl, '.r'), { opacity: 0, rotationX: -96, duration: 1.2, ease: E, stagger: .14 }, .35);
    tl.from(qa(sl, '.r .hd b'), { scale: 0, rotation: -120, duration: .7, ease: 'back.out(2)', stagger: .14 }, .6);
    tl.from(qa(sl, '.bx'), { opacity: 0, x: 44, duration: .9, ease: P3, stagger: .15 }, .8);
    tl.from(qa(sl, '.bx li'), { opacity: 0, x: 16, duration: .6, ease: P3, stagger: .06 }, 1.1);
    return { tl, steps: [] };
  };

  /* ---------------- 21-23 references ---------------- */
  function refs(sl) {
    const tl = gsap.timeline();
    const ph = q(sl, '.pan .ph');
    if (ph) tl.fromTo(ph, { opacity: 0, scale: 1.12 }, { opacity: 1, scale: 1, duration: 2.2, ease: E }, 0);
    tl.from(q(sl, 'h2'), { opacity: 0, x: -30, duration: 1, ease: E }, .1);
    tl.from(q(sl, 'h2 span'), { opacity: 0, x: -20, duration: .9, ease: E }, .3);
    tl.from(q(sl, '.ds'), { opacity: 0, y: 14, duration: .8, ease: P3 }, .45);
    tl.from(qa(sl, 'li'), { opacity: 0, y: 16, duration: .7, ease: P3, stagger: .07 }, .35);
    return { tl, steps: [] };
  }
  build.s21 = refs; build.s22 = refs; build.s23 = refs;

  return { init, build, titleIn };
})();
