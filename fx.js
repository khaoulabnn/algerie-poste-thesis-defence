/* Shared drawing + motion helpers */
window.FX = (function () {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const reseed = s => { seed = s; };

  /* guilloche: hypotrochoid rosettes, the engraving used on stamps and banknotes */
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function troch(cx, cy, R, r, d, scale, rot, steps) {
    const turns = r / gcd(R, r);
    const N = steps || Math.round(260 * turns);
    const k = (R - r) / r;
    let s = '';
    for (let i = 0; i <= N; i++) {
      const t = i / N * Math.PI * 2 * turns;
      let x = (R - r) * Math.cos(t) + d * Math.cos(k * t);
      let y = (R - r) * Math.sin(t) - d * Math.sin(k * t);
      const xr = x * Math.cos(rot) - y * Math.sin(rot), yr = x * Math.sin(rot) + y * Math.cos(rot);
      s += (i ? 'L' : 'M') + (cx + xr * scale).toFixed(1) + ' ' + (cy + yr * scale).toFixed(1);
    }
    return s;
  }
  function rosePaths() {
    return [
      troch(500, 500, 100, 36, 62, 3.6, 0),
      troch(500, 500, 100, 36, 50, 3.6, .09),
      troch(500, 500, 100, 44, 70, 3.2, .2),
      troch(500, 500, 100, 28, 40, 2.4, 0),
      troch(500, 500, 100, 28, 34, 2.4, .11)
    ];
  }
  function buildRoseSymbol() {
    const defs = document.getElementById('defs');
    const sym = el('symbol', { id: 'rose', viewBox: '0 0 1000 1000' }, defs);
    rosePaths().forEach((d, i) => el('path', { d, 'stroke-width': i > 2 ? .5 : .7, 'vector-effect': 'non-scaling-stroke', opacity: i > 2 ? .7 : 1 }, sym));
    el('circle', { cx: 500, cy: 500, r: 470, 'stroke-width': .8, 'vector-effect': 'non-scaling-stroke' }, sym);
    el('circle', { cx: 500, cy: 500, r: 455, 'stroke-width': .5, 'stroke-dasharray': '2 6', 'vector-effect': 'non-scaling-stroke' }, sym);
  }

  /* map of Algeria (simplified border, lon/lat) */
  const DZ = [[-2.21,35.09],[-1.75,35.18],[-1.2,35.32],[-.63,35.72],[.1,35.95],[1.2,36.47],[2.2,36.62],[3.05,36.78],[3.9,36.9],[5.08,36.76],[5.75,36.83],[6.55,37.06],[7.2,36.98],[7.75,36.9],[8.62,36.94],[8.45,36.3],[8.3,35.7],[8.27,35.12],[7.95,34.62],[7.55,33.88],[7.75,33.25],[8.4,32.6],[9.05,32.05],[9.53,30.23],[9.8,29.2],[9.88,27.9],[9.75,26.6],[10.2,25.2],[10.5,24.6],[11.2,24.3],[11.98,23.52],[9.7,22.2],[7.45,20.85],[5.8,19.45],[4.25,19.15],[3.3,18.98],[3.18,19.8],[1.8,20.45],[1.15,21.1],[-1.7,22.9],[-4.83,25.0],[-6.66,26.13],[-8.67,27.29],[-8.67,27.67],[-8.68,28.4],[-7.6,29.25],[-5.75,29.6],[-4.6,30.05],[-3.65,30.95],[-2.95,31.4],[-1.25,32.1],[-1.2,32.75],[-1.55,33.15],[-1.67,33.95],[-1.75,34.5],[-1.85,34.85]];
  const CITIES = { alg: [3.06, 36.75], oran: [-.63, 35.7], cst: [6.61, 36.36], ann: [7.76, 36.9], bej: [5.08, 36.75], set: [5.41, 36.19], tlm: [-1.32, 34.88], bis: [5.73, 34.85], gha: [3.67, 32.49], oua: [5.33, 31.95], bec: [-2.22, 31.62], ado: [-.29, 27.87], tam: [5.52, 22.79], ill: [8.47, 26.48], tin: [-8.15, 27.67], elo: [6.86, 33.37], djl: [3.25, 34.67], tim: [.23, 29.26], ins: [2.46, 27.2] };
  const EDGES = [['alg', 'oran'], ['alg', 'cst'], ['cst', 'ann'], ['alg', 'bej'], ['bej', 'set'], ['set', 'cst'], ['oran', 'tlm'], ['alg', 'djl'], ['djl', 'gha'], ['set', 'bis'], ['bis', 'elo'], ['gha', 'oua'], ['oua', 'elo'], ['tlm', 'bec'], ['bec', 'ado'], ['bec', 'tin'], ['gha', 'tim'], ['tim', 'ado'], ['tim', 'ins'], ['ins', 'tam'], ['oua', 'ill'], ['ill', 'tam']];
  function dzProject(W, H, pad) {
    const k = Math.cos(28 * Math.PI / 180);
    const xs = DZ.map(p => p[0] * k), ys = DZ.map(p => -p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const s = Math.min((W - pad * 2) / (x1 - x0), (H - pad * 2) / (y1 - y0));
    const ox = (W - (x1 - x0) * s) / 2, oy = (H - (y1 - y0) * s) / 2;
    return (lon, lat) => [ox + (lon * k - x0) * s, oy + (-lat - y0) * s];
  }
  function buildMap(svg) {
    const P = dzProject(620, 620, 14);
    const d = DZ.map((p, i) => (i ? 'L' : 'M') + P(p[0], p[1]).map(v => v.toFixed(1)).join(' ')).join('') + 'Z';
    const defs = el('defs', null, svg);
    const g1 = el('linearGradient', { id: 'dzF', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: 0, 'stop-color': '#e9edf4' }, g1); el('stop', { offset: 1, 'stop-color': '#f6f4ee' }, g1);
    const gl = el('radialGradient', { id: 'dzG' }, defs);
    el('stop', { offset: 0, 'stop-color': '#fff6d8', 'stop-opacity': 1 }, gl); el('stop', { offset: .35, 'stop-color': '#e9d29c', 'stop-opacity': .7 }, gl); el('stop', { offset: 1, 'stop-color': '#c9a45e', 'stop-opacity': 0 }, gl);
    const fill = el('path', { d, fill: 'url(#dzF)', class: 'dzfill' }, svg);
    const out = el('path', { d, fill: 'none', stroke: '#0d2452', 'stroke-width': 2.2, 'stroke-linejoin': 'round', class: 'dzout' }, svg);
    const eg = el('g', { class: 'edges' }, svg);
    const pos = {};
    for (const c in CITIES) pos[c] = P(CITIES[c][0], CITIES[c][1]);
    const edges = EDGES.map(([a, b]) => {
      const [x1, y1] = pos[a], [x2, y2] = pos[b];
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
      const cx = mx - dy * .12, cy = my + dx * .12;
      return el('path', { d: `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, fill: 'none', stroke: '#c9a45e', 'stroke-width': 1.4, opacity: .75 }, eg);
    });
    const ng = el('g', { class: 'nodes' }, svg);
    const nodes = Object.keys(pos).map(c => {
      const g = el('g', { transform: `translate(${pos[c][0].toFixed(1)} ${pos[c][1].toFixed(1)})` }, ng);
      el('circle', { r: c === 'alg' ? 14 : 9, fill: 'url(#dzG)' }, g);
      el('circle', { r: c === 'alg' ? 5.5 : 3.6, fill: c === 'alg' ? '#0d2452' : '#a8813a', stroke: '#fffdf8', 'stroke-width': 1.4 }, g);
      g.dataset.c = c;
      return g;
    });
    const pulses = [0, 1, 2].map(() => el('circle', { r: 5, fill: '#fff8e4', opacity: 0, class: 'pulse' }, svg));
    const halo = pulses.map(() => el('circle', { r: 16, fill: 'url(#dzG)', opacity: 0 }, svg));
    return { fill, out, edges, nodes, pulses, halo, pos };
  }

  /* split heading text into masked words, keeping inner tags */
  function split(node) {
    if (node.dataset.split) return node.querySelectorAll('.w>span');
    const walk = n => {
      [...n.childNodes].forEach(c => {
        if (c.nodeType === 3) {
          const parts = c.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const i = document.createElement('span'); i.textContent = p; w.appendChild(i); frag.appendChild(w);
          });
          n.replaceChild(frag, c);
        } else if (c.nodeType === 1 && !c.classList.contains('w')) walk(c);
      });
    };
    walk(node);
    node.dataset.split = 1;
    return node.querySelectorAll('.w>span');
  }

  /* numbers: count to the value written in the element, keeping its exact format */
  function parseNum(t) {
    const m = t.match(/^([^\d.−-]*)([−-]?)(\d*)(\.?)(\d*)(.*)$/);
    if (!m) return null;
    const v = parseFloat((m[2] ? '-' : '') + (m[3] || '0') + '.' + (m[5] || '0'));
    return { pre: m[1], neg: !!m[2], lead: m[3].length > 0, dec: m[5].length, post: m[6], v, intLen: m[3].length };
  }
  function fmt(p, x) {
    let s = Math.abs(x).toFixed(p.dec);
    if (!p.lead && s.startsWith('0.')) s = s.slice(1);
    return p.pre + (x < 0 ? '−' : '') + s + p.post;
  }
  function count(span, opt) {
    opt = opt || {};
    if (!span.dataset.final) span.dataset.final = span.textContent;
    const p = parseNum(span.dataset.final);
    if (!p) return gsap.to({}, { duration: .01 });
    const o = { v: opt.from != null ? opt.from : 0 };
    span.textContent = fmt(p, o.v);
    return gsap.to(o, {
      v: p.v, duration: opt.duration || 1.4, ease: opt.ease || 'power3.out', delay: opt.delay || 0,
      onUpdate: () => { span.textContent = fmt(p, o.v); },
      onComplete: () => { span.textContent = span.dataset.final; }
    });
  }
  function restoreCounts(root) { root.querySelectorAll('[data-final]').forEach(s => { s.textContent = s.dataset.final; }); }

  /* path drawing */
  function len(path) { try { return path.getTotalLength(); } catch (e) { return 1000; } }
  function prepDraw(path) {
    const L = len(path);
    path.style.strokeDasharray = L + ' ' + (L + 2);
    path.style.strokeDashoffset = L;
    return L;
  }
  function draw(path, o) {
    o = o || {};
    const L = prepDraw(path);
    return gsap.fromTo(path, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: o.duration || 1, ease: o.ease || 'power2.inOut', delay: o.delay || 0 });
  }
  /* a light travelling along a path; dot is an svg element positioned with transform */
  function travel(path, dot, o) {
    o = o || {};
    const L = len(path);
    const st = { p: o.from || 0 };
    const place = () => {
      const pt = path.getPointAtLength(st.p * L);
      dot.setAttribute('transform', `translate(${pt.x.toFixed(2)} ${pt.y.toFixed(2)})`);
    };
    place();
    return gsap.to(st, { p: o.to != null ? o.to : 1, duration: o.duration || 1, ease: o.ease || 'power2.inOut', delay: o.delay || 0, onUpdate: place, onStart: place });
  }
  function arrowHead(path, parent, size, cls) {
    const L = len(path);
    const a = path.getPointAtLength(L), b = path.getPointAtLength(Math.max(0, L - 6));
    const ang = Math.atan2(a.y - b.y, a.x - b.x) * 180 / Math.PI;
    const s = size || 12;
    return el('path', { d: `M0 0 L${-s} ${-s * .55} L${-s * .72} 0 L${-s} ${s * .55} Z`, transform: `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)})`, class: cls || 'ah' }, parent);
  }
  function comet(parent, r) {
    const g = el('g', { class: 'cometg', opacity: 0 }, parent);
    el('circle', { r: (r || 6) * 3.2, fill: 'url(#cometGlow)' }, g);
    el('circle', { r: r || 6, fill: '#fffaf0' }, g);
    return g;
  }
  function ensureGlow() {
    const defs = document.getElementById('defs');
    if (document.getElementById('cometGlow')) return;
    const g = el('radialGradient', { id: 'cometGlow' }, defs);
    el('stop', { offset: 0, 'stop-color': '#fff6d8', 'stop-opacity': .95 }, g);
    el('stop', { offset: .4, 'stop-color': '#e9d29c', 'stop-opacity': .45 }, g);
    el('stop', { offset: 1, 'stop-color': '#c9a45e', 'stop-opacity': 0 }, g);
  }

  /* milestone ring: a drawn ring with fine ticks and a pulse halo */
  function ring(svg, o) {
    o = o || {};
    const c = o.c || 75;
    el('circle', { cx: c, cy: c, r: c - 4, fill: 'rgba(255,255,255,.9)' }, svg);
    el('circle', { cx: c, cy: c, r: c - 4, fill: 'none', stroke: '#2f6bff', 'stroke-width': 1.5, opacity: .6, class: 'pu' }, svg);
    const rg = el('circle', { cx: c, cy: c, r: c - 4, fill: 'none', stroke: '#0d2452', 'stroke-width': 2.4, class: 'rg', transform: `rotate(-90 ${c} ${c})` }, svg);
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * Math.PI * 2, r1 = c - 14, r2 = c - (i % 4 ? 18 : 22);
      el('line', { x1: c + Math.cos(a) * r1, y1: c + Math.sin(a) * r1, x2: c + Math.cos(a) * r2, y2: c + Math.sin(a) * r2, stroke: i % 4 ? '#9fb0cf' : '#c9a45e', 'stroke-width': i % 4 ? 1 : 1.6, class: 'tick' }, svg);
    }
    return rg;
  }
  /* postmark (circular date cancel) */
  function postmark(svg, o) {
    o = o || {};
    const c = o.c || 75, col = o.color || '#0d2452';
    el('circle', { cx: c, cy: c, r: c - 3, fill: 'none', stroke: col, 'stroke-width': 3 }, svg);
    el('circle', { cx: c, cy: c, r: c - 13, fill: 'none', stroke: col, 'stroke-width': 1.2, 'stroke-dasharray': '2 5' }, svg);
    for (let i = 0; i < 2; i++) {
      const a = (i ? 0 : Math.PI) + Math.PI / 2;
      el('circle', { cx: c + Math.cos(a) * (c - 26), cy: c + Math.sin(a) * (c - 26) * -1, r: 3, fill: col }, svg);
    }
  }
  function waves(svg, w, h, col) {
    const gs = [];
    for (let i = 0; i < 3; i++) {
      const y = h / 2 + (i - 1) * 13;
      let d = `M0 ${y}`;
      for (let x = 0; x <= w; x += 25) d += ` Q${x + 6.25} ${y - 6} ${x + 12.5} ${y} T${x + 25} ${y}`;
      gs.push(el('path', { d, fill: 'none', stroke: col || '#0d2452', 'stroke-width': 1.6, opacity: .55 }, svg));
    }
    return gs;
  }

  /* a data-signal connector: hairline, arrowhead and a travelling blue pulse */
  function signal(svg, w, h, col) {
    const y = h / 2, gs = [];
    gs.push(el('path', { d: `M0 ${y} H${w - 14}`, fill: 'none', stroke: col || '#0d2452', 'stroke-width': 1.6, opacity: .45 }, svg));
    gs.push(el('path', { d: `M${w - 22} ${y - 7} L${w - 12} ${y} L${w - 22} ${y + 7}`, fill: 'none', stroke: col || '#0d2452', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .7 }, svg));
    el('circle', { cx: 0, cy: y, r: 3.4, fill: '#2f6bff', class: 'sgd' }, svg);
    return gs;
  }

  return { el, NS, rnd, reseed, troch, rosePaths, buildRoseSymbol, buildMap, split, count, restoreCounts, prepDraw, draw, travel, len, arrowHead, comet, ensureGlow, postmark, ring, waves, signal, parseNum, fmt };
})();
