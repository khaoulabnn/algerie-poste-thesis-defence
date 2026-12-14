/* Transitions. Each run(c) adds tweens to c.tl and returns {intro, done, swap}:
   intro = when the incoming slide's own choreography starts, swap = when the chrome changes,
   done = when the outgoing slide can be hidden and the overlay cleared. */
window.TRANS = (function () {
  const E = 'expo.out', IO = 'power3.inOut';
  const FXL = () => document.getElementById('fx');
  const CC = () => document.getElementById('chapcard');
  const snd = (n, o) => () => SFX.play(n, o);
  function div(css, parent, cls) {
    const d = document.createElement('div');
    if (cls) d.className = cls;
    d.style.cssText = css || '';
    (parent || FXL()).appendChild(d);
    return d;
  }
  function svgLayer() {
    const s = FX.el('svg', { viewBox: '0 0 1920 1080', width: 1920, height: 1080 });
    s.style.cssText = 'left:0;top:0;overflow:visible';
    FXL().appendChild(s);
    return s;
  }
  const Z = (from, to, fz, tz) => { from.style.zIndex = fz; to.style.zIndex = tz; };
  const PEARL = 'radial-gradient(1050px 780px at 102% -8%,rgba(100,145,255,.19),rgba(100,145,255,0) 66%),radial-gradient(1500px 900px at 38% 36%,#fcfdff,rgba(252,253,255,0) 72%),linear-gradient(180deg,#f7f8fb,#e8ecf3)';
  const CH = {
    1: ['Chapter 1', 'Introduction'], 2: ['Chapter 2', 'Literature review'], 3: ['Chapter 3', 'Methodology'],
    4: ['Chapter 4', 'Data analysis'], 5: ['Chapter 5', 'Findings, conclusion and recommendations'], 6: ['', 'References']
  };

  /* chapter title card (DOM, crisp text) */
  function card(tl, at, ch, o) {
    o = o || {};
    const cc = CC(), K = cc.querySelector('.k .ln>span'), N = cc.querySelector('.n .ln>span'), Rr = cc.querySelector('.r'), B = cc.querySelector('.bgc');
    tl.add(() => {
      cc.className = 'on' + (o.dk ? ' dk' : '') + (o.pos ? ' ' + o.pos : '');
      K.textContent = CH[ch][0]; N.textContent = CH[ch][1];
      cc.querySelector('.k').style.display = CH[ch][0] ? '' : 'none';
      B.style.background = o.bg || 'transparent';
    }, at);
    if (o.instant) {
      tl.set([K, N], { yPercent: 0 }, at); tl.set(Rr, { scaleX: 1 }, at);
    } else {
      tl.fromTo(K, { yPercent: 115 }, { yPercent: 0, duration: .85, ease: E }, at + .02);
      tl.fromTo(N, { yPercent: 115 }, { yPercent: 0, duration: 1.05, ease: E }, at + .12);
      tl.fromTo(Rr, { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'expo.inOut' }, at + .25);
    }
    if (o.out != null) {
      tl.to([K, N], { yPercent: -115, duration: .6, ease: 'power3.in', stagger: .06 }, o.out);
      tl.to(Rr, { scaleX: 0, duration: .5, ease: 'power2.in' }, o.out);
    }
    return { K, N, Rr, B };
  }

  const T = {};

  /* within a chapter: a camera push through the page */
  T.depth = {
    run(c) {
      const { tl, from, to, lite, fi } = c; Z(from, to, 1, 2);
      const fo = ['50% 42%', '62% 55%', '40% 60%', '55% 35%', '45% 50%'][fi % 5];
      gsap.set([from, to], { transformOrigin: fo });
      tl.to(from, Object.assign({ scale: 1.07, opacity: 0, duration: .75, ease: 'power2.in' }, lite ? {} : { filter: 'blur(6px)' }), 0);
      tl.fromTo(to, Object.assign({ scale: .93, opacity: 0 }, lite ? {} : { filter: 'blur(10px)' }),
        Object.assign({ scale: 1, opacity: 1, duration: 1.1, ease: E }, lite ? {} : { filter: 'blur(0px)' }), .36);
      tl.add(snd('whoosh', { dur: .8, from: 220, to: 1300, gain: .06 }), .05);
      return { intro: .5, done: 1.5, swap: .4 };
    }
  };

  /* a fresh sheet slides over the desk */
  T.paper = {
    run(c) {
      const { tl, from, to, fi, lite } = c; Z(from, to, 1, 2);
      const up = fi % 3 === 1;
      const shade = div('position:absolute;inset:0;background:#0b1d45;opacity:0;pointer-events:none;z-index:60', from);
      c.junk.push(shade);
      const d = lite ? .8 : 1.15;
      if (up) {
        tl.fromTo(to, { yPercent: 100, rotation: -1.2, boxShadow: '0 -30px 80px rgba(5,15,40,.28)' }, { yPercent: 0, rotation: 0, boxShadow: '0 0 0 rgba(5,15,40,0)', duration: d, ease: 'expo.inOut' }, 0);
        tl.to(from, { yPercent: -16, duration: d, ease: 'expo.inOut' }, 0);
      } else {
        tl.fromTo(to, { xPercent: 100, rotation: 1.6, transformOrigin: '0% 100%', boxShadow: '-30px 0 80px rgba(5,15,40,.28)' }, { xPercent: 0, rotation: 0, boxShadow: '0 0 0 rgba(5,15,40,0)', duration: d, ease: 'expo.inOut' }, 0);
        tl.to(from, { xPercent: -20, duration: d, ease: 'expo.inOut' }, 0);
      }
      tl.to(shade, { opacity: .28, duration: d, ease: 'power2.in' }, 0);
      tl.add(snd('paper'), .08);
      return { intro: d * .58, done: d + .05, swap: d * .5 };
    }
  };

  /* a beam of gold light wipes the next page in */
  T.goldWipe = {
    run(c) {
      const { tl, from, to, fi } = c; Z(from, to, 1, 2);
      const W = 1920, H = 1080, k = 480, mir = fi % 2 === 1;
      const L = Math.hypot(H, k), ang = Math.atan2(k, H) * 180 / Math.PI * (mir ? -1 : 1);
      const glow = div(`left:0;top:-200px;width:260px;height:1480px;margin-left:-130px;background:linear-gradient(90deg,rgba(233,210,156,0),rgba(233,210,156,.22),rgba(233,210,156,0));transform-origin:50% 0`);
      const sil = div(`left:0;top:0;width:1.5px;height:${L}px;transform-origin:50% 0;background:linear-gradient(#c8d2e6,#e8ecf5,#c8d2e6);opacity:.8`);
      const line = div(`left:0;top:0;width:3px;height:${L}px;margin-left:-1.5px;transform-origin:50% 0;background:linear-gradient(#e9d29c,#fff4d6 50%,#c9a45e);box-shadow:0 0 16px 3px rgba(233,210,156,.6)`);
      const st = { p: 0 };
      const upd = () => {
        const top = st.p * (W + k), bot = top - k;
        const tx = mir ? W - top : top, bx = mir ? W - bot : bot;
        to.style.clipPath = mir ? `polygon(${W}px 0, ${tx}px 0, ${bx}px ${H}px, ${W}px ${H}px)` : `polygon(0 0, ${tx}px 0, ${bx}px ${H}px, 0 ${H}px)`;
        line.style.transform = `translate(${tx}px,0) rotate(${ang}deg)`;
        sil.style.transform = `translate(${tx + (mir ? 26 : -26)}px,0) rotate(${ang}deg)`;
        glow.style.transform = `translate(${tx}px,0) rotate(${ang}deg)`;
      };
      upd();
      tl.to(st, { p: 1, duration: 1.3, ease: 'power3.inOut', onUpdate: upd }, 0);
      tl.to(from, { x: mir ? 60 : -60, duration: 1.3, ease: 'power3.inOut' }, 0);
      tl.fromTo(to, { x: mir ? -40 : 40 }, { x: 0, duration: 1.3, ease: 'power3.inOut' }, 0);
      tl.to([line, sil, glow], { opacity: 0, duration: .25 }, 1.2);
      tl.add(() => { to.style.clipPath = ''; }, 1.32);
      tl.add(snd('glass'), .15);
      return { intro: .55, done: 1.35, swap: .6 };
    }
  };

  /* Chapter 2: a postmark is struck on the page; the next page opens from the cancel */
  T.stamp = {
    run(c) {
      const { tl, from, to, lite } = c; Z(from, to, 1, 2);
      const cx = 760, cy = 540, R = 270, INK = '#0d2452';
      const s = svgLayer();
      const defs = FX.el('defs', null, s);
      const f = FX.el('filter', { id: 'inkF', x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
      FX.el('feTurbulence', { type: 'fractalNoise', baseFrequency: '.9', numOctaves: 2, seed: 4, result: 'n' }, f);
      FX.el('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 3.2 }, f);
      FX.el('path', { id: 'pmText', d: `M${cx} ${cy} m-${R - 30} 0 a${R - 30} ${R - 30} 0 1 1 ${2 * (R - 30)} 0 a${R - 30} ${R - 30} 0 1 1 -${2 * (R - 30)} 0` }, defs);
      const g = FX.el('g', { filter: lite ? '' : 'url(#inkF)', opacity: 0 }, s);
      const pm = FX.el('g', null, g);
      FX.el('circle', { cx, cy, r: R, fill: 'rgba(247,245,240,.82)', stroke: INK, 'stroke-width': 6 }, pm);
      FX.el('circle', { cx, cy, r: R - 58, fill: 'none', stroke: INK, 'stroke-width': 2 }, pm);
      FX.el('circle', { cx, cy, r: R - 14, fill: 'none', stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '2 6' }, pm);
      const tx = FX.el('text', { fill: INK, 'font-family': 'Inter, sans-serif', 'font-weight': 600, 'font-size': 25, 'letter-spacing': 5.2 }, pm);
      const tp = FX.el('textPath', { href: '#pmText', startOffset: '0' }, tx);
      tp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#pmText');
      tp.textContent = 'CHAPTER 2 · LITERATURE REVIEW · CHAPTER 2 · LITERATURE REVIEW · ';
      const k = FX.el('text', { x: cx, y: cy - 56, 'text-anchor': 'middle', fill: '#7a5b1d', 'font-family': 'Inter, sans-serif', 'font-weight': 600, 'font-size': 28, 'letter-spacing': 2 }, pm); k.textContent = 'Chapter 2';
      const n1 = FX.el('text', { x: cx, y: cy + 16, 'text-anchor': 'middle', fill: INK, 'font-family': 'Newsreader, Georgia, serif', 'font-weight': 500, 'font-size': 62 }, pm); n1.textContent = 'Literature';
      const n2 = FX.el('text', { x: cx, y: cy + 82, 'text-anchor': 'middle', fill: INK, 'font-family': 'Newsreader, Georgia, serif', 'font-weight': 500, 'font-size': 62 }, pm); n2.textContent = 'review';
      FX.el('path', { d: `M${cx - 70} ${cy - 30} L${cx + 70} ${cy - 30}`, stroke: '#c9a45e', 'stroke-width': 2 }, pm);
      const wv = [];
      for (let i = 0; i < 5; i++) {
        const y = cy - 104 + i * 52;
        let d = `M${cx + R + 30} ${y}`;
        for (let x = cx + R + 30; x < 1840; x += 60) d += ` q15 -14 30 0 t30 0`;
        wv.push(FX.el('path', { d, fill: 'none', stroke: INK, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, g));
      }
      wv.forEach(p => FX.prepDraw(p));
      // the reveal ring
      const ring = FX.el('circle', { cx, cy, r: 0, fill: 'none', stroke: '#e9d29c', 'stroke-width': 3, opacity: 0 }, s);
      // strike
      tl.set(g, { opacity: 1 }, .05);
      tl.fromTo(pm, { scale: 1.9, rotation: -16, opacity: 0, svgOrigin: `${cx} ${cy}` }, { scale: 1, rotation: -5, opacity: 1, svgOrigin: `${cx} ${cy}`, duration: .42, ease: 'power4.in' }, .05);
      tl.add(snd('thump', { f: 130, gain: .5 }), .45);
      tl.fromTo(from, { x: 0, y: 0 }, { keyframes: [{ x: -5, y: 3, duration: .05 }, { x: 4, y: -2, duration: .05 }, { x: -2, y: 1, duration: .05 }, { x: 0, y: 0, duration: .08 }] }, .47);
      wv.forEach((p, i) => tl.to(p, { strokeDashoffset: 0, duration: .55, ease: 'power2.out' }, .47 + i * .04));
      tl.to(from.querySelectorAll('.title, .prob, .rq, .abbr'), { opacity: .35, duration: .4 }, .47);
      // open the next page from the cancel
      const st = { r: 0 };
      const upd = () => { to.style.clipPath = `circle(${st.r}px at ${cx}px ${cy}px)`; ring.setAttribute('r', st.r); };
      upd();
      tl.set(ring, { opacity: 1 }, 1.55);
      tl.to(st, { r: 2300, duration: 1.25, ease: 'power3.inOut', onUpdate: upd }, 1.55);
      tl.to(g, { opacity: 0, scale: 1.06, svgOrigin: `${cx} ${cy}`, duration: .55, ease: 'power2.in' }, 1.6);
      tl.to(ring, { opacity: 0, duration: .4 }, 2.4);
      tl.add(() => { to.style.clipPath = ''; }, 2.82);
      tl.add(snd('whoosh', { dur: 1, from: 200, to: 1600, gain: .07 }), 1.55);
      return { intro: 2.05, done: 2.85, swap: 1.7 };
    }
  };

  /* Chapter 3: a letter travels the golden route, which settles into the research-design line */
  T.route = {
    arrives: 'route',
    run(c) {
      const { tl, from, to, lite } = c; Z(from, to, 1, 2);
      const veil = div('left:0;top:0;width:1920px;height:1080px;background:radial-gradient(1300px 900px at 8% -10%,#fffefb 0%,rgba(255,254,251,0) 60%),#f7f5f0;opacity:0');
      const s = svgLayer();
      const D = 'M-120 905 C 260 900, 420 560, 760 610 S 1240 905, 1560 715 S 1880 520, 2060 545';
      const dots = FX.el('path', { d: D, fill: 'none', stroke: '#aeb8c9', 'stroke-width': 2.4, 'stroke-dasharray': '1 11', 'stroke-linecap': 'round', opacity: 0 }, s);
      const gold = FX.el('path', { d: D, fill: 'none', stroke: '#c9a45e', 'stroke-width': 3.2, 'stroke-linecap': 'round' }, s);
      const env = FX.el('g', { opacity: 0 }, s);
      FX.el('rect', { x: -36, y: -24, width: 72, height: 48, rx: 5, fill: '#fffdf8', stroke: '#0d2452', 'stroke-width': 2.2 }, env);
      FX.el('path', { d: 'M-36 -22 L0 5 L36 -22', fill: 'none', stroke: '#0d2452', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, env);
      FX.el('path', { d: 'M-36 22 L-10 0 M36 22 L10 0', fill: 'none', stroke: '#c9d0dc', 'stroke-width': 1.6 }, env);
      FX.el('circle', { cx: 0, cy: 4, r: 6, fill: '#c9a45e' }, env);
      const L = FX.prepDraw(gold);
      // travelling envelope, oriented on the route
      const st = { p: 0 };
      const place = () => {
        const l = st.p * L, a = gold.getPointAtLength(Math.max(0, l - 2)), b = gold.getPointAtLength(Math.min(L, l + 2));
        const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        env.setAttribute('transform', `translate(${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}) rotate(${(ang * .6).toFixed(1)})`);
        gold.style.strokeDashoffset = L * (1 - st.p);
      };
      place();
      tl.to(veil, { opacity: .95, duration: .6, ease: 'power2.inOut' }, 0);
      tl.to(dots, { opacity: 1, duration: .5 }, .25);
      tl.set(env, { opacity: 1 }, .3);
      tl.to(st, { p: 1, duration: lite ? 1.4 : 1.9, ease: 'power1.inOut', onUpdate: place }, .3);
      tl.add(snd('whoosh', { dur: 1.6, from: 180, to: 900, gain: .06, q: .7 }), .35);
      card(tl, .55, 3, { pos: 'top', out: 2.15 });
      // morph the curve into the research-design line (330 -> 1590 at y 430)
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
      const t2 = lite ? 1.75 : 2.25;
      tl.add(() => { gold.style.strokeDasharray = 'none'; gold.style.strokeDashoffset = 0; }, t2);
      tl.to(m, { t: 1, duration: 1, ease: IO, onUpdate: mor }, t2);
      tl.to(dots, { opacity: 0, duration: .4 }, t2);
      tl.to(gold, { attr: { 'stroke-width': 3 }, duration: 1 }, t2);
      tl.fromTo(to, { opacity: 0 }, { opacity: 1, duration: .3 }, t2 - .1);
      tl.to(veil, { opacity: 0, duration: .8, ease: 'power2.inOut' }, t2 + .15);
      tl.set(rg, { opacity: 1 }, t2 + 1);
      tl.set(gold, { opacity: 0 }, t2 + 1.02);
      tl.add(snd('tick'), t2 + 1);
      return { intro: t2 + .95, done: t2 + 1.1, swap: t2 };
    }
  };

  /* Chapter 4: the letter becomes a digital signal and lands as the respondents' data */
  T.digital = {
    arrives: 'bars', gl: true,
    run(c) {
      const { tl, from, to, lite } = c; Z(from, to, 1, 2);
      const veil = div('left:0;top:0;width:1920px;height:1080px;opacity:0;background:radial-gradient(1100px 820px at 50% 40%,#173a7c 0%,rgba(23,58,124,0) 65%),linear-gradient(160deg,#0c2253 0%,#06132f 100%)');
      gsap.set(to, { opacity: 0 });
      tl.to(veil, { opacity: 1, duration: .7, ease: 'power2.inOut' }, 0);
      tl.to(from, { scale: .97, duration: .8, ease: 'power2.in', transformOrigin: '50% 50%' }, 0);
      tl.set(to, { opacity: 1 }, .75);
      if (!c.gl) {
        card(tl, .5, 4, { dk: true, out: 2.1 });
        tl.to(veil, { opacity: 0, duration: .8, ease: 'power2.inOut' }, 2.4);
        tl.add(snd('digital'), .6);
        return { intro: 2.45, done: 3.25, swap: 2.4 };
      }
      const bars = [...to.querySelectorAll('i.bar')];
      const targets = bars.map(b => DECK.rect(b)).filter(r => r.w > 0 && r.h > 0);
      gsap.set(bars, { opacity: 0 });
      tl.add(() => DECK.glShow(true), .2);
      const land = GL.digital(tl, .25, targets, DECK.lowPower());
      card(tl, 1.3, 4, { dk: true, pos: 'low', out: 2.8 });
      tl.to(veil, { opacity: 0, duration: .8, ease: 'power2.inOut' }, 3.0);
      tl.to(bars, { opacity: 1, duration: .45, ease: 'power1.out', stagger: .012 }, land - .1);
      tl.add(() => DECK.glShow(false), land + .62);
      return { intro: 3.05, done: land + .65, swap: 3.0 };
    }
  };

  /* Chapter 5: gold and silver lines open across the page and become the table rules */
  T.lines = {
    arrives: 'lines',
    run(c) {
      const { tl, from, to, lite } = c; Z(from, to, 1, 2);
      const fl = [...to.querySelectorAll('.fl')].map(l => DECK.rect(l));
      const ys = fl.map(r => r.y);
      const edges = [0, ...ys, 1080];
      const NAVY = 'linear-gradient(160deg,#0c2253 0%,#06132f 100%)';
      const bands = [];
      for (let i = 0; i < edges.length - 1; i++) {
        bands.push(div(`left:0;top:${edges[i]}px;width:1920px;height:${edges[i + 1] - edges[i] + 1}px;background:${NAVY};background-size:1920px 1080px;background-position:0 -${edges[i]}px;opacity:0;transform-origin:50% 0`));
      }
      const lines = fl.map((r, i) => div(`left:${r.x}px;top:${r.y}px;width:${r.w}px;height:2px;background:${i === 0 ? '#e9d29c' : '#c8d2e6'};box-shadow:0 0 14px 2px ${i === 0 ? 'rgba(233,210,156,.55)' : 'rgba(200,210,230,.35)'};transform:scaleX(0)`));
      gsap.set(to, { opacity: 0 });
      tl.to(bands, { opacity: 1, duration: .6, ease: 'power2.inOut' }, 0);
      tl.set(to, { opacity: 1 }, .65);
      card(tl, .4, 5, { dk: true, out: 1.85 });
      const t1 = 2.0;
      tl.to(lines, { scaleX: 1, duration: lite ? .6 : .9, ease: 'expo.inOut', stagger: { each: .07, from: 'start' } }, t1);
      tl.add(snd('shimmer', { gain: .018, len: 1.6 }), t1);
      const t2 = t1 + (lite ? .55 : .8);
      tl.to(bands, { scaleY: 0, duration: lite ? .5 : .85, ease: 'expo.inOut', stagger: .05 }, t2);
      tl.to(lines, { backgroundColor: (i) => i === 0 ? '#0b1d45' : '#d6dbe4', boxShadow: '0 0 0 0 rgba(0,0,0,0)', duration: .6, stagger: .03 }, t2 + .35);
      return { intro: t2 + .2, done: t2 + 1.2, swap: t2 };
    }
  };

  /* framework -> hypotheses: H labels fly from the model into the stamps */
  T.morphH = {
    arrives: 'morph', liteOK: false,
    run(c) {
      const { tl, from, to, lite } = c;
      if (lite) return T.depth.run(c);
      Z(from, to, 1, 2);
      FX.ensureGlow();
      const sq = DECK.rect(from.querySelector('.node[data-n="sq"]'));
      const ox = sq.x + sq.w / 2, oy = sq.y + sq.h / 2;
      const s = svgLayer();
      const ring = FX.el('circle', { cx: ox, cy: oy, r: 0, fill: 'none', stroke: '#e9d29c', 'stroke-width': 3 }, s);
      const st = { r: 0 };
      const upd = () => { to.style.clipPath = `circle(${st.r}px at ${ox}px ${oy}px)`; ring.setAttribute('r', st.r); };
      upd();
      tl.to(st, { r: 2300, duration: 1.25, ease: IO, onUpdate: upd }, .22);
      tl.to(ring, { opacity: 0, duration: .4 }, 1.1);
      tl.add(() => { to.style.clipPath = ''; }, 1.5);
      tl.to(from.querySelectorAll('.node, .diag, .title, .sub, .orn'), { opacity: 0, scale: .97, transformOrigin: '50% 50%', duration: .55, ease: 'power2.in' }, 0);
      const labels = [...from.querySelectorAll('[data-m]')];
      labels.forEach((l, i) => {
        const m = l.dataset.m, t = to.querySelector(`.st .h[data-m="${m}"]`);
        if (!t) return;
        const a = DECK.rect(l), b = DECK.rect(t);
        const cl = document.createElement('p'); cl.className = 'mh'; cl.textContent = m;
        cl.style.cssText = `left:${b.x}px;top:${b.y}px;height:${b.h}px`;
        FXL().appendChild(cl);
        const ann = l.classList.contains('ann');
        const sc = (ann ? 27 : 23) / 66;
        const sx = ann ? a.x : a.x + a.w / 2 - b.w * sc / 2, sy = a.y + a.h / 2 - b.h * sc / 2;
        gsap.set(l, { opacity: 0 }); gsap.set(t, { opacity: 0 });
        const at = .1 + i * .06, sw = t.closest('.sw');
        gsap.set(sw, { opacity: 0 });
        tl.to(sw, { opacity: 1, duration: .3, ease: 'power1.out' }, at + .9);
        tl.fromTo(cl, { x: sx - b.x, y: sy - b.y, scale: sc, transformOrigin: '0 0', color: '#e9d29c', textShadow: '0 0 18px rgba(233,210,156,.8)' },
          { x: 0, y: 0, scale: 1, color: '#7a5b1d', textShadow: '0 0 0 rgba(233,210,156,0)', duration: 1.1, ease: IO }, at);
        tl.set(t, { opacity: 1 }, at + 1.1);
        tl.set(cl, { opacity: 0 }, at + 1.11);
      });
      tl.add(snd('whoosh', { dur: 1.1, from: 400, to: 1800, gain: .06 }), .1);
      tl.add(snd('paper'), 1.1);
      return { intro: 1.05, done: 1.6, swap: .7 };
    }
  };

  /* mediation -> results: DTI, SQ and CS move to their places in the full model */
  T.morphNodes = {
    arrives: 'morph', liteOK: false,
    run(c) {
      const { tl, from, to, lite } = c;
      if (lite) return T.depth.run(c);
      Z(from, to, 1, 2);
      tl.to(from.querySelectorAll('.diag, .pl, .tbl, .sh, .mn, .title, .sub, .tok, .orn'), { opacity: 0, x: -28, duration: .5, ease: 'power2.in', stagger: .02 }, 0);
      tl.fromTo(to, { opacity: 0 }, { opacity: 1, duration: .55, ease: 'power1.out' }, .4);
      ['dti', 'sq', 'cs'].forEach((n, i) => {
        const a = from.querySelector(`.node[data-n="${n}"]`), b = to.querySelector(`.node[data-n="${n}"]`);
        const A = DECK.rect(a), B = DECK.rect(b);
        const box = document.createElement('div');
        box.className = b.className;
        box.style.cssText = `left:${A.x}px;top:${A.y}px;width:${A.w}px;height:${A.h}px;padding:0`;
        const l1 = document.createElement('div');
        l1.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center';
        l1.innerHTML = a.innerHTML; l1.querySelector('.t').style.font = '600 40px/1 var(--serif)';
        const l2 = document.createElement('div');
        l2.style.cssText = `position:absolute;left:0;top:0;width:${B.w}px;height:${B.h}px;padding:0 28px;display:flex;flex-direction:column;justify-content:center;opacity:0`;
        l2.innerHTML = b.innerHTML;
        box.appendChild(l1); box.appendChild(l2); FXL().appendChild(box);
        gsap.set(a, { opacity: 0 }); gsap.set(b, { opacity: 0 });
        const at = .08 + i * .07;
        tl.to(box, { left: B.x, top: B.y, width: B.w, height: B.h, duration: 1.15, ease: IO }, at);
        tl.to(l1, { opacity: 0, duration: .35 }, at + .15);
        tl.to(l2, { opacity: 1, duration: .45 }, at + .7);
        tl.set(b, { opacity: 1 }, at + 1.15);
        tl.set(box, { opacity: 0 }, at + 1.16);
      });
      tl.add(snd('whoosh', { dur: 1.1, from: 300, to: 1500, gain: .06 }), .08);
      return { intro: .95, done: 1.45, swap: .6 };
    }
  };

  /* Chapter 1: the 3D letter on the cover opens; its letter becomes the chapter card */
  T.letterOpen = {
    gl: true,
    run(c) {
      const { tl, from, to } = c; Z(from, to, 1, 2);
      gsap.set(to, { opacity: 0 });
      tl.to(from.querySelectorAll('.cv-text .kick, .cv-text h1, .cv-rule, .cv-meta'), { opacity: 0, x: -50, duration: .7, ease: 'power2.in', stagger: .05 }, 0);
      tl.to(from.querySelectorAll('.bgx .net, .bgx .trl'), { opacity: 0, duration: 1.2, ease: 'power2.inOut' }, 0);
      tl.to(from.querySelector('.ph'), { opacity: .25, scale: 1.06, duration: 2.6, ease: 'power2.inOut' }, 0);
      if (!c.gl) {
        // DOM letter: a sheet rises from the envelope at the cover's right
        const fb = from.querySelector('.cv-fb');
        tl.to(fb, { y: 140, opacity: 0, duration: .7, ease: 'power2.in' }, .05);
        const cc = card(tl, 1.05, 1, { bg: PEARL, out: 2.45 });
        tl.set([cc.K, cc.N], { yPercent: 115 }, .4); tl.set(cc.Rr, { scaleX: 0 }, .4);
        tl.add(() => { CC().className = 'on'; CC().querySelector('.k').style.display = ''; cc.B.style.background = PEARL; }, .4);
        tl.fromTo(cc.B, { yPercent: 100, opacity: 1 }, { yPercent: 0, duration: .85, ease: 'expo.inOut' }, .4);
        tl.set(to, { opacity: 1 }, 1.7);
        tl.to(cc.B, { opacity: 0, duration: .6 }, 2.75);
        tl.add(snd('paper'), .4);
        return { intro: 2.7, done: 3.4, swap: 2.65 };
      }
      const fill = GL.letterOpen(tl, .15);
      const cc = card(tl, fill, 1, { bg: PEARL, instant: true, out: fill + .5 });
      tl.set(to, { opacity: 1 }, fill);
      tl.add(() => { DECK.glShow(false); GL.coverIdle(false); }, fill + .02);
      tl.fromTo(cc.B, { opacity: 1 }, { opacity: 0, duration: .7, ease: 'power1.inOut' }, fill + .7);
      return { intro: fill + .62, done: fill + 1.45, swap: fill + .5 };
    }
  };

  /* end of Chapter 5: the page folds into a letter that is sealed and sent */
  T.letterClose = {
    gl: true,
    run(c) {
      const { tl, from, to } = c; Z(from, to, 2, 3);
      const bd = document.getElementById('bd');
      tl.add(() => bd.classList.add('on'), 0);
      gsap.set(to, { opacity: 0 });
      const shrink = .35;
      tl.to(from, { scale: shrink, transformOrigin: '50% 50%', boxShadow: '0 40px 90px rgba(1,6,20,.55)', borderRadius: 6, duration: 1.0, ease: IO }, 0);
      tl.add(snd('whoosh', { dur: .9, from: 1200, to: 300, gain: .06 }), 0);
      if (!c.gl) {
        tl.to(from, { y: 700, rotation: -6, opacity: 0, duration: .9, ease: 'power2.in' }, 1.15);
        tl.add(snd('thump', { f: 140, gain: .4 }), 1.1);
        tl.set(to, { opacity: 1 }, 1.7);
        tl.fromTo(to, { xPercent: 100 }, { xPercent: 0, duration: 1.05, ease: 'expo.inOut' }, 1.7);
        tl.add(() => bd.classList.remove('on'), 2.8);
        return { intro: 2.3, done: 2.8, swap: 2.2 };
      }
      tl.add(() => { DECK.glShow(true); }, .98);
      tl.set(from, { opacity: 0 }, 1.0);
      const end = GL.letterClose(tl, 1.0, shrink);
      tl.set(to, { opacity: 1 }, end - .55);
      tl.fromTo(to, { xPercent: 100 }, { xPercent: 0, duration: 1.05, ease: 'expo.inOut' }, end - .55);
      tl.add(() => DECK.glShow(false), end + .1);
      tl.add(() => bd.classList.remove('on'), end + .55);
      return { intro: end - .05, done: end + .55, swap: end - .1 };
    }
  };

  /* going back: quick and quiet */
  T.back = {
    run(c) {
      const { tl, from, to } = c; Z(from, to, 1, 2);
      tl.to(from, { opacity: 0, x: 40, duration: .3, ease: 'power2.in' }, 0);
      tl.fromTo(to, { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: .45, ease: 'power3.out' }, .12);
      return { intro: .2, done: .6, swap: .15 };
    }
  };
  /* jumping (overview, slide number) */
  T.jump = {
    run(c) {
      const { tl, from, to } = c; Z(from, to, 1, 2);
      tl.to(from, { opacity: 0, scale: .98, transformOrigin: '50% 50%', duration: .35, ease: 'power2.in' }, 0);
      tl.fromTo(to, { opacity: 0, scale: 1.02, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: .55, ease: 'power3.out' }, .15);
      return { intro: .25, done: .75, swap: .2 };
    }
  };

  T._h = { div, svgLayer, card, Z, snd, CC, PEARL, CH, E, IO };
  return T;
})();
