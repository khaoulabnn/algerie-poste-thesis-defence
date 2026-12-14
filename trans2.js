/* Cinematic full-screen transitions (v2). Each covers the screen with a moving object or light,
   then reveals the next scene. Same contract as trans.js: run(c) -> {intro, done, swap}. */
(function (T) {
  const { div, svgLayer, card, Z, snd, CC, PEARL, E, IO } = T._h;
  const NAVY = 'radial-gradient(1100px 820px at 70% 30%,#173a7c 0%,rgba(23,58,124,0) 65%),linear-gradient(160deg,#0b2154 0%,#050f28 100%)';
  const PHOTO = (src, a1, a2) => `linear-gradient(180deg,rgba(6,19,47,${a1}),rgba(6,19,47,${a2})),url(${src})`;

  /* ---------- dolly: the camera tracks sideways, layers move at different speeds, a beam of light marks the cut ---------- */
  T.dolly = {
    run(c) {
      const { tl, from, to, lite } = c; Z(from, to, 1, 2);
      const fb = from.querySelector('.bg'), tb = to.querySelector('.bg');
      const D = lite ? .9 : 1.2, TX = 320;
      const beam = div('left:0;top:-60px;width:4px;height:1200px;background:linear-gradient(180deg,rgba(255,255,255,0),#fff 20%,#fff 80%,rgba(255,255,255,0));box-shadow:0 0 26px 8px rgba(47,107,255,.45),0 0 90px 34px rgba(233,210,156,.28);transform:skewX(-8deg)');
      const st = { b: 1960 };
      const clip = () => {
        const tx = gsap.getProperty(to, 'x') || 0;
        to.style.clipPath = `inset(0 0 0 ${Math.max(0, st.b - tx).toFixed(1)}px)`;
        beam.style.left = st.b.toFixed(1) + 'px';
      };
      tl.add(clip, 0);
      tl.to(st, { b: -40, duration: D, ease: 'power3.inOut', onUpdate: clip }, 0);
      tl.fromTo(to, { x: TX }, { x: 0, duration: D + .35, ease: 'expo.out' }, .12);
      if (tb) tl.fromTo(tb, { x: -TX * .7 }, { x: 0, duration: D + .35, ease: 'expo.out' }, .12);
      tl.to(from, { x: -TX, duration: D, ease: 'power3.inOut' }, 0);
      if (fb) tl.to(fb, { x: TX * .7, duration: D, ease: 'power3.inOut' }, 0);
      tl.to(from, { opacity: .35, duration: D, ease: 'power2.in' }, 0);
      tl.to(beam, { opacity: 0, duration: .25 }, D - .1);
      tl.add(snd('whoosh', { dur: .9, from: 300, to: 1600, gain: .045, q: .8 }), .05);
      return { intro: .55, done: D + .5, swap: .5 };
    }
  };

  /* ---------- glass: sheets of silver-blue glass with champagne edges sweep across the camera ---------- */
  T.glass = {
    run(c) {
      const { tl, from, to, lite } = c; Z(from, to, 1, 2);
      const bf = lite ? '' : 'backdrop-filter:blur(18px) saturate(1.35) brightness(1.04);-webkit-backdrop-filter:blur(18px) saturate(1.35) brightness(1.04);';
      const pane = (w, extra) => div(`left:0;top:-80px;width:${w}px;height:1240px;transform:skewX(-14deg);${bf}
        background:linear-gradient(100deg,rgba(255,255,255,.42) 0%,rgba(214,226,246,.22) 38%,rgba(255,255,255,.10) 62%,rgba(190,206,236,.28) 100%);
        border-left:2px solid rgba(233,210,156,.95);border-right:2px solid rgba(233,210,156,.75);
        box-shadow:inset 0 0 60px rgba(255,255,255,.35),-12px 0 40px rgba(201,164,94,.18),12px 0 40px rgba(47,107,255,.14);${extra || ''}`);
      const main = pane(980), p2 = pane(300, 'opacity:.9'), p3 = pane(150, 'opacity:.8');
      const glint = div('left:0;top:-80px;width:60px;height:1240px;transform:skewX(-14deg);background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.75),rgba(255,255,255,0));mix-blend-mode:screen');
      const D = lite ? 1.1 : 1.45;
      const st = { x: -1250 };
      const upd = () => {
        const x = st.x;
        main.style.transform = `translateX(${x}px) skewX(-14deg)`;
        p2.style.transform = `translateX(${x * 1.18 + 520}px) skewX(-14deg)`;
        p3.style.transform = `translateX(${x * .82 - 260}px) skewX(-14deg)`;
        glint.style.transform = `translateX(${x + 640}px) skewX(-14deg)`;
        const edge = Math.min(1920, Math.max(0, x + 490));
        to.style.clipPath = `inset(0 ${(1920 - edge).toFixed(1)}px 0 0)`;
      };
      upd();
      tl.to(st, { x: 2300, duration: D, ease: 'power2.inOut', onUpdate: upd }, 0);
      tl.fromTo(to, { scale: 1.035 }, { scale: 1, duration: D + .4, ease: 'expo.out', transformOrigin: '30% 50%' }, .1);
      tl.to(from, { scale: .985, duration: D, ease: 'power2.inOut', transformOrigin: '70% 50%' }, 0);
      tl.add(snd('glass'), .25);
      return { intro: D * .32, done: D + .15, swap: D * .5 };
    }
  };

  /* ---------- pixel: a data grid blooms from one point, covers the screen, and dissolves into the next scene ---------- */
  T.pixel = {
    run(c) {
      const { tl, from, to, fi } = c; Z(from, to, 1, 2);
      const C = 16, R = 9, S = 120;
      const wrap = div('left:0;top:0;width:1920px;height:1080px');
      const tiles = [];
      for (let r = 0; r < R; r++) for (let k = 0; k < C; k++) {
        const t = document.createElement('i');
        const hv = Math.abs(Math.sin((r + 1) * 12.9898 + (k + 1) * 78.233 + fi * 3.1) * 43758.5453) % 1;
        const gold = hv < .045;
        t.dataset.g = gold ? 1 : 0;
        t.style.cssText = `position:absolute;left:${k * S}px;top:${r * S}px;width:${S + 1}px;height:${S + 1}px;background:${gold ? '#9c7d45' : '#0b2154'};box-shadow:inset 0 0 0 1px rgba(127,170,255,.22),inset 0 0 26px rgba(47,107,255,.10);transform:scale(0);border-radius:6px`;
        wrap.appendChild(t); tiles.push(t);
      }
      const origin = [[3, 6], [12, 2], [8, 4]][fi % 3];
      gsap.set(to, { opacity: 0 });
      tl.to(tiles, { scale: 1, borderRadius: 0, duration: .45, ease: 'power2.out', stagger: { grid: [R, C], from: [origin[1], origin[0]], each: .028 } }, 0);
      tl.fromTo(tiles, { backgroundColor: '#3d7bff' }, { backgroundColor: (i, t) => t.dataset.g === '1' ? '#9c7d45' : '#0b2154', duration: .35, stagger: { grid: [R, C], from: [origin[1], origin[0]], each: .028 } }, .08);
      const cov = .45 + .028 * 18;
      tl.set(to, { opacity: 1 }, cov);
      tl.set(from, { opacity: 0 }, cov);
      tl.to(tiles, { scale: 0, borderRadius: 30, duration: .5, ease: 'power2.in', stagger: { grid: [R, C], from: [C - 1 - origin[1], R - 1 - origin[0]], each: .026 } }, cov + .08);
      tl.fromTo(to, { scale: 1.04 }, { scale: 1, duration: 1.2, ease: 'expo.out' }, cov);
      tl.add(snd('digital'), .05);
      return { intro: cov + .2, done: cov + .5 + .026 * 18 + .1, swap: cov };
    }
  };

  /* ---------- ribbon: wide silk ribbons of navy with champagne edges unroll across the screen ---------- */
  T.ribbon = {
    run(c) {
      const { tl, from, to, fi } = c; Z(from, to, 1, 2);
      const s = svgLayer();
      const W = 390, ys = [-70, 165, 400, 635, 870, 1105];
      const cols = ['#0b2154', '#13306c', '#0d2452', '#1b408c', '#0a1d47', '#13306c'];
      const ph = fi * .7;
      const paths = [];
      ys.forEach((y0, k) => {
        let d = '';
        for (let i = 0; i <= 48; i++) {
          const x = -420 + i / 48 * 2760, y = y0 + Math.sin(x / 2400 * Math.PI * 2 + ph) * 130 + Math.sin(x / 900 + k) * 18;
          d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
        }
        const edge = FX.el('path', { d, fill: 'none', stroke: '#d9bc7c', 'stroke-width': W + 7, 'stroke-linecap': 'butt' }, s);
        const body = FX.el('path', { d, fill: 'none', stroke: cols[k], 'stroke-width': W, 'stroke-linecap': 'butt' }, s);
        const sheen = FX.el('path', { d, fill: 'none', stroke: 'rgba(200,215,245,.16)', 'stroke-width': 40, 'stroke-linecap': 'butt', transform: `translate(0 ${-W * .22})` }, s);
        paths.push([edge, body, sheen]);
      });
      const L = paths[0][1].getTotalLength() + 40;
      paths.flat().forEach(p => { p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = L; });
      gsap.set(to, { opacity: 0 });
      paths.forEach((g, k) => tl.to(g, { strokeDashoffset: 0, duration: .9, ease: 'power3.inOut' }, k * .07));
      const cov = .9 + 5 * .07;
      tl.set(to, { opacity: 1 }, cov);
      tl.set(from, { opacity: 0 }, cov);
      paths.forEach((g, k) => tl.to(g, { strokeDashoffset: -L, duration: .9, ease: 'power3.inOut' }, cov + .1 + k * .07));
      tl.fromTo(to, { x: 60 }, { x: 0, duration: 1.4, ease: 'expo.out' }, cov + .1);
      tl.add(snd('whoosh', { dur: 1.1, from: 160, to: 900, gain: .06, q: .6 }), 0);
      tl.add(snd('whoosh', { dur: 1, from: 900, to: 2400, gain: .04, q: .7 }), cov + .1);
      return { intro: cov + .35, done: cov + 1.1 + 5 * .07, swap: cov };
    }
  };

  /* ---------- B. network route (Chapter 3): a golden route links the nodes, one node opens to fill the screen ---------- */
  T.route = {
    arrives: 'route',
    run(c) {
      const { tl, from, to, lite } = c; Z(from, to, 1, 2);
      const veil = div(`left:0;top:0;width:1920px;height:1080px;background:${PEARL};opacity:0`);
      const ex = { x: 1420, y: 700 };
      const cover = div(`left:0;top:0;width:1920px;height:1080px;background:${PHOTO('arches.jpg', .86, .93)};background-size:cover;background-position:50% 40%;clip-path:circle(0px at ${ex.x}px ${ex.y}px)`);
      const s = svgLayer();
      const D = 'M-120 905 C 260 900, 420 560, 760 610 S 1240 905, 1560 715 S 1880 520, 2060 545';
      const gold = FX.el('path', { d: D, fill: 'none', stroke: '#c9a45e', 'stroke-width': 3.4, 'stroke-linecap': 'round' }, s);
      const L = FX.prepDraw(gold);
      // the network the route runs through
      const nodeAt = p => gold.getPointAtLength(p * L);
      const ps = [.08, .19, .3, .41, .52, .63, .74, .86];
      FX.reseed(41);
      const net = FX.el('g', { opacity: 0 }, s);
      const ON = ps.map(p => nodeAt(p));
      const OFF = ON.map(n => ({ x: n.x + (FX.rnd() - .5) * 260, y: n.y - 120 - FX.rnd() * 240 }));
      ON.forEach((n, i) => {
        FX.el('line', { x1: n.x, y1: n.y, x2: OFF[i].x, y2: OFF[i].y, stroke: '#9fb0cf', 'stroke-width': 1.2 }, net);
        if (i) FX.el('line', { x1: OFF[i - 1].x, y1: OFF[i - 1].y, x2: OFF[i].x, y2: OFF[i].y, stroke: '#9fb0cf', 'stroke-width': 1, opacity: .7 }, net);
        FX.el('circle', { cx: OFF[i].x, cy: OFF[i].y, r: 4, fill: '#fff', stroke: '#7f95bd', 'stroke-width': 1.4 }, net);
      });
      const nodes = ON.map(n => {
        const g = FX.el('g', { transform: `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})` }, s);
        FX.el('circle', { r: 22, fill: 'rgba(233,210,156,.25)', class: 'h' }, g);
        FX.el('circle', { r: 9, fill: '#ffffff', stroke: '#0d2452', 'stroke-width': 2.4, class: 'c' }, g);
        return g;
      });
      FX.ensureGlow();
      const head = FX.el('g', { opacity: 0 }, s);
      FX.el('circle', { r: 30, fill: 'url(#cometGlow)' }, head);
      FX.el('circle', { r: 7, fill: '#fffaf0' }, head);
      const ring = FX.el('circle', { cx: ex.x, cy: ex.y, r: 10, fill: 'none', stroke: '#e9d29c', 'stroke-width': 3, opacity: 0 }, s);
      const st = { p: 0 };
      const place = () => {
        const pt = gold.getPointAtLength(st.p * L);
        head.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
        gold.style.strokeDashoffset = L * (1 - st.p);
      };
      place();
      const run = lite ? 1.3 : 1.7;
      tl.to(veil, { opacity: .96, duration: .55, ease: 'power2.inOut' }, 0);
      tl.to(net, { opacity: .8, duration: .6 }, .2);
      tl.from(nodes, { scale: 0, transformOrigin: '50% 50%', duration: .5, ease: 'back.out(2.5)', stagger: .05 }, .2);
      tl.set(head, { opacity: 1 }, .35);
      tl.to(st, { p: 1, duration: run, ease: 'power1.inOut', onUpdate: place }, .35);
      ps.forEach((p, i) => {
        const at = .35 + run * (p < .5 ? Math.sqrt(p / 2) : 1 - Math.sqrt((1 - p) / 2));
        tl.to(nodes[i].querySelector('.c'), { attr: { fill: '#e9d29c', r: 11 }, duration: .25, ease: 'power2.out' }, at);
        tl.fromTo(nodes[i].querySelector('.h'), { attr: { r: 14 } }, { attr: { r: 40 }, opacity: 0, duration: .7, ease: 'power2.out' }, at);
        tl.add(snd('blip', { f: 700 + i * 90, gain: .012 }), at);
      });
      // node bursts open to fill the screen with the chapter scene
      const tb = .35 + run + .05;
      tl.set(ring, { opacity: 1 }, tb);
      tl.to(ring, { attr: { r: 1400 }, opacity: 0, duration: 1.1, ease: 'power2.out' }, tb);
      tl.to(cover, { clipPath: `circle(2300px at ${ex.x}px ${ex.y}px)`, duration: 1.0, ease: 'power3.in' }, tb);
      tl.to(net, { opacity: 0, duration: .5 }, tb + .3);
      tl.to(gold, { opacity: .3, duration: .5 }, tb + .6);
      tl.to(gold, { opacity: 1, duration: .4 }, tb + 2.0);
      tl.to(nodes, { opacity: 0, duration: .4 }, tb + .5);
      tl.to(head, { opacity: 0, duration: .3 }, tb + .5);
      tl.add(snd('swell', { gain: .05 }), tb);
      card(tl, tb + .75, 3, { dk: true, out: tb + 2.15 });
      // the route becomes the research-design line (330 -> 1590 at y 430)
      const N = 90, A = [], B = [];
      for (let i = 0; i <= N; i++) { const p = gold.getPointAtLength(i / N * L); A.push([p.x, p.y]); B.push([330 + (1590 - 330) * i / N, 430]); }
      const rg = to.querySelector('.rgold');
      gsap.set(rg, { opacity: 0 });
      const m = { t: 0 };
      const mor = () => {
        let d = '';
        for (let i = 0; i <= N; i++) { const x = A[i][0] + (B[i][0] - A[i][0]) * m.t, y = A[i][1] + (B[i][1] - A[i][1]) * m.t; d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
        gold.setAttribute('d', d);
      };
      const t2 = tb + 2.3;
      tl.add(() => { gold.style.strokeDasharray = 'none'; gold.style.strokeDashoffset = 0; }, t2);
      tl.set(veil, { opacity: 0 }, t2 - .1);
      tl.fromTo(to, { opacity: 0 }, { opacity: 1, duration: .05 }, t2 - .1);
      tl.to(cover, { clipPath: `circle(0px at 960px 430px)`, duration: 1.0, ease: 'power3.inOut' }, t2);
      tl.to(m, { t: 1, duration: 1, ease: IO, onUpdate: mor }, t2);
      tl.to(gold, { attr: { 'stroke-width': 3 }, duration: 1 }, t2);
      tl.set(rg, { opacity: 1 }, t2 + 1);
      tl.set(gold, { opacity: 0 }, t2 + 1.02);
      tl.add(snd('tick'), t2 + 1);
      return { intro: t2 + .95, done: t2 + 1.1, swap: t2 };
    }
  };

  /* ---------- A. digital light wave (Chapter 2) ---------- */
  T.wave = {
    gl: true,
    run(c) {
      const { tl, from, to } = c; Z(from, to, 1, 2);
      gsap.set(to, { opacity: 0 });
      if (!c.gl) return domWave(c, 2);
      const w = GL.wave(tl, .02, { inD: 1.3, hold: 1.55, outD: 1.25 });
      tl.add(() => DECK.glShow(true), .03);
      tl.to(from, { scale: 1.07, duration: 1.35, ease: 'power2.in', transformOrigin: '18% 85%' }, 0);
      tl.set(to, { opacity: 1 }, w.cover);
      tl.set(from, { opacity: 0 }, w.cover);
      card(tl, w.cover + .05, 2, { dk: true, out: w.reveal - .3 });
      tl.fromTo(to, { scale: 1.05 }, { scale: 1, duration: 1.6, ease: 'expo.out', transformOrigin: '80% 20%' }, w.reveal);
      tl.add(() => DECK.glShow(false), w.end + .02);
      tl.add(snd('swell', { gain: .06 }), 0);
      tl.add(snd('shimmer', { gain: .016, len: 1.8 }), w.cover);
      return { intro: w.reveal + .3, done: w.end + .1, swap: w.reveal };
    }
  };
  /* fallback without WebGL: a navy disc with a gold rim grows from the corner */
  function domWave(c, ch) {
    const { tl, from, to } = c;
    const o = { x: -200, y: 1300 };
    const disc = div(`left:0;top:0;width:1920px;height:1080px;background:${NAVY};clip-path:circle(0px at ${o.x}px ${o.y}px)`);
    const s = svgLayer();
    const rim = FX.el('circle', { cx: o.x, cy: o.y, r: 0, fill: 'none', stroke: '#e9d29c', 'stroke-width': 5 }, s);
    tl.to(disc, { clipPath: `circle(2500px at ${o.x}px ${o.y}px)`, duration: 1.2, ease: 'power2.in' }, 0);
    tl.to(rim, { attr: { r: 2500 }, duration: 1.2, ease: 'power2.in' }, 0);
    tl.set(to, { opacity: 1 }, 1.15);
    card(tl, 1.15, ch, { dk: true, out: 2.25 });
    tl.set(disc, { clipPath: 'none' }, 2.84);
    tl.fromTo(disc, { opacity: 1 }, { opacity: 0, duration: .8, ease: 'power2.inOut' }, 2.85);
    tl.to(rim, { opacity: 0, duration: .3 }, 1.2);
    tl.add(snd('swell', { gain: .05 }), 0);
    return { intro: 2.95, done: 3.7, swap: 2.85 };
  }

  /* ---------- E. network zoom (Chapter 5): the camera flies through a 3D network of points ---------- */
  T.zoom = {
    gl: true,
    run(c) {
      const { tl, from, to } = c; Z(from, to, 1, 2);
      gsap.set(to, { opacity: 0 });
      if (!c.gl) return domWave(c, 5);
      const z = GL.zoom(tl, .02, { dur: 3.7 });
      tl.add(() => DECK.glShow(true), .03);
      tl.to(from, { scale: 1.3, opacity: 0, duration: 1.15, ease: 'power2.in', transformOrigin: '50% 50%' }, 0);
      card(tl, 1.1, 5, { dk: true, out: z.flash - .85 });
      tl.set(to, { opacity: 1 }, z.flash - .05);
      tl.add(() => DECK.glShow(false, true), z.flash);
      tl.fromTo(to, { scale: 1.1 }, { scale: 1, duration: 1.5, ease: 'expo.out' }, z.flash - .05);
      tl.add(snd('swell', { gain: .05, len: 3 }), 0);
      tl.add(snd('shimmer', { gain: .018, len: 1.6 }), z.flash - .3);
      return { intro: z.flash + .25, done: z.end + .1, swap: z.flash };
    }
  };

  /* ---------- prism (References): glass slats close into the Grande Poste, then open onto the list ---------- */
  T.prism = {
    run(c) {
      const { tl, from, to, lite } = c; Z(from, to, 1, 2);
      const n = 8, w = 1920 / n;
      const wrap = div('left:0;top:0;width:1920px;height:1080px;perspective:2200px');
      const slats = [];
      for (let k = 0; k < n; k++) {
        const sl = document.createElement('i');
        sl.style.cssText = `position:absolute;left:${k * w}px;top:0;width:${w + 1}px;height:1080px;transform-origin:0 50%;transform:rotateY(-92deg);backface-visibility:hidden;
          background:linear-gradient(90deg,rgba(255,255,255,.07),rgba(255,255,255,0) 22%,rgba(255,255,255,0) 86%,rgba(233,210,156,.12)),${PHOTO('grande-poste.jpg', .72, .9)};
          background-size:100% 100%,100% 100%,auto 1080px;background-position:0 0,0 0,${-k * w - 180}px 0;border-right:1px solid rgba(233,210,156,.38);box-shadow:inset 0 0 40px rgba(127,170,255,.08)`;
        wrap.appendChild(sl); slats.push(sl);
      }
      gsap.set(to, { opacity: 0 });
      tl.to(slats, { rotationY: 0, duration: lite ? .6 : .85, ease: 'power3.out', stagger: .06 }, 0);
      tl.to(from, { scale: .96, opacity: .4, duration: .9, ease: 'power2.in' }, 0);
      const cov = .85 + .06 * (n - 1);
      tl.set(to, { opacity: 1 }, cov);
      tl.set(from, { opacity: 0 }, cov);
      card(tl, cov - .2, 6, { dk: true, out: cov + 1.15 });
      tl.set(slats, { transformOrigin: '100% 50%' }, cov + 1.3);
      tl.to(slats, { rotationY: 92, duration: lite ? .6 : .8, ease: 'power3.in', stagger: .055 }, cov + 1.3);
      tl.fromTo(to, { scale: 1.04 }, { scale: 1, duration: 1.4, ease: 'expo.out' }, cov + 1.4);
      tl.add(snd('glass'), .1);
      tl.add(snd('glass'), cov + 1.3);
      return { intro: cov + 1.45, done: cov + 1.3 + .8 + .055 * (n - 1) + .05, swap: cov + 1.3 };
    }
  };
})(window.TRANS);
