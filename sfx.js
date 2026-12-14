/* Sound design: synthesised in Web Audio, muted by default, short and soft */
window.SFX = (function () {
  let ac = null, out = null, wet = null, on = false, noise = null;
  function init() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ac = new AC(); } catch (e) { return false; }
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3; comp.attack.value = .004; comp.release.value = .25;
    out = ac.createGain(); out.gain.value = .7;
    out.connect(comp); comp.connect(ac.destination);
    // small hall
    const conv = ac.createConvolver();
    const len = Math.floor(ac.sampleRate * 2.4), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    conv.buffer = ir;
    wet = ac.createGain(); wet.gain.value = .32;
    wet.connect(conv); conv.connect(out);
    const nl = ac.sampleRate * 2; noise = ac.createBuffer(1, nl, ac.sampleRate);
    const nd = noise.getChannelData(0); for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1;
    return true;
  }
  const t0 = () => ac.currentTime + .005;
  function route(node, dry, w) {
    const g = ac.createGain(); g.gain.value = dry == null ? 1 : dry; node.connect(g); g.connect(out);
    if (w) { const s = ac.createGain(); s.gain.value = w; node.connect(s); s.connect(wet); }
  }
  function env(g, t, a, peak, d, sus) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(sus || 0.0001, 0.0001), t + a + d);
  }
  function nsrc(t, dur) { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.start(t, Math.random()); s.stop(t + dur + .05); return s; }

  const S = {
    whoosh(o) {
      o = o || {}; const t = t0(), d = o.dur || .9;
      const s = nsrc(t, d), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'bandpass'; f.Q.value = o.q || 1.1;
      f.frequency.setValueAtTime(o.from || 260, t); f.frequency.exponentialRampToValueAtTime(o.to || 2600, t + d * .7);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.gain || .16, t + d * .45); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      s.connect(f); f.connect(g); route(g, 1, .5);
    },
    paper() {
      const t = t0();
      for (let i = 0; i < 5; i++) {
        const st = t + i * .055 + Math.random() * .03, d = .05 + Math.random() * .07;
        const s = nsrc(st, d), f = ac.createBiquadFilter(), h = ac.createBiquadFilter(), g = ac.createGain();
        h.type = 'highpass'; h.frequency.value = 1400; f.type = 'bandpass'; f.frequency.value = 2600 + Math.random() * 2600; f.Q.value = .8;
        env(g, st, .006, .12 + Math.random() * .08, d);
        s.connect(h); h.connect(f); f.connect(g); route(g, 1, .25);
      }
      S.whoosh({ dur: .5, from: 600, to: 3000, gain: .05 });
    },
    thump(o) {
      o = o || {}; const t = t0();
      const os = ac.createOscillator(), g = ac.createGain();
      os.type = 'sine'; os.frequency.setValueAtTime(o.f || 120, t); os.frequency.exponentialRampToValueAtTime(40, t + .2);
      env(g, t, .004, o.gain || .55, .34);
      os.connect(g); route(g, 1, .25); os.start(t); os.stop(t + .5);
      const s = nsrc(t, .08), lp = ac.createBiquadFilter(), g2 = ac.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 1100; env(g2, t, .002, (o.gain || .55) * .45, .07);
      s.connect(lp); lp.connect(g2); route(g2, 1, .2);
    },
    chime(o) {
      o = o || {}; const t = t0() + (o.delay || 0), f = o.f || 880, gain = o.gain || .07;
      [[1, 1], [2.01, .32], [3, .12]].forEach(([m, a]) => {
        const os = ac.createOscillator(), g = ac.createGain();
        os.type = 'sine'; os.frequency.value = f * m;
        env(g, t, .006, gain * a, o.len || 1.3);
        os.connect(g); route(g, .8, .6); os.start(t); os.stop(t + (o.len || 1.3) + .1);
      });
    },
    notify() { S.chime({ f: 988, gain: .055, len: .9 }); S.chime({ f: 1318.5, gain: .05, len: 1.1, delay: .09 }); },
    low() { S.chime({ f: 196, gain: .06, len: .7 }); },
    shimmer(o) {
      o = o || {}; const t = t0(), g0 = o.gain || .022;
      [523.25, 783.99, 1046.5, 1567.98, 2093].forEach((f, i) => {
        const os = ac.createOscillator(), g = ac.createGain();
        os.type = 'sine'; os.frequency.value = f * (1 + (Math.random() - .5) * .004);
        g.gain.setValueAtTime(.0001, t + i * .06);
        g.gain.exponentialRampToValueAtTime(g0, t + i * .06 + .35);
        g.gain.exponentialRampToValueAtTime(.0001, t + i * .06 + (o.len || 2.2));
        os.connect(g); route(g, .5, 1); os.start(t + i * .06); os.stop(t + i * .06 + (o.len || 2.2) + .1);
      });
    },
    boom() {
      const t = t0(), os = ac.createOscillator(), g = ac.createGain();
      os.type = 'sine'; os.frequency.setValueAtTime(62, t); os.frequency.exponentialRampToValueAtTime(34, t + 1.4);
      env(g, t, .05, .3, 1.5); os.connect(g); route(g, 1, .4); os.start(t); os.stop(t + 1.7);
    },
    tick() {
      const t = t0(), os = ac.createOscillator(), g = ac.createGain();
      os.type = 'triangle'; os.frequency.value = 2400; env(g, t, .002, .02, .04);
      os.connect(g); route(g, 1, .1); os.start(t); os.stop(t + .08);
    },
    glass() {
      S.whoosh({ dur: .55, from: 3000, to: 9000, gain: .05, q: 2 });
      S.chime({ f: 2349, gain: .02, len: .6, delay: .12 });
    },
    /* a soft airy rise under a chapter wave; low and short so it never competes with the voice */
    swell(o) {
      o = o || {}; const t = t0(), d = o.len || 2.2;
      const s = nsrc(t, d), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'lowpass'; f.Q.value = .7;
      f.frequency.setValueAtTime(220, t); f.frequency.exponentialRampToValueAtTime(1800, t + d * .55); f.frequency.exponentialRampToValueAtTime(400, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.gain || .05, t + d * .5); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      s.connect(f); f.connect(g); route(g, .8, .7);
    },
    /* a tiny digital tick for nodes and milestones */
    blip(o) {
      o = o || {}; const t = t0(), os = ac.createOscillator(), g = ac.createGain();
      os.type = 'sine'; os.frequency.setValueAtTime(o.f || 880, t); os.frequency.exponentialRampToValueAtTime((o.f || 880) * 1.5, t + .06);
      env(g, t, .003, o.gain || .018, .12);
      os.connect(g); route(g, .7, .4); os.start(t); os.stop(t + .2);
    },
    digital() {
      const t = t0();
      for (let i = 0; i < 9; i++) {
        const os = ac.createOscillator(), g = ac.createGain(), st = t + i * .07;
        os.type = 'square'; os.frequency.value = 900 + i * 160 + Math.random() * 120;
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
        env(g, st, .003, .012, .05);
        os.connect(lp); lp.connect(g); route(g, 1, .4); os.start(st); os.stop(st + .1);
      }
      S.shimmer({ gain: .016, len: 1.8 });
    }
  };

  function play(name, o) {
    if (!on || !ac) return;
    if (ac.state === 'suspended') ac.resume();
    try { S[name] && S[name](o); } catch (e) { /* ignore */ }
  }
  function toggle(force) {
    const want = force == null ? !on : !!force;
    if (want && !init()) return false;
    on = want;
    if (on && ac.state === 'suspended') ac.resume();
    if (on) S.chime({ f: 1174.7, gain: .04, len: .7 });
    return on;
  }
  return { play, toggle, get on() { return on; } };
})();
