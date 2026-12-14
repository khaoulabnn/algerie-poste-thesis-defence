/* WebGL: the Digital Letter (3D envelope) and the Digital Journey particles */
window.GL = (function () {
  const FOV = 30, CZ = 12;
  const TAN = Math.tan(FOV / 2 * Math.PI / 180);
  const VH = 2 * CZ * TAN, VW = VH * 16 / 9;
  const FILL = (1.62 / 2) / TAN; // distance at which the 16:9 letter fills the frame
  let ok = false, R, scene, cam, canvas, idle = false, loops = 0, last = 0, tIdle = 0;
  let env, flap, letter, seal, sealMat, orbit, ring1, ring2, motes = [], shadow, mats = {};
  let pts, pMat, pN = 0;
  let texOpen, texClose, letterMat;
  const base = { pos: null, rot: null, s: 1.08 };
  let fxScene = null, fxCam = null, fxTick = null;

  const W2 = (x, y, z) => { // stage px -> world at depth z
    const d = CZ - (z || 0), h = 2 * d * TAN, w = h * 16 / 9;
    return new THREE.Vector3((x / 1920 - .5) * w, (.5 - y / 1080) * h, z || 0);
  };

  function canvasTex(w, h, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  }
  function glowTex() {
    return canvasTex(128, 128, (g) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, 'rgba(255,248,228,1)'); r.addColorStop(.25, 'rgba(240,215,160,.55)'); r.addColorStop(1, 'rgba(201,164,94,0)');
      g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    });
  }
  function rosePath2D(g, cx, cy, sc) {
    FX.rosePaths().forEach((d) => {
      const p = new Path2D(d);
      g.save(); g.translate(cx - 500 * sc, cy - 500 * sc); g.scale(sc, sc); g.stroke(p); g.restore();
    });
  }

  function buildEnvMap() {
    const t = canvasTex(1024, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(.32, '#dfe6f3'); gr.addColorStop(.5, '#f4e2b6'); gr.addColorStop(.62, '#7f8fb5'); gr.addColorStop(1, '#0a1a3e');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      [[260, 150, 120, .95], [720, 120, 160, .8], [520, 240, 70, .7]].forEach(([x, y, r, a]) => {
        const rg = g.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, `rgba(255,255,255,${a})`); rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
      });
    });
    t.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(R);
    scene.environment = pm.fromEquirectangular(t).texture;
    pm.dispose();
  }

  function tri(a, b, c, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, .5, 1, 1, 0], 2));
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
  function lineOf(points, mat) {
    const g = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(...p)));
    return new THREE.Line(g, mat);
  }

  function drawLetter(kind) {
    return canvasTex(2048, 1152, (g, w, h) => {
      const s = w / 1920;
      // pearl page, the same light as the chapter card that replaces it
      const lin = g.createLinearGradient(0, 0, 0, h);
      lin.addColorStop(0, '#f7f8fb'); lin.addColorStop(1, '#e8ecf3');
      g.fillStyle = lin; g.fillRect(0, 0, w, h);
      const rg = g.createRadialGradient(1958 * s, -86 * s, 0, 1958 * s, -86 * s, 1050 * s);
      rg.addColorStop(0, 'rgba(100,145,255,.19)'); rg.addColorStop(1, 'rgba(100,145,255,0)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
      const rw = g.createRadialGradient(730 * s, 390 * s, 0, 730 * s, 390 * s, 1500 * s);
      rw.addColorStop(0, 'rgba(252,253,255,1)'); rw.addColorStop(.72, 'rgba(252,253,255,0)');
      g.fillStyle = rw; g.fillRect(0, 0, w, h);
      if (kind === 'open') {
        g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillStyle = '#7a5b1d'; g.font = `600 ${30 * s}px Inter, Arial, sans-serif`;
        if ('letterSpacing' in g) g.letterSpacing = `${1.8 * s}px`;
        g.fillText('Chapter 1', w / 2, 476 * s);
        if ('letterSpacing' in g) g.letterSpacing = '0px';
        g.fillStyle = '#0b1d45'; g.font = `500 ${112 * s}px Newsreader, Georgia, serif`;
        g.fillText('Introduction', w / 2, 612 * s);
        const lg = g.createLinearGradient(w / 2 - 70 * s, 0, w / 2 + 70 * s, 0);
        lg.addColorStop(0, 'rgba(201,164,94,0)'); lg.addColorStop(.5, '#c9a45e'); lg.addColorStop(1, 'rgba(201,164,94,0)');
        g.fillStyle = lg; g.fillRect(w / 2 - 70 * s, 678 * s, 140 * s, 2 * s);
      } else {
        g.fillStyle = '#0b1d45'; g.font = `500 ${60 * s}px Newsreader, Georgia, serif`;
        g.fillText('Recommendations, limitations and further research', 120 * s, 184 * s);
        const card = (x, y, ww, hh, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect ? g.roundRect(x * s, y * s, ww * s, hh * s, 18 * s) : g.rect(x * s, y * s, ww * s, hh * s); g.fill(); };
        [[120, 250], [640, 250], [120, 572], [640, 572]].forEach(([x, y]) => { card(x, y, 519, 300, '#fffdf8'); g.fillStyle = '#0f2a5f'; g.beginPath(); g.arc((x + 54) * s, (y + 50) * s, 26 * s, 0, 7); g.fill(); g.fillStyle = '#d8dde6'; for (let i = 0; i < 4; i++) g.fillRect((x + 28) * s, (y + 120 + i * 34) * s, (440 - i * 40) * s, 12 * s); });
        card(1220, 250, 580, 278, '#efede6'); card(1220, 550, 580, 302, '#0f2a5f');
      }
    });
  }

  function buildEnvelope() {
    const paper = new THREE.MeshStandardMaterial({ color: 0xe4e8ef, roughness: .66, metalness: 0, envMapIntensity: .32 });
    const paper2 = new THREE.MeshStandardMaterial({ color: 0xc6cdd9, roughness: .7, metalness: 0, envMapIntensity: .3 });
    const paper3 = new THREE.MeshStandardMaterial({ color: 0xf1f3f7, roughness: .62, metalness: 0, envMapIntensity: .36 });
    const linerTex = canvasTex(1024, 640, (g, w, h) => {
      // navy liner printed with a fine digital network: the letter already carries the digital idea
      g.fillStyle = '#0b2050'; g.fillRect(0, 0, w, h);
      let sd = 5; const rr = () => (sd = sd * 16807 % 2147483647) / 2147483647;
      const P = [];
      for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) P.push([(i + .5 + (rr() - .5) * .8) * w / 12, (j + .5 + (rr() - .5) * .8) * h / 8]);
      g.lineWidth = 1.3;
      P.forEach((p, i) => {
        P.map((q, k) => [k, Math.hypot(q[0] - p[0], q[1] - p[1])]).filter(a => a[0] !== i).sort((a, b) => a[1] - b[1]).slice(0, 2).forEach(([k]) => {
          g.strokeStyle = rr() < .25 ? 'rgba(233,210,156,.55)' : 'rgba(127,160,230,.42)';
          g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(P[k][0], P[k][1]); g.stroke();
        });
      });
      P.forEach(p => { const hub = rr() < .12; g.fillStyle = hub ? '#e9d29c' : 'rgba(170,195,245,.8)'; g.beginPath(); g.arc(p[0], p[1], hub ? 4.5 : 2.4, 0, 7); g.fill(); });
    });
    const liner = new THREE.MeshStandardMaterial({ map: linerTex, roughness: .55, metalness: .15, envMapIntensity: .6 });
    const linerB = liner.clone(); linerB.side = THREE.BackSide;
    sealMat = new THREE.MeshStandardMaterial({ color: 0xdcb86e, metalness: 1, roughness: .26, envMapIntensity: 1.25, emissive: 0x7a5b1d, emissiveIntensity: 0 });
    const goldLine = new THREE.LineBasicMaterial({ color: 0xd9b46a, transparent: true, opacity: .9 });
    mats = { paper, paper2, paper3, liner, linerB, goldLine };

    env = new THREE.Group();
    const back = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), liner); env.add(back);
    texOpen = drawLetter('open'); texClose = drawLetter('close');
    letterMat = new THREE.MeshBasicMaterial({ map: texOpen, toneMapped: false });
    letter = new THREE.Mesh(new THREE.PlaneGeometry(2.88, 1.62), letterMat);
    letter.position.set(0, -.12, .012); env.add(letter);
    env.add(tri([-1.6, 1, .02], [-1.6, -1, .02], [0, -.06, .045], paper2));
    env.add(tri([1.6, -1, .02], [1.6, 1, .02], [0, -.06, .045], paper2));
    env.add(tri([-1.6, -1, .03], [1.6, -1, .03], [0, .12, .055], paper));
    env.add(lineOf([[-1.6, -1, .034], [0, .12, .059], [1.6, -1, .034]], goldLine));
    env.add(lineOf([[-1.6, 1, .024], [-1.6, -1, .024], [1.6, -1, .024], [1.6, 1, .024]], goldLine));
    flap = new THREE.Group(); flap.position.set(0, 1, 0); env.add(flap);
    const fa = [-1.6, 0, .06], fb = [0, -1.12, .075], fc = [1.6, 0, .06];
    flap.add(tri(fa, fb, fc, paper3));
    flap.add(tri(fa, fb, fc, linerB));
    flap.add(lineOf([[-1.6, 0, .064], [0, -1.12, .079], [1.6, 0, .064]], goldLine));
    seal = new THREE.Group(); seal.position.set(0, -1.02, .09); flap.add(seal);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(.21, .215, .05, 72), sealMat); disc.rotation.x = Math.PI / 2; seal.add(disc);
    const ringS = new THREE.Mesh(new THREE.TorusGeometry(.15, .011, 12, 72), sealMat); ringS.position.z = .028; seal.add(ringS);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .02, 48), sealMat); inner.rotation.x = Math.PI / 2; inner.position.z = .03; seal.add(inner);
    for (let i = 0; i < 12; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(.008, .035, .012), sealMat);
      const a = i / 12 * Math.PI * 2; b.position.set(Math.cos(a) * .11, Math.sin(a) * .11, .03); b.rotation.z = a + Math.PI / 2; seal.add(b);
    }
    scene.add(env);

    const shTex = canvasTex(256, 64, (g) => {
      const r = g.createRadialGradient(128, 32, 0, 128, 32, 128);
      r.addColorStop(0, 'rgba(1,6,20,.55)'); r.addColorStop(1, 'rgba(1,6,20,0)');
      g.setTransform(1, 0, 0, .25, 0, 24); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    });
    shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
    scene.add(shadow);

    orbit = new THREE.Group(); scene.add(orbit);
    ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.55, .012, 8, 320), new THREE.MeshBasicMaterial({ color: 0xe9d29c, transparent: true, opacity: .9 }));
    ring1.rotation.set(1.22, .32, 0); orbit.add(ring1);
    ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.95, .006, 8, 320), new THREE.MeshBasicMaterial({ color: 0xc8d2e6, transparent: true, opacity: .4 }));
    ring2.rotation.set(1.08, -.48, .2); orbit.add(ring2);
    const gt = glowTex();
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .95 }));
      sp.scale.setScalar(i ? .32 : .5); sp.userData.a = i * 2.1; sp.userData.r = i === 2 ? ring2 : ring1;
      orbit.add(sp); motes.push(sp);
    }
  }

  function placeCover() {
    const p = W2(1505, 556, 0);
    base.pos = p.clone(); base.rot = new THREE.Euler(.14, -.38, .07);
    env.position.copy(p); env.rotation.copy(base.rot); env.scale.setScalar(base.s);
    orbit.position.copy(p); orbit.scale.setScalar(1); orbit.visible = true;
    ring1.material.opacity = .9; ring2.material.opacity = .4;
    motes.forEach(m => { m.material.opacity = .95; });
    shadow.position.set(p.x, p.y - 2.05, -.4); shadow.material.opacity = 1; shadow.visible = true;
    flap.rotation.x = 0; sealMat.emissiveIntensity = 0; seal.scale.setScalar(1);
    if (letter.parent !== env) env.add(letter);
    letter.visible = true;
    letter.position.set(0, -.12, .012); letter.rotation.set(0, 0, 0); letter.scale.setScalar(1);
    letterMat.map = texOpen; letterMat.needsUpdate = true; letterMat.opacity = 1;
    env.visible = true;
  }

  function buildParticles() {
    pMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: { uT: { value: 0 }, uTime: { value: 0 }, uSize: { value: 4 }, uOp: { value: 1 }, uLand: { value: 0 }, uPix: { value: 1 } },
      vertexShader: `
        attribute vec3 aA; attribute vec3 aB; attribute vec3 aC; attribute vec4 aR;
        uniform float uT; uniform float uTime; uniform float uSize; uniform float uPix;
        varying float vP2; varying float vP3; varying float vGlow;
        float io(float t){ return t<.5 ? 4.*t*t*t : 1.-pow(-2.*t+2.,3.)/2.; }
        void main(){
          vec3 sc = aA + (aR.xyz - .5) * vec3(12., 7., 6.);
          float p1 = clamp((uT - aR.w*.3)/.7, 0., 1.);
          float dl = clamp((aA.x + 2.4)/4.8, 0., 1.)*.45;
          float p2 = clamp((uT - 1. - dl)/.55, 0., 1.);
          float p3 = clamp((uT - 2. - aR.w*.35)/.62, 0., 1.);
          float bx = mod(aB.x + uTime*3.2, 15.) - 7.5;
          vec3 st = vec3(bx, aB.y + sin(bx*1.05 + aB.z + uTime*1.6)*.3, sin(aB.z)*.35);
          vec3 p = mix(sc, aA, io(p1));
          p = mix(p, st, io(p2));
          p = mix(p, aC, io(p3));
          vP2 = p2; vP3 = p3; vGlow = 1. - p3;
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * uPix * (mix(1.25, .92, p3)) * (${CZ.toFixed(1)} / -mv.z) * (.75 + aR.y*.5);
        }`,
      fragmentShader: `
        uniform float uOp; uniform float uLand;
        varying float vP2; varying float vP3; varying float vGlow;
        void main(){
          float d = length(gl_PointCoord - .5);
          float a = smoothstep(.5, .12, d);
          vec3 gold = vec3(.96,.84,.6); vec3 ice = vec3(.72,.84,1.); vec3 navy = vec3(.12,.27,.58);
          vec3 c = mix(gold, ice, vP2);
          c = mix(c, navy, uLand);
          c += vGlow * .18 * (1. - uLand) * smoothstep(.3, .0, d);
          gl_FragColor = vec4(c, a * uOp);
        }`
    });
  }
  function setParticles(targets, n) {
    if (pts) { scene.remove(pts); pts.geometry.dispose(); }
    pN = n;
    const A = new Float32Array(n * 3), B = new Float32Array(n * 3), C = new Float32Array(n * 3), Rr = new Float32Array(n * 4);
    FX.reseed(41);
    const rnd = FX.rnd;
    const ew = 4.2, eh = 2.62, ey = .55;
    for (let i = 0; i < n; i++) {
      const k = rnd(); let x, y;
      if (k < .42) { // outline
        const t = rnd() * (2 * ew + 2 * eh);
        if (t < ew) { x = -ew / 2 + t; y = eh / 2; } else if (t < ew + eh) { x = ew / 2; y = eh / 2 - (t - ew); } else if (t < 2 * ew + eh) { x = ew / 2 - (t - ew - eh); y = -eh / 2; } else { x = -ew / 2; y = -eh / 2 + (t - 2 * ew - eh); }
      } else if (k < .64) { // flap V
        const t = rnd(), side = rnd() < .5 ? -1 : 1; x = side * ew / 2 * (1 - t); y = eh / 2 - t * eh * .58;
      } else if (k < .78) { // bottom V
        const t = rnd(), side = rnd() < .5 ? -1 : 1; x = side * ew / 2 * (1 - t); y = -eh / 2 + t * eh * .42;
      } else { x = (rnd() - .5) * ew * .96; y = (rnd() - .5) * eh * .96; }
      A[i * 3] = x + (rnd() - .5) * .03; A[i * 3 + 1] = y + ey + (rnd() - .5) * .03; A[i * 3 + 2] = (rnd() - .5) * .08;
      const lane = Math.floor(rnd() * 7);
      B[i * 3] = rnd() * 15 - 7.5; B[i * 3 + 1] = (lane - 3) * .42 + (rnd() - .5) * .08 + .2; B[i * 3 + 2] = lane * 1.7 + rnd() * .4;
      Rr[i * 4] = rnd(); Rr[i * 4 + 1] = rnd(); Rr[i * 4 + 2] = rnd(); Rr[i * 4 + 3] = rnd();
    }
    // land inside the target rectangles (stage px), proportional to area
    const tot = targets.reduce((s, r) => s + r.w * r.h, 0) || 1;
    let idx = 0;
    targets.forEach((r, ti) => {
      const cnt = ti === targets.length - 1 ? n - idx : Math.round(n * r.w * r.h / tot);
      for (let j = 0; j < cnt && idx < n; j++, idx++) {
        const v = W2(r.x + rnd() * r.w, r.y + rnd() * r.h, 0);
        C[idx * 3] = v.x; C[idx * 3 + 1] = v.y; C[idx * 3 + 2] = 0;
      }
    });
    for (; idx < n; idx++) { C[idx * 3] = A[idx * 3]; C[idx * 3 + 1] = A[idx * 3 + 1] - 6; C[idx * 3 + 2] = 0; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aA', new THREE.BufferAttribute(A, 3));
    g.setAttribute('aB', new THREE.BufferAttribute(B, 3));
    g.setAttribute('aC', new THREE.BufferAttribute(C, 3));
    g.setAttribute('aR', new THREE.BufferAttribute(Rr, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);
    pts = new THREE.Points(g, pMat); pts.frustumCulled = false; pts.visible = false;
    scene.add(pts);
  }

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (idle) {
      tIdle += dt;
      env.position.y = base.pos.y + Math.sin(tIdle * .8) * .07;
      env.rotation.set(base.rot.x + Math.sin(tIdle * .5) * .035, base.rot.y + Math.sin(tIdle * .32) * .11, base.rot.z + Math.sin(tIdle * .4) * .015);
      orbit.rotation.z += dt * .1; orbit.rotation.y = Math.sin(tIdle * .2) * .08;
    }
    motes.forEach(m => {
      m.userData.a += dt * (m.userData.r === ring1 ? .55 : -.4);
      const r = m.userData.r, rad = r.geometry.parameters.radius, a = m.userData.a;
      const v = new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, 0).applyEuler(r.rotation);
      m.position.copy(v);
    });
    if (pts && pts.visible) pMat.uniforms.uTime.value += dt;
    if (fxScene) { if (fxTick) fxTick(dt); R.render(fxScene, fxCam); }
    else R.render(scene, cam);
    if (loops > 0 || idle) requestAnimationFrame(frame); else running = false;
  }
  let running = false;
  function kick() { if (!running && ok) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function hold() { loops++; kick(); }
  const hold_ = hold;
  function release() { loops = Math.max(0, loops - 1); }

  function init(cv) {
    canvas = cv;
    if (!window.THREE) return false;
    try {
      R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      if (!R.getContext()) return false;
    } catch (e) { return false; }
    R.setClearColor(0x000000, 0);
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(FOV, 16 / 9, .05, 100); cam.position.set(0, 0, CZ);
    scene.add(new THREE.HemisphereLight(0xfff8ec, 0x0b1f4a, .34));
    const key = new THREE.DirectionalLight(0xfff4e2, .78); key.position.set(-4, 5, 6); scene.add(key);
    const rim = new THREE.DirectionalLight(0xe9c98a, .7); rim.position.set(5, 1.5, -3); scene.add(rim);
    const fill = new THREE.DirectionalLight(0x9fb6ff, .22); fill.position.set(3, -2, 4); scene.add(fill);
    try { buildEnvMap(); } catch (e) { /* optional */ }
    buildEnvelope(); buildParticles(); placeCover();
    ok = true;
    return true;
  }
  function refreshTextures() { if (!ok) return; texOpen.dispose(); texClose.dispose(); texOpen = drawLetter('open'); texClose = drawLetter('close'); letterMat.map = texOpen; letterMat.needsUpdate = true; }
  function resize(w, h, dpr) { if (!ok) return; R.setPixelRatio(Math.min(dpr || 1, 2)); R.setSize(w, h, false); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; if (pMat) pMat.uniforms.uPix.value = h / 1080 * Math.min(dpr || 1, 2); kick(); }

  /* --- cover idle --- */
  function coverIdle(on) {
    if (!ok) return;
    if (on) { placeCover(); if (pts) pts.visible = false; idle = true; kick(); }
    else idle = false;
  }

  /* --- letter opens into chapter 1 --- */
  function letterOpen(tl, at) {
    const sc = base.s;
    const fillZ = CZ - FILL;
    tl.add(() => { idle = false; hold(); }, at);
    tl.to(env.position, { x: 0, y: -.35, z: 0, duration: 1.1, ease: 'power3.inOut' }, at);
    tl.to(env.rotation, { x: 0, y: 0, z: 0, duration: 1.1, ease: 'power3.inOut' }, at);
    tl.to(env.scale, { x: 1.4, y: 1.4, z: 1.4, duration: 1.1, ease: 'power3.inOut' }, at);
    tl.to(orbit.scale, { x: 1.7, y: 1.7, z: 1.7, duration: 1.1, ease: 'power2.in' }, at);
    tl.to([ring1.material, ring2.material], { opacity: 0, duration: .7 }, at + .2);
    tl.to(motes.map(m => m.material), { opacity: 0, duration: .5 }, at + .2);
    tl.to(shadow.material, { opacity: 0, duration: .6 }, at + .3);
    tl.to(sealMat, { emissiveIntensity: .9, duration: .25, yoyo: true, repeat: 1, ease: 'sine.inOut' }, at + .8);
    tl.add(() => SFX.play('paper'), at + 1.05);
    tl.to(flap.rotation, { x: -Math.PI * 1.04, duration: .95, ease: 'power2.inOut' }, at + 1.05);
    tl.to(letter.position, { y: 1.62, duration: .85, ease: 'power2.out' }, at + 1.75);
    tl.add(() => { scene.attach(letter); SFX.play('whoosh', { dur: 1.1, from: 300, to: 2200, gain: .12 }); }, at + 2.55);
    tl.to(env.position, { y: -5.6, z: -1.5, duration: 1.1, ease: 'power2.in' }, at + 2.55);
    tl.to(env.rotation, { x: .5, duration: 1.1, ease: 'power2.in' }, at + 2.55);
    // letter flies to fill the frame
    const lp = { t: 0 }; let p0, q0, s0;
    tl.to(lp, {
      t: 1, duration: 1.15, ease: 'power3.inOut',
      onStart: () => { p0 = letter.position.clone(); q0 = letter.quaternion.clone(); s0 = letter.scale.x; },
      onUpdate: () => {
        if (!p0) return;
        letter.position.lerpVectors(p0, new THREE.Vector3(0, 0, fillZ), lp.t);
        letter.quaternion.slerpQuaternions(q0, new THREE.Quaternion(), lp.t);
        letter.scale.setScalar(s0 + (1 - s0) * lp.t);
      }
    }, at + 2.6);
    tl.add(() => release(), at + 3.9);
    return at + 3.75; // moment the letter fills the frame
  }

  /* --- slide shrinks into a letter that is sealed --- */
  function letterClose(tl, at, shrink) {
    const dz = CZ - FILL / shrink;
    const envY = -.55, s = 1.4;
    tl.add(() => {
      idle = false; hold(); placeCover();
      orbit.visible = false; shadow.visible = false;
      env.position.set(0, envY, -.2); env.rotation.set(0, 0, 0); env.scale.setScalar(s);
      flap.rotation.x = -Math.PI * 1.04;
      scene.attach(letter);
      letter.position.set(0, 0, dz); letter.rotation.set(0, 0, 0); letter.scale.setScalar(1);
      letterMat.map = texClose; letterMat.needsUpdate = true;
    }, at);
    // letter descends into the envelope mouth
    tl.to(letter.position, { x: 0, y: envY + 1.62 * s, z: -.2 + .012 * s, duration: .9, ease: 'power3.inOut' }, at + .15);
    tl.to(letter.scale, { x: s, y: s, z: s, duration: .9, ease: 'power3.inOut' }, at + .15);
    tl.to(letter.position, { y: envY - .12 * s, duration: .55, ease: 'power2.in', onComplete: () => env.attach(letter) }, at + 1.05);
    tl.add(() => SFX.play('paper'), at + 1.45);
    tl.to(flap.rotation, { x: 0, duration: .7, ease: 'power2.inOut' }, at + 1.5);
    tl.fromTo(seal.scale, { x: 1, y: 1, z: 1 }, { x: 1.25, y: 1.25, z: 1.25, duration: .12, ease: 'power1.out', yoyo: true, repeat: 1 }, at + 2.15);
    tl.add(() => SFX.play('thump', { f: 140, gain: .45 }), at + 2.27);
    tl.to(sealMat, { emissiveIntensity: 1, duration: .2, yoyo: true, repeat: 1 }, at + 2.25);
    tl.to(env.rotation, { y: .55, x: .25, z: -.12, duration: 1.1, ease: 'power2.in' }, at + 2.6);
    tl.to(env.position, { x: 3.5, y: 1.6, z: -7, duration: 1.1, ease: 'power2.in' }, at + 2.6);
    tl.add(() => SFX.play('whoosh', { dur: 1, from: 1800, to: 300, gain: .1 }), at + 2.6);
    tl.add(() => release(), at + 3.8);
    return at + 3.7;
  }

  /* --- letter becomes a signal, then data --- */
  function digital(tl, at, targets, lite) {
    setParticles(targets, lite ? 3800 : 9000);
    const u = pMat.uniforms;
    tl.add(() => { idle = false; env.visible = false; letter.visible = false; orbit.visible = false; shadow.visible = false; u.uT.value = 0; u.uOp.value = 0; u.uLand.value = 0; u.uSize.value = 4.2; pts.visible = true; hold(); }, at);
    tl.to(u.uOp, { value: 1, duration: .5 }, at);
    tl.to(u.uT, { value: 1, duration: 1.15, ease: 'power2.out' }, at);
    tl.add(() => SFX.play('digital'), at + 1.4);
    tl.to(u.uT, { value: 2, duration: 1.05, ease: 'sine.inOut' }, at + 1.45);
    tl.to(u.uT, { value: 3, duration: 1.1, ease: 'power2.inOut' }, at + 2.55);
    tl.to(u.uLand, { value: 1, duration: .7 }, at + 2.95);
    tl.to(u.uSize, { value: 3.4, duration: .7 }, at + 2.95);
    tl.to(u.uOp, { value: 0, duration: .45 }, at + 3.75);
    tl.add(() => { pts.visible = false; env.visible = true; letter.visible = true; release(); }, at + 4.2);
    return at + 3.65; // particles have landed
  }


  /* ---------- A. Digital light wave: a silk wave of navy, silver and gold expands toward the viewer ---------- */
  let waveMat = null, waveScene = null, orthoCam = null;
  function buildWave() {
    orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    waveMat = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uA: { value: 0 }, uB: { value: 0 }, uT: { value: 0 }, uAsp: { value: 16 / 9 }, uO: { value: new THREE.Vector2(-.12, -.22) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `
        precision highp float;
        uniform float uA, uB, uT, uAsp; uniform vec2 uO; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
        float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= .5; } return v; }
        void main(){
          vec2 p = vec2(vUv.x * uAsp, vUv.y), o = vec2(uO.x * uAsp, uO.y), d = p - o;
          float r = length(d), ang = atan(d.y, d.x);
          float n = fbm(vec2(ang * 3.2 + 2.0, r * 1.6 - uT * .5)) - .5;
          float rr = r + n * .20;
          float e1 = uA - rr, e2 = uB - rr;
          float cover = smoothstep(0., .01, e1), hole = smoothstep(0., .01, e2);
          float a = cover * (1. - hole);
          float flow = fbm(p * 2.6 + vec2(uT * .15, -uT * .1));
          float band = sin(rr * 34. - uT * 2.6 + flow * 5.);
          float band2 = sin(rr * 8. - uT * 1.2 + n * 9.);
          vec3 col = mix(vec3(.020, .055, .150), vec3(.050, .135, .340), smoothstep(-.6, 1., band2));
          col += vec3(.62, .69, .82) * pow(max(band, 0.), 60.) * .30 + vec3(.40, .48, .66) * pow(max(band, 0.), 8.) * .06;
          col += vec3(.18, .42, 1.) * pow(max(band2, 0.), 7.) * .16;
          col += vec3(.90, .78, .52) * pow(max(sin(rr * 30. - uT * 2.6 + flow * 7. + 1.7), 0.), 80.) * .22;
          float g1 = exp(-pow(e1 * 40., 2.)), g1b = exp(-pow(e1 * 11., 2.));
          float g2 = exp(-pow(e2 * 40., 2.)), g2b = exp(-pow(e2 * 11., 2.));
          vec3 rim = vec3(.98, .80, .48) * g1 * .85 + vec3(.25, .45, 1.) * g1b * .30
                   + vec3(.98, .80, .48) * g2 * .8 + vec3(.40, .62, 1.) * g2b * .25;
          col += rim;
          float alpha = max(a, max((g1 * .9 + g1b * .35) * (1. - hole), (g2 * .9 + g2b * .3) * cover));
          gl_FragColor = vec4(col, clamp(alpha, 0., 1.));
        }`
    });
    waveScene = new THREE.Scene();
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), waveMat); q.frustumCulled = false; waveScene.add(q);
  }
  /* returns {cover, reveal}: when the screen is fully covered, and when it is fully clear again */
  function wave(tl, at, o) {
    o = o || {};
    if (!waveMat) buildWave();
    const u = waveMat.uniforms, inD = o.inD || 1.25, hold = o.hold || 1.3, outD = o.outD || 1.15, R2 = 2.75;
    tl.add(() => { idle = false; env.visible = false; orbit.visible = false; shadow.visible = false; u.uA.value = 0; u.uB.value = 0; u.uT.value = 0; fxScene = waveScene; fxCam = orthoCam; fxTick = dt => { u.uT.value += dt; }; hold_(); }, at);
    tl.to(u.uA, { value: R2, duration: inD, ease: 'power2.in' }, at);
    tl.to(u.uB, { value: R2, duration: outD, ease: 'power2.inOut' }, at + inD + hold);
    tl.add(() => { fxScene = null; fxTick = null; env.visible = true; release(); }, at + inD + hold + outD + .05);
    return { cover: at + inD * .92, reveal: at + inD + hold, end: at + inD + hold + outD };
  }

  /* ---------- E. Postal network zoom: the camera flies through a 3D network of points ---------- */
  let zScene = null, zCam = null, zBg = null, zFlash = null, zPts = null, zLines = null;
  function buildZoom() {
    zScene = new THREE.Scene();
    zCam = new THREE.PerspectiveCamera(60, 16 / 9, .1, 200);
    zScene.fog = new THREE.FogExp2(0x061636, .028);
    let sd = 9; const rr = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    const N = 900, P = [];
    for (let i = 0; i < N; i++) {
      const z = -rr() * 150 + 6, a = rr() * Math.PI * 2, rad = 2.2 + Math.pow(rr(), .7) * 13;
      P.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad * .62, z));
    }
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    P.forEach((v, i) => {
      pos.set([v.x, v.y, v.z], i * 3);
      const k = rr(); const c = k < .12 ? [1, .86, .58] : (k < .4 ? [.45, .62, 1] : [.82, .87, .96]);
      col.set(c, i * 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const dot = canvasTex(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); });
    zPts = new THREE.Points(g, new THREE.PointsMaterial({ size: .5, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1 }));
    zScene.add(zPts);
    // links between near neighbours
    const seg = [], sc = [];
    for (let i = 0; i < N; i++) {
      let best = [], bi = [];
      for (let j = Math.max(0, i - 60); j < Math.min(N, i + 60); j++) {
        if (j === i) continue; const d = P[i].distanceToSquared(P[j]); if (d < 22) { best.push(d); bi.push(j); }
      }
      bi.slice(0, 2).forEach(j => { if (j > i) { seg.push(P[i].x, P[i].y, P[i].z, P[j].x, P[j].y, P[j].z); const gold = rr() < .15; const c = gold ? [.85, .7, .42] : [.32, .45, .78]; sc.push(...c, ...c); } });
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(seg), 3)); lg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sc), 3));
    zLines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
    zScene.add(zLines);
    zBg = new THREE.Mesh(new THREE.PlaneGeometry(400, 260), new THREE.MeshBasicMaterial({ color: 0x061636, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    zBg.renderOrder = -1;
    zFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false }));
    zFlash.renderOrder = 10;
    zScene.add(zCam); zCam.add(zBg); zBg.position.z = -150; zCam.add(zFlash); zFlash.position.z = -2;
  }
  /* returns {covered, card, flash, end} */
  function zoom(tl, at, o) {
    o = o || {};
    if (!zScene) buildZoom();
    const D = o.dur || 3.6;
    const st = { z: 8, roll: 0 };
    tl.add(() => {
      idle = false; zCam.position.set(0, 0, 8); zCam.rotation.set(0, 0, 0);
      zBg.material.opacity = 0; zFlash.material.opacity = 0; zFlash.scale.setScalar(.2); zPts.material.opacity = 0; zLines.material.opacity = 0;
      fxScene = zScene; fxCam = zCam; fxTick = () => { zCam.position.z = st.z; zCam.rotation.z = st.roll; }; hold_();
    }, at);
    tl.to(zPts.material, { opacity: 1, duration: .6 }, at);
    tl.to(zLines.material, { opacity: .55, duration: .8 }, at + .1);
    tl.to(zBg.material, { opacity: 1, duration: .7, ease: 'power2.in' }, at + .25);
    tl.to(st, { z: -128, roll: .5, duration: D, ease: 'power2.inOut' }, at);
    tl.to(zFlash.material, { opacity: 1, duration: .45, ease: 'power2.in' }, at + D - .55);
    tl.to(zFlash.scale, { x: 9, y: 9, z: 9, duration: .55, ease: 'power3.in' }, at + D - .55);
    tl.add(() => { fxScene = null; fxTick = null; release(); }, at + D + .9);
    return { covered: at + .95, flash: at + D - .1, end: at + D + .85 };
  }

  function stopAll() { idle = false; loops = 0; fxScene = null; fxTick = null; }
  return { init, resize, coverIdle, letterOpen, letterClose, digital, wave, zoom, refreshTextures, stopAll, get ok() { return ok; } };
})();
