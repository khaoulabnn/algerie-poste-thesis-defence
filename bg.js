/* Background layers: pearl light, a faint digital network with travelling signals,
   flowing metallic light trails and real Algérie Poste photographs. Each slide gets its own composition. */
window.BG = (function () {
  const el = (t, a, p) => FX.el(t, a, p);
  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  /* photographs (all real, credited) */
  const PH = {
    gpDusk: { src: 'grande-poste.jpg', cr: 'Grande Poste, Algiers · Poudou99, CC BY 3.0, Wikimedia Commons' },
    gpDay: { src: 'grande-poste-b.jpg', cr: 'Grande Poste, Algiers · Idir Amokrane, CC BY-SA 4.0, Wikimedia Commons' },
    arches: { src: 'arches.jpg', cr: 'Grande Poste façade, Algiers · Xiaotong Gao, CC BY-SA 3.0, Wikimedia Commons' },
    entrance: { src: 'entrance.jpg', cr: 'Grande Poste entrance, Algiers · Xiaotong Gao, CC BY-SA 3.0, Wikimedia Commons' },
    blida: { src: 'branch-modern.jpg', cr: 'Algérie Poste main office, Blida · habib kaki, CC BY 3.0, Wikimedia Commons' },
    tebessa: { src: 'branch-customers.jpg', cr: 'Algérie Poste office, Tébessa · Magharebia, CC BY 2.0, Wikimedia Commons' },
  };

  /* light-trail bundles: one cubic curve, repeated with an offset */
  const TR = {
    br: [-140, 1180, 640, 940, 1240, 1150, 2060, 600],
    bl: [-140, 560, 420, 1010, 1080, 1010, 1560, 1220],
    tr: [820, -90, 1260, 300, 1580, 110, 2060, 420],
    tl: [-140, 330, 300, 30, 760, 150, 1180, -120],
    low: [-140, 1050, 560, 930, 1280, 1110, 2060, 960],
    mid: [-140, 760, 520, 560, 1300, 880, 2060, 520]
  };

  /* per-slide compositions: net = [x0,y0,x1,y1,count,seed], tr = trail bundles, ph = photo panels */
  const C = {
    s1: { tr: ['br'], net: [1020, 40, 1900, 1040, 34, 3], ph: [{ k: 'gpDusk', x: 760, y: 0, w: 1160, h: 1080, m: 'left', g: 'dusk', fo: '62% 50%' }] },
    s2: { tr: ['bl'], glow: 'tr' },
    s3: { tr: ['br'], net: [1240, 0, 1920, 230, 24, 5], ph: [{ k: 'arches', x: 1120, y: 0, w: 800, h: 420, m: 'rad-tr', g: 'arch' }] },
    s4: { tr: ['low'], net: [1180, 0, 1920, 250, 26, 7], ph: [{ k: 'gpDay', x: 1060, y: 0, w: 860, h: 460, m: 'rad-tr', g: 'arch', fo: '50% 30%' }] },
    s5: { tr: ['tr'], net: [1300, 780, 1920, 1080, 22, 9], ph: [{ k: 'arches', x: 1100, y: 600, w: 820, h: 480, m: 'rad-br', g: 'arch', fo: '30% 70%' }] },
    s6: { tr: ['bl'], net: [0, 0, 1920, 1080, 46, 13] },
    s7: { tr: ['br'], net: [1240, 0, 1920, 250, 24, 15], ph: [{ k: 'entrance', x: 1100, y: 0, w: 820, h: 420, m: 'rad-tr', g: 'arch', fo: '50% 40%' }] },
    s8: { tr: ['low'], net: [1100, 0, 1920, 300, 28, 17], ph: [{ k: 'arches', x: 1000, y: 0, w: 920, h: 460, m: 'rad-tr', g: 'arch', fo: '60% 30%' }] },
    s9: { tr: ['tr'], ph: [{ k: 'gpDay', x: 0, y: 700, w: 1000, h: 380, m: 'rad-bl', g: 'arch', fo: '50% 80%' }] },
    s10: { tr: ['bl'], net: [1300, 0, 1920, 200, 20, 19], ph: [{ k: 'entrance', x: 1100, y: 0, w: 820, h: 380, m: 'rad-tr', g: 'arch', fo: '50% 30%' }] },
    s11: { tr: ['br'], net: [1180, 0, 1920, 250, 26, 21], ph: [{ k: 'gpDay', x: 1060, y: 0, w: 860, h: 440, m: 'rad-tr', g: 'arch', fo: '60% 25%' }] },
    s12: { tr: ['tr', 'low'], net: [1300, 0, 1920, 210, 20, 22] },
    s13: { tr: ['low'], net: [1180, 0, 1920, 240, 26, 23], ph: [{ k: 'arches', x: 1100, y: 0, w: 820, h: 400, m: 'rad-tr', g: 'arch' }] },
    s14: { tr: ['tl'], net: [1400, 0, 1920, 200, 18, 24] },
    s15: { tr: ['br'], net: [1400, 0, 1920, 200, 18, 26] },
    s16: { tr: ['tr'], net: [0, 0, 1920, 1080, 44, 25] },
    s17: { tr: ['br'], net: [0, 0, 1920, 1080, 40, 27] },
    s18: { tr: ['tr'], net: [1300, 0, 1920, 210, 22, 28], ph: [{ k: 'entrance', x: 1100, y: 0, w: 820, h: 400, m: 'rad-tr', g: 'arch' }] },
    s19: { tr: ['mid'], net: [0, 0, 1920, 1080, 42, 29], ph: [{ k: 'arches', x: 0, y: 0, w: 1920, h: 1080, m: 'none', g: 'ghost', fo: '50% 40%' }] },
    s20: { tr: ['low'], net: [1240, 0, 1920, 96, 16, 31] },
    s21: { tr: ['br'], ph: [{ k: 'gpDay', x: 0, y: 0, w: 560, h: 1080, m: 'none', g: 'panel', fo: '50% 40%', pan: true }] },
    s22: { tr: ['tr'], ph: [{ k: 'arches', x: 0, y: 0, w: 560, h: 1080, m: 'none', g: 'panel', fo: '40% 50%', pan: true }] },
    s23: { tr: ['low'], ph: [{ k: 'blida', x: 0, y: 0, w: 560, h: 1080, m: 'none', g: 'panel', fo: '55% 50%', pan: true }] }
  };

  function trails(svg, names, dark) {
    names.forEach((nm, bi) => {
      const b = TR[nm]; if (!b) return;
      const n = 5;
      for (let k = 0; k < n; k++) {
        const o = (k - (n - 1) / 2) * 22;
        const d = `M${b[0]} ${b[1] + o} C ${b[2]} ${b[3] + o * 1.7}, ${b[4]} ${b[5] - o * .7}, ${b[6]} ${b[7] + o}`;
        el('path', { d, class: 't0' + (k === 2 ? ' tk' : '') }, svg);
        if (k % 2 === 0) {
          const t = el('path', { d, class: 't1' + (k === 2 ? ' tg' : '') }, svg);
          t.style.animationDuration = (9 + k * 1.7 + bi * 2.3) + 's';
          t.style.animationDelay = (-(k * 2.9 + bi * 4.1)) + 's';
          if (k === 2) {
            const h = el('path', { d, class: 't2' }, svg);
            h.style.animationDuration = t.style.animationDuration; h.style.animationDelay = t.style.animationDelay;
          }
        }
      }
    });
  }

  function net(svg, layer, box, dark) {
    const [x0, y0, x1, y1, n, s] = box;
    seed = s;
    const W = x1 - x0, H = y1 - y0;
    const cols = Math.max(2, Math.round(Math.sqrt(n * W / H))), rows = Math.max(1, Math.ceil(n / cols));
    const P = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      P.push([x0 + (c + .5 + (rnd() - .5) * .85) * W / cols, y0 + (r + .5 + (rnd() - .5) * .85) * H / rows]);
    }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, md = Math.hypot(W / 2, H / 2);
    const fall = (x, y) => Math.max(0, 1 - Math.pow(Math.hypot((x - cx) / (W / 2) * .8, (y - cy) / (H / 2) * .8), 2.2) * .9);
    const E = new Set(), edges = [];
    P.forEach((p, i) => {
      const near = P.map((q, j) => [j, Math.hypot(q[0] - p[0], q[1] - p[1])]).filter(a => a[0] !== i).sort((a, b) => a[1] - b[1]).slice(0, 2);
      near.forEach(([j]) => { const key = i < j ? i + '-' + j : j + '-' + i; if (!E.has(key)) { E.add(key); edges.push([i, j]); } });
    });
    const g = el('g', { class: 'net' }, svg);
    edges.forEach(([i, j]) => {
      const a = P[i], b = P[j], f = Math.min(fall(a[0], a[1]), fall(b[0], b[1]));
      if (f < .05) return;
      el('line', { x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1), opacity: (f * (dark ? .55 : .7)).toFixed(2) }, g);
    });
    const hubs = [];
    P.forEach((p, i) => {
      const f = fall(p[0], p[1]); if (f < .08) return;
      const hub = rnd() < .14;
      if (hub) {
        hubs.push(i);
        const r = el('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 6, class: 'hr' }, g);
        r.style.animationDelay = (-rnd() * 3.2).toFixed(2) + 's';
      }
      el('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: hub ? 3.6 : (1.5 + rnd() * 1.3).toFixed(1), class: hub ? 'hb' : 'nd', opacity: Math.min(1, f * 1.3).toFixed(2) }, g);
    });
    // signals that travel along the network (CSS motion path, paused when the slide is hidden)
    const adj = P.map(() => []);
    edges.forEach(([i, j]) => { adj[i].push(j); adj[j].push(i); });
    const walks = Math.min(4, Math.max(2, Math.round(n / 10)));
    for (let w = 0; w < walks; w++) {
      let cur = Math.floor(rnd() * P.length), prev = -1, d = `M${P[cur][0].toFixed(1)} ${P[cur][1].toFixed(1)}`, len = 0;
      for (let st = 0; st < 6; st++) {
        const opts = adj[cur].filter(j => j !== prev); if (!opts.length) break;
        const nx = opts[Math.floor(rnd() * opts.length)];
        len += Math.hypot(P[nx][0] - P[cur][0], P[nx][1] - P[cur][1]);
        d += ` L${P[nx][0].toFixed(1)} ${P[nx][1].toFixed(1)}`; prev = cur; cur = nx;
      }
      if (len < 60) continue;
      const pl = document.createElement('i');
      pl.className = 'pl';
      pl.style.offsetPath = `path('${d}')`;
      pl.style.animationDuration = Math.max(3.5, len / 110).toFixed(1) + 's';
      pl.style.animationDelay = (-rnd() * 6).toFixed(1) + 's';
      layer.appendChild(pl);
    }
  }

  function photo(layer, o) {
    const p = PH[o.k];
    const d = document.createElement('div');
    d.className = 'ph m-' + (o.m || 'none') + ' g-' + (o.g || 'light') + (o.pan ? ' pan-ph' : '');
    d.style.cssText = `left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px`;
    const img = document.createElement('img');
    img.src = p.src; img.alt = ''; img.decoding = 'async';
    img.style.objectPosition = o.fo || '50% 50%';
    img.style.transformOrigin = o.fo || '50% 50%';
    d.appendChild(img);
    const gr = document.createElement('div'); gr.className = 'gr'; d.appendChild(gr);
    layer.appendChild(d);
    return { d, cr: p.cr };
  }

  function credit(sl, text, dark, pos) {
    const c = document.createElement('p');
    c.className = 'pcr' + (dark ? ' dk' : '') + (pos ? ' ' + pos : '');
    c.textContent = 'Photo: ' + text;
    sl.appendChild(c);
  }

  function init() {
    document.querySelectorAll('.slide').forEach(sl => {
      const cfg = C[sl.id]; if (!cfg) return;
      const bg = sl.querySelector('.bg'); if (!bg) return;
      const dark = sl.classList.contains('dark');
      const layer = document.createElement('div');
      layer.className = 'bgx' + (cfg.glow ? ' glow-' + cfg.glow : '');
      bg.appendChild(layer);
      const crs = [];
      (cfg.ph || []).forEach(o => {
        const r = photo(o.pan ? (sl.querySelector('.pan') || layer) : layer, o);
        crs.push([r.cr, o]);
      });
      const svg = el('svg', { viewBox: '0 0 1920 1080', class: 'bgs' }, layer);
      if (cfg.tr) trails(el('g', { class: 'trl' }, svg), cfg.tr, dark);
      if (cfg.net) net(svg, layer, cfg.net, dark);
      crs.filter(([, o]) => o.g !== 'arch').forEach(([t, o]) => credit(sl, t, dark || o.g === 'dusk' || o.pan, o.pan ? 'cpan' : (o.g === 'ghost' ? 'ghost' : '')));
    });
  }

  return { init, PH };
})();
