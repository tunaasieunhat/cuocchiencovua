/* Sân khấu: renderer, ánh sáng, máy quay, chuyển động (tween), hạt và hiệu ứng. */
(function () {
  const T = THREE, { V, ramp } = HV.sculpt;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const E = {
    lin: (t) => t, out: (t) => 1 - Math.pow(1 - t, 3), in: (t) => t * t * t, io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    back: (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), bounce: (t) => { const n = 7.56, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + 0.75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + 0.9375 : n * (t -= 2.625 / d) * t + 0.984; },
  };
  const St = (HV.stage = { E, clamp });
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  St.reduce = reduce;

  let R, scene, cam, sun, hemi, tweens = [], last = 0, acc = 0, hooks = [], activeUntil = 0;
  St.time = 0; St.speed = 1; St.skip = false; St.lite = false;

  St.init = function (el) {
    R = St.R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.localClippingEnabled = true;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; el.appendChild(R.domElement);
    scene = St.scene = new T.Scene(); cam = St.cam = new T.PerspectiveCamera(32, 1, 0.1, 160);
    sun = new T.DirectionalLight('#fff', 2); sun.position.set(-5, 10, 5.5); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); const s = sun.shadow.camera; s.left = s.bottom = -6.6; s.right = s.top = 6.6; s.near = 1; s.far = 26; sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
    hemi = new T.HemisphereLight('#fff', '#ccc', 1.1); scene.add(sun, hemi); St.sun = sun;
    St.sparks = new Parts(700); St.motes = new Parts(110); scene.add(St.sparks.o, St.motes.o);
    addEventListener('resize', St.resize); St.resize();
    document.addEventListener('visibilitychange', () => { last = 0; });
    requestAnimationFrame(loop);
  };
  St.resize = function () {
    const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, St.lite ? 1.1 : 2)); R.setSize(w, h); cam.aspect = w / h; St.W = w; St.H = h; rig.dirty = true; St.wake();
  };
  St.quality = function (lite) { St.lite = lite; sun.castShadow = !lite; R.shadowMap.needsUpdate = true; scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); St.resize(); };
  St.light = (x, z) => { const l = Math.hypot(x, z) || 1, cx = x / l, cz = z / l; sun.position.set(cx * 5.5 - cz * 5, 10, cz * 5.5 + cx * 5); R.shadowMap.needsUpdate = true; };   // nắng luôn chiếu từ phía người xem
  St.wake = (ms) => { activeUntil = Math.max(activeUntil, performance.now() + (ms || 1200)); };
  St.hook = (f) => hooks.push(f);

  // ---------- Vòng lặp: 60 hình/giây khi có chuyển động, 30 khi đứng yên cho máy đỡ nóng ----------
  let slow = 0, frames = 0;
  function loop(t) {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    const busy = tweens.length > 0 || performance.now() < activeUntil || St.shotOn;
    if (!last) last = t; const raw = t - last;
    if (!busy && raw < 31) return;
    last = t; const real = Math.min(raw / 1000, 0.05), dt = real * St.speed; St.time += dt;
    if (busy && raw > 0) { frames++; if (raw > 45) slow++; if (frames > 150) { if (slow > 100 && !St.lite && St.onSlow) St.onSlow(); frames = slow = 0; } }
    for (const w of tweens.slice()) { w.t += (w.real ? real : dt); const k = St.skip ? 1 : clamp(w.t / w.d, 0, 1); w.f(w.e(k), k); if (k >= 1) { tweens.splice(tweens.indexOf(w), 1); w.r(); } }
    for (const h of hooks) h(dt, St.time, real);
    rigUpdate(real); St.sparks.update(dt); St.motes.update(dt); fxUpdate(dt);
    if (busy) R.shadowMap.needsUpdate = true;
    R.render(scene, cam);
  }
  St.tw = (d, f, e, real) => new Promise((r) => { if (St.skip || d <= 0) { f(1, 1); r(); return; } tweens.push({ t: 0, d, f, e: e || E.io, r, real }); });
  St.wait = (d, real) => St.tw(d, () => {}, E.lin, real);

  // ---------- Máy quay ----------
  const rig = (St.rig = { az: 0, el: 1, zoom: 1, gaz: 0, gel: 1, gzoom: 1, dirty: true, dist: 14, ox: 0, oy: 0, inset: [0, 0, 0, 0], shake: 0, fx: 0, fz: 0, gfx: 0, gfz: 0, box: 4.6, high: 1.15 });
  const tmp = V(0, 0, 0);
  function fit(az, el) {                                   // khoảng cách để bàn cờ vừa khung an toàn
    const [it, ir, ib, il] = rig.inset, sw = Math.max(80, St.W - il - ir), sh = Math.max(80, St.H - it - ib), th = Math.tan((cam.fov * Math.PI) / 360), pts = [], B = rig.box;
    for (const x of [-B, B]) for (const z of [-B, B]) pts.push([x, 0, z], [x * 0.86, rig.high, z * 0.86]);
    const ce = Math.cos(el), se = Math.sin(el), ca = Math.cos(az), sa = Math.sin(az), dir = [ce * sa, se, ce * ca], right = [ca, 0, -sa], up = [-se * sa, ce, -se * ca];
    const ext = (d) => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { const dz = d - (p[0] * dir[0] + p[1] * dir[1] + p[2] * dir[2]); if (dz < 0.5) return null; const X = (p[0] * right[0] + p[2] * right[2]) / (dz * th * cam.aspect), Y = (p[0] * up[0] + p[1] * up[1] + p[2] * up[2]) / (dz * th); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } return [x0, x1, y0, y1]; };
    let lo = 6, hi = 60; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2, e = ext(m); if (!e || (e[1] - e[0]) * St.W / 2 > sw || (e[3] - e[2]) * St.H / 2 > sh) lo = m; else hi = m; }
    const e = ext(hi);
    return { d: hi, ox: ((e[0] + e[1]) / 2) * St.W / 2 - (il - ir) / 2, oy: -((e[2] + e[3]) / 2) * St.H / 2 - (it - ib) / 2 };
  }
  function rigUpdate(dt) {
    const k = 1 - Math.exp(-dt * 7); let moving = false;
    for (const [a, b] of [['az', 'gaz'], ['el', 'gel'], ['zoom', 'gzoom'], ['fx', 'gfx'], ['fz', 'gfz']]) { const d = rig[b] - rig[a]; if (Math.abs(d) > 0.0005) { rig[a] += d * k; rig.dirty = moving = true; } }
    if (rig.dirty) { rig.f = fit(rig.az, rig.el); rig.dirty = false; if (rig.snap) { rig.dist = rig.f.d; rig.ox = rig.f.ox; rig.oy = rig.f.oy; rig.snap = false; } }
    const f = rig.f; for (const [a, v] of [['dist', f.d], ['ox', f.ox], ['oy', f.oy]]) { const d = v - rig[a]; if (Math.abs(d) > 0.002) { rig[a] += d * k; moving = true; } }
    if (moving) St.wake(100);
    let sx = 0, sy = 0; if (rig.shake > 0.001) { rig.shake *= Math.exp(-dt * 6); sx = (Math.random() - 0.5) * rig.shake; sy = (Math.random() - 0.5) * rig.shake; St.wake(100); }
    if (St.shotOn) { const s = St.shot; if (s.off) cam.setViewOffset(St.W, St.H, s.off[0], s.off[1], St.W, St.H); else cam.clearViewOffset(); cam.position.set(s.p.x + sx, s.p.y + sy, s.p.z); if (cam.fov !== s.fov) { cam.fov = s.fov; cam.updateProjectionMatrix(); } cam.up.set(Math.sin(s.roll || 0), Math.cos(s.roll || 0), 0); cam.lookAt(s.l.x + sx, s.l.y + sy, s.l.z); if (clipD) { cam.getWorldDirection(clipV); St.clip.set(clipV, -clipV.dot(cam.position) - clipD); } return; }
    cam.up.set(0, 1, 0); if (cam.fov !== 32) cam.fov = 32;
    const d = rig.dist * rig.zoom, ce = Math.cos(rig.el);
    cam.position.set(d * ce * Math.sin(rig.az) + sx + rig.fx, d * Math.sin(rig.el) + sy, d * ce * Math.cos(rig.az) + rig.fz);
    if (rig.el > 1.5) cam.up.set(-Math.sin(rig.az), 0, -Math.cos(rig.az)); cam.lookAt(sx + rig.fx, sy, rig.fz);
    cam.setViewOffset(St.W, St.H, rig.ox / rig.zoom, rig.oy / rig.zoom, St.W, St.H);
  }
  St.shot = { p: V(0, 5, 10), l: V(0, 0, 0), fov: 32, roll: 0 }; St.shotOn = false;
  /* Trong cảnh quay, bỏ phần đồ trang trí (cây, nhà, người tuyết…) đứng gần ống kính hơn n, để không che nhân vật */
  St.clip = new T.Plane(new T.Vector3(0, 1, 0), 1e6); let clipD = 0; const clipV = new T.Vector3();
  St.near = (n) => { clipD = n; if (!n) St.clip.set(clipV.set(0, 1, 0), 1e6); };
  St.cut = (p, l, fov, roll, off) => { St.near(0); St.shotOn = true; St.shot.off = off || null; St.shot.p.set(...p); St.shot.l.set(...l); St.shot.fov = fov || 32; St.shot.roll = roll || 0; };
  St.fly = (p, l, d, e, o) => { o = o || {}; const s = St.shot; if (!St.shotOn) { s.p.copy(cam.position); const f = V(0, 0, -1).applyQuaternion(cam.quaternion); s.l.copy(cam.position).addScaledVector(f, cam.position.length()); s.fov = cam.fov; s.roll = 0; s.off = null; St.shotOn = true; } const p0 = s.p.clone(), l0 = s.l.clone(), p1 = V(...p), l1 = V(...l), f0 = s.fov, r0 = s.roll; return St.tw(d, (k) => { s.p.lerpVectors(p0, p1, k); s.l.lerpVectors(l0, l1, k); if (o.fov) s.fov = f0 + (o.fov - f0) * k; if (o.roll !== undefined) s.roll = r0 + (o.roll - r0) * k; }, e || E.io, o.real); };
  St.shotEnd = () => { St.near(0); St.shotOn = false; St.shot.off = null; rig.snap = true; rig.dirty = true; };
  St.project = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * St.W, (1 - p.y) / 2 * St.H]; };
  St.ray = (x, y) => { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2((x / St.W) * 2 - 1, 1 - (y / St.H) * 2), cam); return r.ray; };
  // khoảng cách máy quay để nhìn thấy bề ngang w và bề cao h
  St.need = (w, h, fov) => { const t = Math.tan(((fov || 32) * Math.PI) / 360); return Math.max(h / 2 / t, w / 2 / (t * cam.aspect)); };

  // ---------- Hệ hạt: 0 tròn, 1 sao lấp lánh, 2 cánh hoa, 3 mảnh vuông, 4 khói, 5 bông tuyết, 6 kẹo bạc hà ----------
  class Parts {
    constructor(n) {
      this.n = n; this.i = 0; this.l = []; const g = new T.BufferGeometry(); this.a = { position: new Float32Array(n * 3), aCol: new Float32Array(n * 4), aDat: new Float32Array(n * 3) };
      g.setAttribute('position', new T.BufferAttribute(this.a.position, 3)); g.setAttribute('aCol', new T.BufferAttribute(this.a.aCol, 4)); g.setAttribute('aDat', new T.BufferAttribute(this.a.aDat, 3)); this.g = g;
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 500 } },
        vertexShader: 'attribute vec4 aCol; attribute vec3 aDat; varying vec4 c; varying vec2 d; uniform float px; void main(){ c=aCol; d=aDat.yz; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(aDat.x*px/-p.z, 240.); }',
        fragmentShader: `varying vec4 c; varying vec2 d; void main(){ vec2 u=gl_PointCoord*2.-1.; float s=sin(d.x),k=cos(d.x); u=vec2(k*u.x-s*u.y,s*u.x+k*u.y); float a=0.; vec3 col=c.rgb; float r=length(u); int t=int(d.y+.5);
          if(t==0) a=smoothstep(1.,.75,r); else if(t==1){ float q=abs(u.x)*abs(u.y); a=smoothstep(.055,.03,q)*smoothstep(1.,.7,r); col=mix(vec3(1.),col,smoothstep(0.,.55,r)); } else if(t==2){ vec2 e=vec2(u.x*1.9,u.y+u.x*u.x*.9); a=smoothstep(1.,.88,length(e)); col*=mix(1.,.84,step(0.,u.x)); } else if(t==3) a=step(max(abs(u.x),abs(u.y)),.68); else if(t==5){ float th=atan(u.y,u.x), q=abs(sin(3.*th))*r, w=abs(cos(3.*th))*r; a=max(smoothstep(.2,.1,q),smoothstep(.09,.03,abs(w+q*1.1-.62))*step(q,.42))*smoothstep(1.,.86,r); } else if(t==6){ a=smoothstep(1.,.88,r); col=mix(vec3(1.),col,smoothstep(-.25,.25,sin(5.*atan(u.y,u.x)+r*4.5))); } else { a=smoothstep(1.,.93,r); col=mix(col,col*.72,smoothstep(.5,.6,length(u-vec2(-.25,-.25))-.35)); }
          if(a*c.a<.02) discard; gl_FragColor=vec4(col,a*c.a); #include <colorspace_fragment>\n }` });
      m.fragmentShader = m.fragmentShader.replace('#include', '\n#include'); this.m = m; this.o = new T.Points(g, m); this.o.frustumCulled = false; this.o.renderOrder = 5;
    }
    add(p) { const q = Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, s: 0.1, s1: 0, life: 1, t: 0, rot: Math.random() * 6, vr: 0, shape: 0, a: 1, col: '#fff' }, p); q.c = new T.Color(q.col); if (this.l.length >= this.n) this.l.shift(); this.l.push(q); }
    update(dt) {
      const l = this.l, { position: P, aCol: C, aDat: D } = this.a; let j = 0;
      for (let i = 0; i < l.length; i++) { const q = l[i]; q.t += dt; if (q.t >= q.life) continue; const dr = Math.exp(-q.drag * dt); q.vx *= dr; q.vy = q.vy * dr - q.g * dt; q.vz *= dr; if (q.sway) { q.x += Math.sin(q.t * 1.7 + q.rot) * q.sway * dt; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rot += q.vr * dt; if (q.floor !== undefined && q.y < q.floor) { q.y = q.floor; q.vy *= -0.35; q.vx *= 0.6; q.vz *= 0.6; }
        const k = q.t / q.life, a = q.a * (q.fadeIn && k < 0.15 ? k / 0.15 : 1) * (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1); P[j * 3] = q.x; P[j * 3 + 1] = q.y; P[j * 3 + 2] = q.z; C[j * 4] = q.c.r; C[j * 4 + 1] = q.c.g; C[j * 4 + 2] = q.c.b; C[j * 4 + 3] = a; D[j * 3] = (q.s + (q.s1 ? (q.s1 - q.s) * k : 0)) * 2; D[j * 3 + 1] = q.rot; D[j * 3 + 2] = q.shape; l[j++] = q; }
      l.length = j; this.g.setDrawRange(0, j); this.m.uniforms.px.value = (R.domElement.height) / 2 / Math.tan((cam.fov * Math.PI) / 360); for (const k in this.a) this.g.attributes[k].needsUpdate = true;
    }
  }

  // ---------- Hiệu ứng ----------
  const fx = []; function fxUpdate(dt) { for (const f of fx.slice()) { f.t += dt; const k = Math.min(1, f.t / f.d); f.f(k, dt); if (k >= 1 || St.skip) { fx.splice(fx.indexOf(f), 1); scene.remove(f.o); if (f.done) f.done(); } } if (fx.length) St.wake(100); }
  const run = (o, d, f, done) => { scene.add(o); f(0, 0); fx.push({ o, d, f, t: 0, done }); return o; };
  const basic = (col, o) => new T.MeshBasicMaterial(Object.assign({ color: col, transparent: true, depthWrite: false, side: T.DoubleSide }, o));
  const FX = (St.fx = { run });
  const R2 = () => Math.random() - 0.5;
  FX.burst = (p, col, n, o) => { o = o || {}; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random(), v = (o.v || 2.6) * (0.4 + Math.random() * 0.8); St.sparks.add({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v * (1 - u * 0.5), vz: Math.sin(a) * v * (1 - u * 0.5), vy: (u * 1.1 + 0.1) * v, g: o.g === undefined ? 5 : o.g, drag: 1.8, s: (o.s || 0.09) * (0.6 + Math.random() * 0.8), life: (o.life || 0.7) * (0.6 + Math.random() * 0.7), shape: o.shape === undefined ? 1 : o.shape, col: Array.isArray(col) ? col[i % col.length] : col, vr: R2() * 10 }); } };
  FX.puff = (p, n, col, v) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + Math.random() * 0.4; St.sparks.add({ x: p.x + Math.cos(a) * 0.12, y: p.y + 0.08, z: p.z + Math.sin(a) * 0.12, vx: Math.cos(a) * (v || 1.1), vz: Math.sin(a) * (v || 1.1), vy: 0.3 + Math.random() * 0.4, drag: 3, s: 0.09 + Math.random() * 0.07, s1: 0.02, life: 0.45 + Math.random() * 0.2, shape: 4, col: col || '#ffffff', rot: 0 }); } };
  FX.trail = (p, col, s) => St.sparks.add({ x: p.x + R2() * 0.2, y: p.y + Math.random() * 0.7, z: p.z + R2() * 0.2, vy: 0.3, s: s || 0.07, life: 0.5, shape: 1, col, vr: 3 });
  const ringG = new T.RingGeometry(0.82, 1, 48); ringG.rotateX(-Math.PI / 2);
  FX.ring = (p, col, r, d) => { const m = basic(col), o = new T.Mesh(ringG, m); o.position.set(p.x, p.y + 0.03, p.z); run(o, d || 0.5, (k) => { o.scale.setScalar(0.1 + r * E.out(k)); m.opacity = 1 - k * k; }); };
  const slashG = (() => { const g = new T.BufferGeometry(), p = [], a = [], ix = [], n = 26; for (let i = 0; i <= n; i++) { const t = i / n, an = -1.25 + t * 2.7, w = Math.sin(t * Math.PI) * 0.34; p.push(Math.cos(an), Math.sin(an), 0, Math.cos(an) * (1 - w), Math.sin(an) * (1 - w), 0); a.push(t, 1, t, 0); if (i < n) { const j = i * 2; ix.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(a, 2)); g.setIndex(ix); return g; })();
  FX.slash = (p, yaw, col, r, tilt, d) => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { k: { value: 0 }, c: { value: new T.Color(col) } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float k; uniform vec3 c; void main(){ float h=k*1.7; float a=smoothstep(h,h-.12,1.-u.x)*smoothstep(h-1.0,h-.45,1.-u.x)*(1.-k*k); if(a<.02)discard; gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.55,.95,u.y)),a);\n#include <colorspace_fragment>\n}' }); const o = new T.Mesh(slashG, m); o.position.set(p.x, p.y, p.z); o.rotation.set(0, yaw - Math.PI / 2, 0); const h = new T.Group(); h.add(o); o.rotateX(tilt || 0); o.scale.setScalar(r); run(h, d || 0.32, (k) => { m.uniforms.k.value = k; }); };
  let circT; function circleTex() { if (circT) return circT; const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.translate(256, 256); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 7; for (const r of [245, 214, 128]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.lineWidth = 5; for (let q = 0; q < 2; q++) { x.beginPath(); for (let i = 0; i <= 3; i++) { const a = (i / 3) * 6.283 + q * 1.047; x.lineTo(Math.cos(a) * 214, Math.sin(a) * 214); } x.stroke(); } for (let i = 0; i < 24; i++) { x.save(); x.rotate((i / 24) * 6.283); x.fillRect(-3, -240, 6, i % 2 ? 14 : 21); x.restore(); } for (let i = 0; i < 6; i++) { x.save(); x.rotate((i / 6) * 6.283); x.beginPath(); x.arc(0, -170, 17, 0, 7); x.stroke(); x.restore(); } return (circT = new T.CanvasTexture(c)); }
  FX.circle = (p, col, r, d, y) => { const m = basic(col, { map: circleTex() }), o = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m); o.position.set(p.x, (y || 0) + 0.04, p.z); run(o, d, (k, dt) => { o.rotation.y += dt * 1.8; const q = Math.min(1, k * 5); o.scale.setScalar(r * E.back(q)); m.opacity = k > 0.8 ? (1 - k) * 5 : 1; }); return o; };
  FX.beam = (p, col, r, d) => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { a: { value: 1 }, c: { value: new T.Color(col) } }, vertexShader: 'varying vec2 u; varying float f; void main(){u=uv; vec4 q=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); f=abs(dot(n,normalize(-q.xyz))); gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec2 u; varying float f; uniform float a; uniform vec3 c; void main(){ float k=pow(f,1.4)*a*(1.-u.y*u.y*.75); gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.45,1.,f)),k);\n#include <colorspace_fragment>\n}' }); const o = new T.Mesh(new T.CylinderGeometry(1, 1, 9, 28, 1, true), m); o.position.set(p.x, 4.5, p.z); run(o, d, (k) => { const w = k < 0.15 ? E.out(k / 0.15) : k > 0.65 ? 1 - E.in((k - 0.65) / 0.35) : 1; o.scale.set(r * w + 0.001, 1, r * w + 0.001); m.uniforms.a.value = Math.min(1, w + 0.2); }); };
  const starG = HV.sculpt.G.star(5, 0.2, 0.45, 0.05);
  FX.star = (from, to, col, d) => { const o = new T.Mesh(starG, basic(col, { opacity: 1 })); return new Promise((r) => run(o, d, (k) => { o.position.lerpVectors(from, to, E.in(k) * 0.6 + k * 0.4); o.rotation.z += 0.25; o.rotation.y += 0.1; if (k < 1 && Math.random() < 0.6) St.sparks.add({ x: o.position.x, y: o.position.y, z: o.position.z, s: 0.08, life: 0.35, shape: 1, col }); }, r)); };
  FX.spikes = (p, col, n) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28, h = 0.7 + Math.random() * 0.5, o = new T.Mesh(new T.ConeGeometry(0.13, h, 5), new T.MeshToonMaterial({ color: col, gradientMap: ramp })); const r = 0.5 + Math.random() * 0.15; o.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); run(o, 1.5, (k) => { const q = k < 0.12 ? E.out(k / 0.12) : k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1; o.position.set(p.x + Math.cos(a) * r, h * (q - 0.55), p.z + Math.sin(a) * r); }); } };
  // Vỡ vụn: lấy mẫu đỉnh và màu của nhân vật thành các mảnh sáng
  const shardG = new T.TetrahedronGeometry(1, 0);
  FX.shatter = (hero, n, o) => {
    o = o || {}; hero.root.updateMatrixWorld(true); const src = [hero.torso, hero.head, hero.arm]; if (!o.noHat && hero.hat) src.push(hero.hat);
    const m = new T.InstancedMesh(shardG, new T.MeshBasicMaterial({ transparent: true }), n), it = [], c = new T.Color(), v = V(0, 0, 0), M = new T.Matrix4(), Q = new T.Quaternion(), Eu = new T.Euler(), S = V(0, 0, 0), ctr = V(hero.root.position.x, hero.root.position.y + 0.45, hero.root.position.z), dir = o.dir || V(0, 0, 0);
    for (let i = 0; i < n; i++) { const s = src[i % src.length], g = s.geometry, j = (Math.random() * g.attributes.position.count) | 0; v.fromBufferAttribute(g.attributes.position, j).applyMatrix4(s.matrixWorld); c.fromBufferAttribute(g.attributes.color, j); if (o.light) c.lerp(new T.Color(o.light), Math.random() * 0.45); m.setColorAt(i, c); const d = v.clone().sub(ctr); it.push({ p: v.clone(), v: d.multiplyScalar(2.2 + Math.random() * 3).addScaledVector(dir, 1.5 + Math.random() * 2).add(V(R2(), 0.8 + Math.random() * 1.8, R2())), r: [R2() * 14, R2() * 14], s: 0.022 + Math.random() * 0.045, e: V(R2() * 6, R2() * 6, 0) }); }
    m.frustumCulled = false; const D = o.d || 0.8, rise = o.rise || 0; let tt = 0;
    run(m, D, (k, dt) => { tt += dt; for (let i = 0; i < n; i++) { const q = it[i], dr = Math.exp(-dt * (rise ? 2.6 : 1.2)); q.v.multiplyScalar(dr); q.v.y += (rise ? rise : -7) * dt; q.p.addScaledVector(q.v, dt); if (!rise && q.p.y < 0.03) { q.p.y = 0.03; q.v.y *= -0.3; q.v.x *= 0.7; q.v.z *= 0.7; } q.e.x += q.r[0] * dt; q.e.y += q.r[1] * dt; Eu.set(q.e.x, q.e.y, 0); M.compose(q.p, Q.setFromEuler(Eu), S.setScalar(q.s * (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1) + 0.0001)); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; }, () => m.dispose());
  };

  // ---------- Đổi bàn cờ ----------
  St.setBoard = function (b) {
    if (St.world) scene.remove(St.world.group); const w = (St.world = HV.world.build(b)); scene.add(w.group); St.board = b;
    sun.color.set(b.sun); sun.intensity = b.sunI; hemi.color.set(b.hemi[0]); hemi.groundColor.set(b.hemi[1]); hemi.intensity = b.hemi[2]; R.setClearColor(b.under); St.motes.l.length = 0; for (let i = 0; i < 70; i++) mote(true); St.wake();
  };
  function mote(any) { const b = St.board, up = b.id === 'volcano' || b.id === 'neon', y = any ? Math.random() * 6 - 0.5 : up ? -0.5 : 6, fl = Math.random() < 0.4; St.motes.add({ x: R2() * 17, y, z: R2() * 17, vx: b.mote === 'petal' ? 0.35 : 0.05, vy: up ? 0.35 + Math.random() * 0.4 : b.mote === 'spark' ? 0.04 : -0.45 - Math.random() * 0.35, sway: 0.4, s: b.mote === 'petal' ? 0.075 : b.mote === 'snow' ? 0.045 : b.mote === 'flake' ? (fl ? 0.085 : 0.045) : 0.05, life: 7 + Math.random() * 5, shape: b.mote === 'petal' ? 2 : b.mote === 'snow' ? 0 : b.mote === 'flake' ? (fl ? 5 : 0) : 1, col: b.moteC[(Math.random() * b.moteC.length) | 0], vr: b.mote === 'petal' ? 1.2 : 0.3, a: b.mote === 'snow' || b.mote === 'flake' ? 0.95 : 0.85, fadeIn: 1 }); }
  St.hook(() => { if (St.board && !reduce && St.motes.l.length < 80 && Math.random() < 0.5) mote(St.board.mote === 'spark'); });

  // ---------- Chân dung nhân vật cho giao diện ----------
  let ps, pc, prt; const pcache = {};
  St.portrait = function (style, team, kind, ex, size) {
    const N = size || 176, key = [style.id, team, kind, ex, N].join(); if (pcache[key]) return pcache[key];
    if (!ps) { ps = new T.Scene(); const d = new T.DirectionalLight('#fff', 2.05); d.position.set(-2, 4, 5); ps.add(d, new T.HemisphereLight('#fff', '#c9b9c6', 1.1)); pc = new T.PerspectiveCamera(20, 1, 0.1, 30); prt = new T.WebGLRenderTarget(N, N, { samples: 4 }); } prt.setSize(N, N);
    const h = new HV.Hero(style, team, kind); h.root.rotation.y = -0.28; h.face(ex || 'normal'); h.base.visible = false; ps.add(h.root);
    const y = kind === 'knight' ? 0.68 : { pawn: 0.62, king: 0.86, queen: 0.79, bishop: 0.78, rook: 0.76 }[kind], z = kind === 'knight' ? 3.3 : { pawn: 2.3, king: 2.9, queen: 2.7, bishop: 2.8, rook: 2.8 }[kind]; pc.position.set(0, y + 0.42, z); pc.lookAt(0, y, 0);
    const cc = new T.Color(), ca = R.getClearAlpha(); R.getClearColor(cc); R.setClearColor(0, 0); R.setRenderTarget(prt); R.clear(); R.render(ps, pc); const buf = new Uint8Array(N * N * 4); R.readRenderTargetPixels(prt, 0, 0, N, N, buf); R.setRenderTarget(null); R.setClearColor(cc, ca); ps.remove(h.root); R.shadowMap.needsUpdate = true;
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); for (let r = 0; r < N; r++) for (let i = 0; i < N * 4; i += 4) { const a = ((N - 1 - r) * N * 4) + i, b = r * N * 4 + i, al = buf[a + 3]; for (let q = 0; q < 3; q++) { const l = al ? Math.min(1, buf[a + q] / al) : 0; im.data[b + q] = 255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055); } im.data[b + 3] = al; } x.putImageData(im, 0, 0);
    return (pcache[key] = c.toDataURL());
  };
})();
