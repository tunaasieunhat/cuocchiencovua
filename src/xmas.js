/* Giáng sinh: ông già Noel mở trận (bàn "Làng Giáng Sinh") và chiêu ăn quân của bộ "Đêm Giáng Sinh". */
(function () {
  const T = THREE, St = HV.stage, A = HV.actors, FX = St.fx, E = St.E, tw = St.tw, wait = St.wait, { Sculpt, G, V, cane } = HV.sculpt, sfx = (n, a) => HV.sfx.play(n, a);
  const X = (HV.xmas = {}), RED = '#e0313f', WHITE = '#ffffff', GREEN = '#2fa866', GOLD = '#ffc93c', ICE = '#bfe8ff', PAL = [RED, GOLD, GREEN, WHITE], R2 = () => Math.random() - 0.5;

  // ---------- Đồ vật ----------
  const GEO = {}, geo = (k, f) => { if (!GEO[k]) { const S = new Sculpt(); f(S); GEO[k] = S.build(); } return GEO[k]; };
  const mesh = (g) => { const { toon, ink } = HV.mats(), m = new T.Mesh(g, toon), o = new T.Mesh(g, ink); m.castShadow = true; o.visible = !St.lite; m.add(o); return m; };
  const add = (o) => { St.scene.add(o); return o; }, drop = (o) => St.scene.remove(o);
  X.gift = (col, rib) => {                                // hộp cạnh 1, nắp rời để bật tung
    const g = geo('gift' + col + rib, (S) => {
      S.add('box', G.box(1, 0.74, 1), col, { p: [0, 0.37, 0] }); S.add('box', G.box(0.2, 0.745, 1.02), rib, { p: [0, 0.37, 0] }); S.add('box', G.box(1.02, 0.745, 0.2), rib, { p: [0, 0.37, 0] });
      for (const [a, b] of [[-0.3, 0.52], [0.31, 0.24], [-0.27, 0.17], [0.3, 0.56]]) for (let q = 0; q < 4; q++) { S.group([0, 0, 0], [0, (q * Math.PI) / 2, 0]); S.add('box', G.star(5, 0.075, 0.46, 0.02), WHITE, { p: [a, b, 0.5] }); S.end(); }
      S.add('lid', G.box(1.12, 0.2, 1.12), col, { p: [0, 0.1, 0] }); S.add('lid', G.box(0.21, 0.205, 1.14), rib, { p: [0, 0.1, 0] }); S.add('lid', G.box(1.14, 0.205, 0.21), rib, { p: [0, 0.1, 0] });
      for (let q = 0; q < 4; q++) { S.group([0, 0.2, 0], [0, (q * Math.PI) / 2 + 0.4, 0]); S.add('lid', G.lock([[0, 0, 0], [0.16, 0.24, 0], [0.36, 0.25, 0], [0.34, 0.08, 0], [0.06, 0.02, 0]], { w: 0.085, t: 0.03, n: 10, out: [0.2, 0.12, 0], prof: () => 1 }), rib); S.end(); } S.add('lid', G.ball(12, 8), rib, { p: [0, 0.24, 0], s: 0.1 });
    });
    const o = new T.Group(); o.box = mesh(g.box); o.lid = mesh(g.lid); o.lid.position.y = 0.74; o.add(o.box, o.lid); return o;
  };
  X.tree = () => mesh(geo('tree', (S) => {
    S.add('t', G.cyl(0.07, 0.09, 0.2, 10), '#7a5030', { p: [0, 0.1, 0] }); [[0.46, 0.42, 0.36], [0.37, 0.38, 0.62], [0.27, 0.34, 0.87], [0.17, 0.28, 1.09]].forEach(([r, h, y], i) => { S.add('t', G.cone(r, h, 14), '#2f9a5a', { p: [0, y, 0], to: '#1f7a48' }); S.add('t', G.ring(r * 0.95, 0.022), WHITE, { p: [0, y - h * 0.46, 0], r: [Math.PI / 2, 0, 0] }); for (let j = 0; j < 8 - i; j++) { const a = (j / (8 - i)) * 6.283 + i * 0.5; S.add('t', G.ball(9, 6), [RED, GOLD, '#4fb4ff'][(i + j) % 3], { p: [Math.sin(a) * r * 0.86, y - h * 0.28, Math.cos(a) * r * 0.86], s: 0.042, glow: 0.4 }); } }); S.add('t', G.star(5, 0.15, 0.46, 0.05), '#ffd83c', { p: [0, 1.32, 0], glow: 0.9 });
  }).t);
  const bigCane = () => mesh(geo('cane', (S) => cane(S, 't', RED, WHITE, 1.15, 0.085, 0.22, 15)).t);
  const bauble = (i) => mesh(geo('bb' + i, (S) => { const c = [RED, GOLD, GREEN, '#4fb4ff', '#ff8fbe'][i]; S.add('t', G.ball(16, 12), c, { s: 0.17, glow: 0.3 }); S.add('t', G.ring(0.166, 0.018), WHITE, { r: [Math.PI / 2, 0, 0] }); S.add('t', G.cyl(0.05, 0.05, 0.06, 10), '#f4e2b0', { p: [0, 0.185, 0] }); S.add('t', G.ball(6, 5), WHITE, { p: [0.07, 0.08, 0.13], s: 0.024, glow: 1 }); }).t);

  // ---------- Hạt: bông tuyết, kẹo bạc hà, giấy vụn, sao ----------
  X.pop = (p, n, o) => { o = o || {}; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random(), v = (o.v || 2.8) * (0.4 + Math.random() * 0.8), sh = [5, 6, 3, 1][i % 4]; St.sparks.add({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v * (1 - u * 0.5), vz: Math.sin(a) * v * (1 - u * 0.5), vy: (u * 1.1 + 0.15) * v, g: sh === 5 ? 2 : 5, drag: 1.7, s: (sh === 5 ? 0.13 : sh === 6 ? 0.095 : 0.075) * (o.s || 1) * (0.7 + Math.random() * 0.7), life: (o.life || 0.85) * (0.6 + Math.random() * 0.7), shape: sh, col: sh === 5 ? (i % 8 ? WHITE : ICE) : sh === 6 ? (i % 8 < 4 ? RED : GREEN) : PAL[(i >> 2) % 4], vr: R2() * 9, floor: sh === 5 ? undefined : 0.03 }); } };
  const dust = (p, n, w) => { for (let i = 0; i < n; i++) St.sparks.add({ x: p.x + R2() * w, y: p.y + R2() * w * 0.6, z: p.z + R2() * w, vx: R2() * 0.4, vy: -0.25 - Math.random() * 0.4, vz: R2() * 0.4, s: 0.07 + Math.random() * 0.06, life: 0.9 + Math.random() * 0.5, shape: i % 2 ? 1 : 5, col: i % 2 ? '#ffe08a' : WHITE, vr: R2() * 5 }); };
  let sigT; const sigil = (p, r, d, col) => {              // vòng phép hình bông tuyết
    if (!sigT) { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.translate(256, 256); x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 9; for (const q of [244, 212]) { x.beginPath(); x.arc(0, 0, q, 0, 7); x.stroke(); } for (let i = 0; i < 6; i++) { x.save(); x.rotate((i * Math.PI) / 3); x.lineWidth = 13; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -196); for (const [y, w] of [[-70, 38], [-118, 48], [-160, 34]]) { x.moveTo(-w, y - w * 0.8); x.lineTo(0, y); x.lineTo(w, y - w * 0.8); } x.stroke(); x.restore(); } sigT = new T.CanvasTexture(c); }
    const m = new T.MeshBasicMaterial({ map: sigT, color: col || ICE, transparent: true, depthWrite: false, side: T.DoubleSide }), o = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m); o.position.set(p.x, 0.045, p.z); FX.run(o, d, (k, dt) => { o.rotation.y += dt * 1.4; o.scale.setScalar(r * E.back(Math.min(1, k * 5)) + 0.001); m.opacity = k > 0.8 ? (1 - k) * 5 : 1; });
  };
  const pops = (o, k) => o.scale.setScalar(Math.max(0.001, k));
  async function fall(o, to, h, d, spin) { add(o); await tw(d, (k) => { o.position.set(to.x, to.y + h * (1 - k), to.z); o.rotation.y = (1 - k) * (spin || 0); if (Math.random() < 0.5) dust(o.position, 1, 0.5); }, E.in); }
  function burst(o, s, p) {                               // hộp quà nổ: nắp văng, hộp phồng rồi biến mất
    const l = o.lid, a = Math.random() * 6.28, y0 = l.position.y; l.removeFromParent(); add(l); l.scale.setScalar(s); l.position.set(p.x, p.y + y0 * s, p.z);
    FX.ring(p, GOLD, s * 2, 0.55); FX.ring(p, WHITE, s * 2.7, 0.7); X.pop(V(p.x, p.y + s * 0.4, p.z), Math.round(26 + s * 20), { v: 2.6 + s * 1.3, s: 0.9 + s * 0.2, life: 0.8 + s * 0.25 });
    tw(0.16, (k) => { o.box.scale.set(1 + k * 0.5, 1 - k * 0.9, 1 + k * 0.5); }, E.out).then(() => drop(o)); const L = l.position.clone();
    tw(0.95, (k, t) => { l.position.set(L.x + Math.cos(a) * t * 2.4 * s, L.y + (t * 5.2 - t * t * 5.4) * s, L.z + Math.sin(a) * t * 2.4 * s); l.rotation.set(t * 7, t * 3, t * 5); l.scale.setScalar(s * Math.max(0.001, t > 0.7 ? (1 - t) / 0.3 : 1)); }, E.lin).then(() => drop(l));
  }
  const candySlash = (p, yaw, r, tilt, d) => { FX.slash(p, yaw, RED, r, tilt, d); FX.slash(p, yaw, '#fff6f0', r * 0.86, tilt, d); FX.slash(p, yaw, RED, r * 0.72, tilt, d); };
  async function smash(at, yaw, s, d) {                   // gậy kẹo khổng lồ đập xuống phía trước
    const o = new T.Group(), c = bigCane(); c.rotation.y = -Math.PI / 2; o.add(c); const g = new T.Group(); g.add(o); g.position.copy(at); g.rotation.y = yaw; add(g); sfx('magic'); await tw(0.2, (k) => { pops(g, s * k); o.rotation.x = -0.15 - 0.45 * k; }, E.back); sfx('whoosh'); await tw(d || 0.16, (k) => { o.rotation.x = -0.6 + 2.08 * k; }, E.in);
    return () => tw(0.3, (k) => pops(g, s * (1 - k)), E.in).then(() => drop(g));
  }

  // ---------- Chiêu ăn quân. c = những thứ chung do actors.js đưa vào ----------
  X.hit = {
    async pawn(h, v, c) {
      const st = c.vp.clone().addScaledVector(c.dir, -0.66); if (c.a.distanceTo(st) > 0.15) await c.travel(h, st, { d: 0.22 }); await c.arm(h, 0, -1.15, 0.12); sfx('slash'); const s = c.arm(h, -1.15, 1.7, 0.13, E.in); tw(0.13, (k) => { h.body.rotation.x = 0.3 * k; }); candySlash(c.mid, c.yaw, 1.0, 0.5);
      await s; sfx('hit'); sfx('jingle'); X.pop(c.mid, 18); c.say(); await c.freeze(0.05); await c.die(v, c.dir, RED, c.big);
    },
    async king(h, v, c) {
      const st = c.vp.clone().addScaledVector(c.dir, -0.78); if (c.a.distanceTo(st) > 0.15) await c.travel(h, st, { d: 0.22 }); c.arm(h, 0, -1.3, 0.2); const p = smash(st, c.yaw, 0.95); tw(0.36, () => {}, E.lin).then(() => c.arm(h, -1.3, 1.5, 0.12, E.in)); const end = await p; sfx('boom'); sfx('hoho'); St.rig.shake = 0.24; FX.ring(c.vp, WHITE, 1.9, 0.5); FX.puff(c.vp, 12, WHITE, 2); X.pop(c.mid, 24, { v: 3.2 }); c.say(); await c.freeze(0.06); end(); await c.die(v, c.dir, RED, true);
    },
    async knight(h, v, c) {
      sfx('whoosh'); sfx('bells', 0.6); await tw(0.38, (k, r) => { h.root.position.lerpVectors(c.a, c.vp, k * 0.92); h.root.position.y = Math.sin(r * Math.PI * 0.5) * 2.1; h.body.rotation.x = -0.5 * k; dust(h.root.position, 2, 0.35); }, E.out); const b = h.root.position.clone();
      await tw(0.13, (k) => { h.root.position.lerpVectors(b, V(c.vp.x, 0.35, c.vp.z), k); h.body.rotation.x = -0.5 + k * 0.85; }, E.in); sfx('boom'); c.say(); sigil(c.vp, 1.25, 0.8); FX.puff(c.vp, 16, WHITE, 2.4); FX.ring(c.vp, ICE, 2.0, 0.5); X.pop(c.mid, 24, { v: 3.2 }); St.rig.shake = 0.24; await c.freeze(0.06); const dd = c.die(v, c.dir, ICE, c.big); await tw(0.12, (k) => { h.root.position.y = 0.35 * (1 - k); }); await dd;
    },
    async bishop(h, v, c) {                               // cây thông mọc lên, hất đối thủ lên ngọn làm ngôi sao
      sfx('magic'); sigil(c.a, 0.62, 0.75); sigil(c.vp, 0.78, 1.0, '#8dffb0'); tw(0.2, (k) => { h.root.position.y = 0.22 * k; }); await c.arm(h, 0, -0.75, 0.24); const t = add(X.tree()); t.position.copy(c.vp); sfx('promote'); const r0 = v.root.rotation.y;
      await tw(0.42, (k) => { t.scale.set(0.95 * Math.min(1, k * 1.1) + 0.001, 0.95 * k + 0.001, 0.95 * Math.min(1, k * 1.1) + 0.001); v.root.position.y = 1.32 * k; v.root.rotation.y = r0 + k * 6.283; }, E.back); X.pop(V(c.vp.x, 1.4, c.vp.z), 20, { v: 2.4 }); sfx('hit'); sfx('jingle'); c.say(); await c.freeze(0.05); const d = c.die(v, V(0, 0, 0), '#ffe08a', c.big);
      tw(0.4, (k) => { t.rotation.y = k * 5; pops(t, 0.95 * (1 - k)); }, E.in).then(() => drop(t)); await d; await tw(0.1, (k) => { h.root.position.y = 0.22 * (1 - k); });
    },
    async rook(h, v, c) {                                 // hộp quà nghìn cân rơi trúng đầu
      const st = c.vp.clone().addScaledVector(c.dir, -0.78); if (c.a.distanceTo(st) > 0.15) await c.travel(h, st, { d: 0.22 }); c.arm(h, 0, -1.4, 0.18); await tw(0.16, (k) => { h.body.rotation.x = -0.22 * k; }); sfx('whoosh'); const g = X.gift(h.team === 'l' ? RED : GREEN, h.team === 'l' ? GOLD : RED); pops(g, 0.95); const f = fall(g, c.vp, 4.6, 0.3, 2.5); tw(0.3, (k, t) => { if (t > 0.8) v.root.scale.y = 1 - (t - 0.8) * 3.5; }, E.lin); await wait(0.17); c.arm(h, -1.4, 1.7, 0.13, E.in); await f;
      v.root.visible = false; sfx('boom'); St.rig.shake = 0.26; FX.puff(c.vp, 14, WHITE, 2.2); FX.ring(c.vp, WHITE, 1.7, 0.4); await tw(0.16, (k) => { const q = Math.sin(k * Math.PI) * 0.22; g.scale.set(0.95 * (1 + q), 0.95 * (1 - q), 0.95 * (1 + q)); }, E.out); sfx('pop'); burst(g, 0.95, c.vp); v.root.visible = true; v.root.scale.setScalar(1); c.say(); await c.freeze(0.06); await c.die(v, c.dir, GOLD, true);
    },
    async queen(h, v, c) {                                // mưa quả châu
      sfx('magic'); await tw(0.22, (k) => { h.root.position.y = 0.95 * k; h.root.rotation.y = c.yaw + k * Math.PI * 2; }, E.out); c.arm(h, 0, -1.1, 0.12); sigil(c.vp, 0.8, 1.0); let last; for (let i = 0; i < 6; i++) last = rain(i, V(h.root.position.x + (i - 2.5) * 0.35, 2.3 + Math.random() * 0.6, h.root.position.z), V(c.vp.x + R2() * 0.35, 0.42, c.vp.z + R2() * 0.35), 0.24 + i * 0.05, 1);
      await last; c.arm(h, -1.1, 1.3, 0.12, E.in); sfx('hit'); sfx('jingle'); X.pop(c.mid, 22, { v: 3 }); c.say(); await c.freeze(0.05); await c.die(v, c.dir, '#ffd9ec', true); const y0 = h.root.position.y; await tw(0.14, (k) => { h.root.position.y = y0 * (1 - k); });
    },
  };
  async function rain(i, from, to, d, s) { const o = add(bauble(i % 5)); pops(o, s); await tw(d, (k, t) => { o.position.lerpVectors(from, to, k); o.position.y += Math.sin(t * Math.PI) * 0.35; o.rotation.set(t * 6, t * 4, 0); if (Math.random() < 0.5) St.sparks.add({ x: o.position.x, y: o.position.y, z: o.position.z, s: 0.08, life: 0.35, shape: 1, col: '#ffe08a' }); }, (t) => t * t * 0.6 + t * 0.4); drop(o); if (!St.skip) { X.pop(to, 6, { v: 1.8, s: 0.8 }); sfx('shatter'); } }

  // ---------- Đòn kết liễu Vua. Kết thúc đúng lúc trúng đòn ----------
  X.kill = {
    async pawn(h, c) { await tw(0.3, (k) => { h.root.position.copy(c.a0).addScaledVector(c.dir, k * (c.gap + 0.9)); h.body.rotation.x = 0.4; dust(h.root.position, 2, 0.4); }, E.in); candySlash(c.kc, c.yaw, 1.8, 0.45, 0.5); candySlash(c.kc, c.yaw, 1.55, -0.5, 0.45); sfx('slash'); h.armG.rotation.x = 1.5; },
    async king(h, c) { const st = c.kp.clone().addScaledVector(c.dir, -1.35); await tw(0.24, (k) => { h.root.position.lerpVectors(c.a0, st, k); }, E.io); c.arm(h, -0.9, -1.4, 0.2); const p = smash(st, c.yaw, 1.6, 0.2); tw(0.38, () => {}, E.lin).then(() => c.arm(h, -1.4, 1.5, 0.14, E.in)); const end = await p; sfx('hoho'); FX.ring(c.kp, WHITE, 3.2, 0.8); FX.puff(c.kp, 20, WHITE, 3); wait(0.5).then(end); },
    async knight(h, c) { sfx('bells', 0.8); await tw(0.5, (k, r) => { h.root.position.copy(c.a0).addScaledVector(c.dir, k * c.gap); h.root.position.y = Math.sin(r * Math.PI * 0.5) * 2.7; h.body.rotation.x = -0.6 * k; St.shot.l.y = 0.75 + k * 0.7; dust(h.root.position, 3, 0.5); }, E.out); const b = h.root.position.clone(); St.speed = 0.4; await tw(0.17, (k) => { h.root.position.lerpVectors(b, V(c.kp.x, 0.55, c.kp.z), k); h.body.rotation.x = 0.35; St.shot.l.y = 1.45 - k * 0.7; }, E.in); sigil(c.kp, 2.2, 1.6); FX.ring(c.kp, ICE, 3.4, 0.8); FX.puff(c.kp, 20, WHITE, 3); },
    async bishop(h, c) { sigil(c.kp, 1.6, 2.4, '#8dffb0'); sfx('magic'); tw(0.5, (k) => { h.root.position.y = k * 0.6; h.armG.rotation.x = -0.9 - k * 0.3; }); const L = [0, 1, 2, 3, 4].map((i) => { const a = c.yaw + 0.63 + (i / 5) * 6.283, t = add(X.tree()); t.position.set(c.kp.x + Math.sin(a) * 1.05, 0, c.kp.z + Math.cos(a) * 1.05); pops(t, 0); wait(0.1 + i * 0.09).then(() => { sfx('pick'); return tw(0.3, (k) => pops(t, 0.82 * k), E.back); }); return t; }); await wait(0.75); FX.beam(c.kp, '#ffe08a', 0.8, 1.4); await FX.star(V(c.kp.x, 5, c.kp.z), c.kc, '#ffd83c', 0.28); wait(0.55).then(() => tw(0.5, (k) => L.forEach((t) => pops(t, 0.82 * (1 - k))), E.in)).then(() => L.forEach(drop)); },
    async rook(h, c) { const st = c.kp.clone().addScaledVector(c.dir, -1.15); await tw(0.22, (k) => { h.root.position.lerpVectors(c.a0, st, k); h.body.rotation.x = 0.25 * k; }, E.io); c.arm(h, -0.9, -1.4, 0.14); sfx('whoosh'); const g = X.gift(h.team === 'l' ? RED : GREEN, h.team === 'l' ? GOLD : RED); pops(g, 1.25); await fall(g, c.kp, 5.2, 0.42, 3); c.arm(h, -1.4, 1.7, 0.1, E.in); FX.puff(c.kp, 20, WHITE, 3); sfx('pop'); burst(g, 1.25, c.kp); },
    async queen(h, c) { sigil(c.kp, 1.5, 2.2); await tw(0.4, (k) => { h.root.position.y = k * 1.5; h.root.rotation.y = c.yaw + k * 12.566; St.shot.l.y = 0.75 + k * 0.35; }, E.out); h.armG.rotation.x = -1.1; sfx('magic'); const l = []; for (let i = 0; i < 16; i++) l.push(rain(i, V(h.root.position.x + R2() * 2, 3 + Math.random() * 1.2, h.root.position.z + R2() * 2), V(c.kp.x + R2() * 0.7, 0.4 + Math.random() * 0.4, c.kp.z + R2() * 0.7), 0.32 + i * 0.03, 1.15)); h.armG.rotation.x = 1.2; await l[9]; },
  };

  // ---------- Mở trận: ông già Noel cưỡi tuần lộc bay xuống, thả hộp quà, hộp nổ ra quân cờ ----------
  X.entrance = async (alive) => {
    const r = St.rig, az = r.gaz, el = r.gel, L = [...A.map.values()], ca = Math.cos(az), sa = Math.sin(az), P = (x, y, z) => V(x * ca + z * sa, y, z * ca - x * sa), ar = (v) => [v.x, v.y, v.z];   // z dương hướng về người chơi
    HV.sfx.voiceReady(['hoho']); if (St.world.sky) St.world.sky.rotation.y = az;
    const san = new HV.Hero(HV.byId(HV.STYLES, 'xmas'), 'l', 'santa'), gift = X.gift(RED, GOLD), GS = 1.85, root = san.root; san.base.visible = false; if (St.lite) san.ink(false); root.rotation.order = 'YXZ'; add(root); gift.scale.setScalar(0.36); gift.position.set(0, 0.42, -0.34); san.body.add(gift);
    const clean = () => { drop(root); gift.removeFromParent(); }, dead = () => { if (alive()) return false; clean(); return true; }, tw = (d, f, e) => St.tw(d, (k, t) => { if (!dead()) f(k, t); }, e);      // thoát ván giữa chừng: dọn ngay, không đụng tới camera nữa
    const ride = (pts, d, ease, end) => {                 // bay theo đường cong, nghiêng mình khi lượn
      const cv = new T.CatmullRomCurve3(pts); let last = 0; return tw(d, (k, t) => { const p = cv.getPoint(k), g = cv.getTangent(Math.min(k, 0.999)), q = cv.getTangent(Math.min(1, k + 0.06)), yaw = Math.atan2(g.x, g.z); let turn = Math.atan2(q.x, q.z) - yaw; if (turn > Math.PI) turn -= 6.283; if (turn < -Math.PI) turn += 6.283; root.position.copy(p); root.rotation.set(-Math.asin(St.clamp(g.y, -1, 1)) * 0.6, yaw, St.clamp(-turn * 1.6, -0.5, 0.5)); const w = St.time * 15; if (san.legF) { san.legF.rotation.x = Math.sin(w) * 0.75; san.legB.rotation.x = -Math.sin(w) * 0.75; } root.position.y += Math.sin(w) * 0.06; if (end) end(k, p, t); if (St.time - last > 0.03 && !St.skip && t < 0.94) { last = St.time; dust(V(p.x - g.x * 1.2, p.y + 0.8, p.z - g.z * 1.2), 3, 0.9); } }, ease);
    };
    // 1. Từ trời đêm lượn xuống bàn cờ
    const fov = 38, D = Math.max(8.6, St.need(4.5, 5.5, fov)), hov = P(-1.75, 0.95, 0.1), mid = P(-0.55, 1.5, 0); sfx('bells', 2.6); HV.music.cue('santa', 1.8); san.face('happy');
    St.cut(ar(P(1.2, 1.5, D + 1)), ar(P(-3, 6, -14)), fov, 0); const cp0 = P(1.2, 1.5, D + 1), cp1 = P(-0.4, 2.7, D);
    await ride([P(-8, 9.5, -27), P(5.5, 7.6, -17), P(5.4, 5.0, -8), P(3.2, 2.9, -3.4), P(0.7, 1.5, -1.5), hov], 3.0, (t) => 1 - Math.pow(1 - t, 1.9), (k, p, t) => { const f = St.clamp((t - 0.55) / 0.45, 0, 1), q = f * f * (3 - 2 * f); St.shot.l.set(p.x + (mid.x - p.x) * q, p.y + 0.9 + (mid.y - p.y - 0.9) * q, p.z + (mid.z - p.z) * q); St.shot.p.lerpVectors(cp0, cp1, q); }); if (dead()) return;
    // 2. Chào, thả hộp quà xuống giữa bàn
    const y0 = root.rotation.y, y1 = az - 0.8, z0 = root.rotation.z, x0 = root.rotation.x; let hop = true; const idle = tw(1.55, (k, t) => { const q = Math.min(1, t * 4); if (!hop) return; root.rotation.set(x0 * (1 - q), y0 + Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0)) * E.io(q), z0 * (1 - q)); root.position.y = hov.y + Math.sin(t * 9) * 0.05; const w = St.time * 6; if (san.legF) { san.legF.rotation.x = Math.sin(w) * 0.3; san.legB.rotation.x = -Math.sin(w) * 0.3; } san.armG.rotation.x = -2.5 * Math.min(1, t * 5) + Math.sin(t * 26) * 0.35; }, E.lin);
    if (!St.skip) { sfx('hoho'); if (HV.ui.shout) HV.ui.shout('HO HO HO!', St.W < St.H ? P(-0.5, 3.75, 0) : P(1.35, 2.9, 0)); } await wait(0.5); if (dead()) return;
    gift.updateWorldMatrix(true, false); const gp = gift.getWorldPosition(V(0, 0, 0)), g0 = gift.getWorldScale(V(0, 0, 0)).x; gift.removeFromParent(); add(gift); gift.rotation.set(0, az + 0.3, 0); if (!St.skip) sfx('whoosh');
    await tw(0.55, (k, t) => { gift.position.lerpVectors(gp, V(0, 0, 0), t); gift.position.y = gp.y * (1 - t) + Math.sin(t * Math.PI) * 1.5; pops(gift, g0 + (GS - g0) * t); gift.rotation.y = az + 0.3 + (1 - t) * 5; }, E.lin); if (dead()) return;
    if (!St.skip) { sfx('boom'); HV.music.cue('santa', 5.81); r.shake = 0.14; FX.puff(V(0, 0, 0), 22, WHITE, 3.2); FX.ring(V(0, 0, 0), WHITE, 2.6, 0.5); X.pop(V(0, 0.2, 0), 18, { v: 2.6 }); }
    await tw(0.24, (k) => { const q = Math.sin(k * Math.PI) * 0.2; gift.scale.set(GS * (1 + q), GS * (1 - q), GS * (1 + q)); }, E.out); await wait(0.2); hop = false; if (dead()) return;
    // 3. Bay đi, hộp quà rung lên
    if (!St.skip) { sfx('bells', 1.8); sfx('whoosh'); } san.armG.rotation.x = 0; const o0 = root.position.clone(), away = ride([o0, P(-0.6, 2.4, 1.4), P(2.6, 4.2, -0.8), P(5.5, 7.5, -9), P(2, 12, -26)], 2.1, (t) => t * t * 0.55 + t * 0.45).then(() => drop(root)); const gd = St.need(3.0, 3.0, fov);
    const p0 = St.shot.p.clone(), l0 = St.shot.l.clone(), p1 = P(0, 2.3, Math.max(5.2, gd)), l1 = P(0, 0.95, 0); tw(1.6, (k) => { St.shot.p.lerpVectors(p0, p1, k); St.shot.l.lerpVectors(l0, l1, k); }, E.io); await wait(0.62); if (dead()) return;
    for (let i = 0; i < 3; i++) { if (!St.skip) sfx('step'); await tw(0.26 - i * 0.03, (k, t) => { gift.rotation.z = Math.sin(t * 12.57) * (0.05 + i * 0.035); gift.position.y = Math.sin(t * Math.PI) * (0.06 + i * 0.07); gift.lid.position.y = 0.74 + Math.sin(t * Math.PI) * 0.05 * i; }, E.lin); await wait(0.07); if (dead()) return; }
    if (!St.skip) sfx('charge2'); await tw(0.34, (k) => { const q = 1 + k * 0.2; gift.scale.set(GS * q * (1 + k * 0.1), GS * (q - k * 0.38), GS * q * (1 + k * 0.1)); gift.rotation.z = Math.sin(k * 60) * 0.03; }, E.in); if (dead()) return;
    // 4. Nổ tung, quân cờ bay ra xếp vào ô
    gift.scale.setScalar(GS * 1.1); const O = V(0, 0, 0); if (!St.skip) { burst(gift, GS * 1.1, O); X.pop(V(0, 1, 0), 70, { v: 6, s: 1.5, life: 1.5 }); sfx('boom'); sfx('pop'); sfx('jingle'); HV.music.cue('santa', 8.31); r.shake = 0.3; HV.ui.cine.flash(); } else drop(gift);
    St.shotEnd(); r.zoom = r.gzoom = 1; const cam = tw(2.1, (k) => { r.az = r.gaz = az - (1 - k) * 0.75; r.el = r.gel = el + (0.5 - el) * (1 - k); r.zoom = r.gzoom = 1 - 0.36 * (1 - k); r.snap = r.dirty = true; }, E.io); let beat = -1;
    const fly = L.map(async (h) => {
      const p = A.pos(h.sq), king = h.kind === 'king', f = h.root.rotation.y, t0 = king ? 1.05 : (h.kind === 'pawn' ? 0 : 0.35) + Math.random() * 0.5, d = king ? 0.8 : 0.62 + Math.random() * 0.22, H = king ? 4.2 : 2.2 + Math.random() * 1.4, sp = (Math.random() < 0.5 ? -1 : 1) * (king ? 2 : 1); await wait(t0); if (!alive()) return; h.root.visible = true; h.face(king ? 'angry' : 'happy');
      await tw(d, (k, t) => { h.root.position.set(p.x * t, 0.9 * (1 - t) + Math.sin(t * Math.PI) * H, p.z * t); h.root.scale.setScalar(0.25 + 0.75 * Math.min(1, t * 1.8)); h.root.rotation.y = f + (1 - t) * 6.283 * sp; h.body.rotation.x = Math.sin(t * Math.PI) * 1.1 * sp; if (Math.random() < 0.25 && !St.skip) dust(V(h.root.position.x, h.root.position.y + 0.4, h.root.position.z), 1, 0.3); }, E.lin); if (!alive()) return; h.body.rotation.x = 0; h.root.rotation.y = f;
      if (!St.skip) { const b = Math.floor(St.time * 14); if (king) { FX.ring(p, h.style[h.team].glow, 2.2, 0.6); FX.puff(p, 12, WHITE, 2); r.shake = 0.12; if (h.team === 'd') sfx('boom'); } else { FX.puff(p, 3, WHITE); if (beat !== b) { beat = b; sfx('step'); } } }
      await tw(0.2, (k) => { const q = Math.sin(k * Math.PI) * (king ? 0.26 : 0.18); h.root.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6); }, E.out); h.root.scale.setScalar(1);
    });
    await Promise.all([cam, away, idle, ...fly]); drop(root); if (!alive()) return; L.forEach((h) => { h.root.visible = true; h.root.position.copy(A.pos(h.sq)); h.root.scale.setScalar(1); h.body.rotation.x = 0; h.face('normal'); h.busy = false; }); r.az = r.gaz = az; r.el = r.gel = el; r.zoom = r.gzoom = 1; r.dirty = true;
  };
})();
