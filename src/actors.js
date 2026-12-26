/* Dàn diễn viên trên bàn: đặt quân, đi quân, chiêu ăn quân của từng nhân vật, và màn kết liễu Vua. */
(function () {
  const T = THREE, St = HV.stage, { V } = HV.sculpt, FX = St.fx, E = St.E, tw = St.tw, wait = St.wait, sfx = (n, a) => HV.sfx.play(n, a);
  const pos = (s) => V((s & 7) - 3.5, 0, 3.5 - (s >> 4));
  const A = (HV.actors = { map: new Map(), pos, quick: false, badges: true });
  const group = new T.Group(); let ready = false;

  // ---------- Đánh dấu ô ----------
  const cv = (f) => { const c = document.createElement('canvas'); c.width = c.height = 128; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const TX = {
    dot: () => cv((x) => { x.fillStyle = 'rgba(20,16,40,.4)'; x.beginPath(); x.arc(64, 64, 25, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 19, 0, 7); x.fill(); }),
    hit: () => cv((x) => { x.lineWidth = 15; x.strokeStyle = 'rgba(20,16,40,.45)'; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); x.lineWidth = 9; x.strokeStyle = '#fff'; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { x.save(); x.translate(64, 64); x.rotate(i * 1.5708 + 0.785); x.beginPath(); x.moveTo(34, 0); x.lineTo(56, -11); x.lineTo(56, 11); x.fill(); x.restore(); } }),
    tile: () => cv((x) => { x.fillStyle = 'rgba(255,255,255,.42)'; x.fillRect(0, 0, 128, 128); x.lineWidth = 9; x.strokeStyle = '#fff'; x.strokeRect(5, 5, 118, 118); }),
    glow: () => cv((x) => { const g = x.createRadialGradient(64, 64, 14, 64, 64, 92); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,.25)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }),
  };
  const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pool = [], tex = {}; let used = 0;
  function mark(kind, sq, col, op, sc) {
    let m = pool[used]; if (!m) { m = new T.Mesh(plane, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); pool.push(m); group.add(m); }
    used++; m.visible = true; m.material.map = tex[kind] || (tex[kind] = TX[kind]()); m.material.color.set(col); m.material.opacity = op; m.material.needsUpdate = true; const p = pos(sq); m.position.set(p.x, 0.006 + used * 0.0004, p.z); m.scale.setScalar(sc || 1); m.userData.kind = kind; m.userData.op = op; m.renderOrder = 1; return m;
  }
  A.marks = (o) => {
    used = 0; pool.forEach((m) => { m.visible = false; m.userData.pulse = 0; }); const hl = St.board.hl;
    if (o.last) o.last.forEach((s) => mark('tile', s, hl, 0.5)); if (o.check >= 0) mark('glow', o.check, '#ff1f3d', 0.95).userData.pulse = 1;
    if (o.sel >= 0) mark('tile', o.sel, '#35e08a', 0.95); (o.to || []).forEach((m) => mark(m.cap ? 'hit' : 'dot', m.to, m.cap ? '#ff3b52' : '#35e08a', 1, m.cap ? 0.98 : 1)); if (o.hint) o.hint.forEach((s) => (mark('glow', s, '#ff9d1f', 0.9).userData.pulse = 1)); St.wake(300);
  };

  // ---------- Ký hiệu quân ----------
  const GL = {
    pawn: (x) => { x.arc(0, -12, 9, 0, 7); x.moveTo(-5, -4); x.lineTo(5, -4); x.lineTo(10, 14); x.lineTo(-10, 14); x.closePath(); x.rect(-14, 14, 28, 6); },
    knight: (x) => { x.moveTo(-10, 14); x.quadraticCurveTo(-11, 2, -1, -4); x.lineTo(-13, 3); x.lineTo(-16, -3); x.lineTo(-5, -17); x.lineTo(-3, -23); x.lineTo(2, -18); x.quadraticCurveTo(16, -13, 12, 14); x.closePath(); x.rect(-14, 14, 28, 6); },
    bishop: (x) => { x.moveTo(0, -22); x.quadraticCurveTo(13, -8, 7, 4); x.lineTo(10, 14); x.lineTo(-10, 14); x.lineTo(-7, 4); x.quadraticCurveTo(-13, -8, 0, -22); x.rect(-14, 14, 28, 6); },
    rook: (x) => { x.moveTo(-13, -20); x.lineTo(-7, -20); x.lineTo(-7, -15); x.lineTo(-3, -15); x.lineTo(-3, -20); x.lineTo(3, -20); x.lineTo(3, -15); x.lineTo(7, -15); x.lineTo(7, -20); x.lineTo(13, -20); x.lineTo(13, -8); x.lineTo(8, -5); x.lineTo(9, 14); x.lineTo(-9, 14); x.lineTo(-8, -5); x.lineTo(-13, -8); x.closePath(); x.rect(-14, 14, 28, 6); },
    queen: (x) => { x.moveTo(-17, -14); x.lineTo(-8, -3); x.lineTo(-7, -19); x.lineTo(0, -5); x.lineTo(7, -19); x.lineTo(8, -3); x.lineTo(17, -14); x.lineTo(11, 14); x.lineTo(-11, 14); x.closePath(); x.rect(-14, 14, 28, 6); },
    king: (x) => { x.rect(-2.5, -24, 5, 15); x.rect(-7.5, -20, 15, 5); x.moveTo(0, -6); x.quadraticCurveTo(-18, -18, -17, -2); x.quadraticCurveTo(-15, 6, -9, 14); x.lineTo(9, 14); x.quadraticCurveTo(15, 6, 17, -2); x.quadraticCurveTo(18, -18, 0, -6); x.rect(-14, 14, 28, 6); },
  };
  A.glyph = (kind, bg, fg, size) => { const c = document.createElement('canvas'); c.width = c.height = size || 96; const x = c.getContext('2d'), k = c.width / 96; x.scale(k, k); x.translate(48, 48); if (bg) { x.beginPath(); x.arc(0, 0, 43, 0, 7); x.fillStyle = bg; x.fill(); x.lineWidth = 6; x.strokeStyle = fg; x.stroke(); x.scale(1.12, 1.12); } else x.scale(1.7, 1.7); x.beginPath(); GL[kind](x); x.fillStyle = fg; x.fill('nonzero'); return c; };
  const bm = {}; const badgeMat = (kind, team) => bm[kind + team] || (bm[kind + team] = new T.SpriteMaterial({ map: (() => { const t = new T.CanvasTexture(A.glyph(kind, team === 'l' ? '#ffffff' : '#1b1530', team === 'l' ? '#1b1530' : '#ffffff')); t.colorSpace = T.SRGBColorSpace; return t; })() }));

  // ---------- Tạo quân ----------
  function make(team, kind) { const h = new HV.Hero((A.skin && A.skin[team]) || A.style, team, kind); h.badge = new T.Sprite(badgeMat(kind, team)); h.badge.renderOrder = 2; h.root.add(h.badge); if (St.lite) h.ink(false); group.add(h.root); return h; }
  A.place = (sq, team, kind) => { const h = make(team, kind); h.root.position.copy(pos(sq)); h.sq = sq; A.map.set(sq, h); return h; };
  A.clear = () => { A.map.forEach((h) => group.remove(h.root)); A.map.clear(); (A.extra || []).forEach((h) => group.remove(h.root)); A.extra = []; };
  A.sync = (chess) => { if (!ready) { St.scene.add(group); ready = true; } A.clear(); for (let s = 0; s < 120; s++) { if (s & 0x88) continue; const p = chess.at(s); if (p) A.place(s, p & 8 ? 'd' : 'l', HV.KINDS[p & 7]); } St.wake(); };
  A.troupe = (list) => { if (!ready) { St.scene.add(group); ready = true; } A.clear(); A.extra = list.map((q) => { const h = make(q.team, q.kind); h.root.position.set(q.x, 0, q.z); h.root.rotation.y = h.facing = q.r || 0; h.badge.visible = false; h.free = true; return h; }); return A.extra; };
  A.all = () => [...A.map.values(), ...(A.extra || [])];
  A.inkAll = (on) => A.all().forEach((h) => h.ink(on));

  // ---------- Thở, chớp mắt, trạng thái đứng yên ----------
  St.hook((dt, t) => {
    const top = St.rig.el > 1.35 && !St.shotOn, az = St.rig.az;
    for (const h of A.all()) {
      const q = t * 2.2 + h.seed; if (!h.busy) { h.body.scale.y = h.k * (1 + Math.sin(q) * 0.014); h.neck.rotation.z = Math.sin(q * 0.5) * 0.035; h.armG.rotation.x = Math.sin(q) * 0.04; h.body.position.y = 0.075 + (h.hop ? Math.abs(Math.sin(t * 7)) * 0.09 : 0); if (h.fear) { h.body.position.x = Math.sin(t * 55) * 0.012; } else h.body.position.x = 0; }
      if (h.ex === 'normal' || h.ex === 'blink') h.face((t + h.seed * 3) % (3.1 + (h.seed % 2)) < 0.13 ? 'blink' : 'normal');
      if (h.badge && !h.free) { h.badge.visible = A.badges && !St.shotOn && !h.busy; if (h.badge.visible) { const a = az - h.root.rotation.y; if (top) { h.badge.position.set(0, h.h + 0.4, 0); h.badge.scale.setScalar(0.62); } else { h.badge.position.set(Math.sin(a) * 0.4, 0.13, Math.cos(a) * 0.4); h.badge.scale.setScalar(St.W < 600 ? 0.34 : 0.27); } } }
    }
    for (const m of pool) if (m.visible && m.userData.pulse) m.material.opacity = m.userData.op * (0.62 + Math.sin(t * 7) * 0.38);
  });
  const near = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d; };
  const turn = (h, y, d) => { const a = h.root.rotation.y, b = near(a, y); if (Math.abs(b - a) < 0.02) return Promise.resolve(); return tw(d, (k) => { h.root.rotation.y = a + (b - a) * k; }, E.io); };
  const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  A.greet = (h) => { turn(h, St.rig.az, 0.16); h.face('happy'); h.hop = true; };        // quân được chọn quay lại nhìn người chơi
  A.ungreet = (h) => { if (!h) return; h.hop = false; if (!h.busy) { h.face('normal'); turn(h, h.facing, 0.16); } };
  A.fear = (h, on) => { if (!h) return; h.fear = on; h.face(on ? 'scare' : 'normal'); };

  // ---------- Mở trận: quân từ trên trời đáp xuống, máy quay lượn một vòng quanh bàn ----------
  A.hide = () => { A.map.forEach((h) => { h.busy = true; h.root.visible = false; }); };
  A.entrance = async (alive) => {
    if (St.board.id === 'xmas') return HV.xmas.entrance(alive || (() => true));      // bàn Giáng sinh: ông già Noel mang quân tới
    const r = St.rig, az = r.gaz, el = r.gel, L = [...A.map.values()]; let beat = -1;
    r.zoom = r.gzoom = 1; const cam = tw(2.5, (k) => { r.az = r.gaz = az - (1 - k) * 2.5; r.el = r.gel = el + (0.42 - el) * (1 - k); r.zoom = r.gzoom = 1 - 0.38 * Math.sin((1 - k) * 1.5708); r.snap = r.dirty = true; }, E.io);
    const drop = L.map(async (h) => {                     // hai phe đáp xuống từ cánh vào giữa, Vua đáp sau cùng
      const p = pos(h.sq), c = h.sq & 7, back = h.kind !== 'pawn', king = h.kind === 'king', n = king ? 9.5 : Math.min(c, 7 - c) * 1.6 + (back ? 3.2 : 0) + (h.team === 'd' ? 0.6 : 0);
      await wait(0.12 + n * 0.115); h.root.visible = true; h.face(king ? 'angry' : 'normal'); const y0 = king ? 7 : 4.5;
      await tw(king ? 0.36 : 0.3, (k) => { h.root.position.set(p.x, y0 * (1 - k), p.z); h.root.scale.set(1 - 0.18 * (1 - k), 1 + 0.35 * (1 - k), 1 - 0.18 * (1 - k)); }, E.in);
      if (!St.skip) { if (king) { FX.ring(p, h.style[h.team].glow, 2.2, 0.6); FX.puff(p, 12, St.board.floor, 2); r.shake = 0.12; if (h.team === 'd') sfx('boom'); } else { FX.puff(p, 3, St.board.floor); if (beat !== c) { beat = c; sfx('step'); } } }
      await tw(0.2, (k) => { const q = Math.sin(k * Math.PI) * (king ? 0.26 : 0.18); h.root.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6); }, E.out); h.root.scale.setScalar(1);
    });
    await Promise.all([cam, ...drop]); L.forEach((h) => { h.root.visible = true; h.root.position.copy(pos(h.sq)); h.root.scale.setScalar(1); h.face('normal'); h.busy = false; });
    r.az = r.gaz = az; r.el = r.gel = el; r.zoom = r.gzoom = 1; r.dirty = true;
  };

  // ---------- Di chuyển ----------
  async function travel(h, to, o) {                       // mỗi vai có dáng đi riêng
    const a = h.root.position.clone(), d = a.distanceTo(to), kind = h.kind; o = o || {}; const T0 = (o.d || Math.min(0.62, 0.24 + d * 0.055)) * (kind === 'knight' ? 1.25 : 1), col = h.style[h.team].glow;
    if (kind === 'knight') sfx('whoosh'); const hops = Math.max(1, Math.round(d * 1.2)); let last = 0;
    await tw(T0, (k, raw) => {
      h.root.position.lerpVectors(a, to, k); let y = 0, tilt = 0;
      if (kind === 'knight') { y = Math.sin(raw * Math.PI) * (0.75 + d * 0.12); tilt = Math.cos(raw * Math.PI) * -0.4; }
      else if (kind === 'pawn' || kind === 'king') { y = Math.abs(Math.sin(raw * Math.PI * hops)) * (kind === 'king' ? 0.08 : 0.16); tilt = 0.14 * Math.sin(raw * Math.PI); }
      else if (kind === 'rook') { tilt = 0.24 * Math.sin(raw * Math.PI); }
      else { y = Math.sin(raw * Math.PI) * 0.24; tilt = 0.2 * Math.sin(raw * Math.PI); }
      h.root.position.y = (o.y0 || 0) + y; h.body.rotation.x = tilt; if (raw - last > 0.12) { last = raw; if (kind === 'rook') FX.puff(h.root.position, 2, St.board.floor); else if (kind === 'queen' || kind === 'bishop') FX.trail(h.root.position, col); }
    }, E.io);
    h.body.rotation.x = 0; h.root.position.copy(to);
    if (kind === 'knight' || kind === 'rook') { FX.puff(to, 7, '#ffffff'); St.rig.shake = Math.max(St.rig.shake, 0.05); }
  }
  A.move = async (from, to) => { const h = A.map.get(from); if (!h) return; h.hop = false; h.busy = true; h.badge.visible = false; const p = pos(to); A.map.delete(from); await turn(h, yawTo(h.root.position, p), 0.1); await travel(h, p); sfx('step'); squash(h); A.map.set(to, h); h.sq = to; await turn(h, h.facing, 0.14); h.busy = false; if (!h.fear) h.face('normal'); };
  const squash = (h) => tw(0.2, (k) => { const s = Math.sin(k * Math.PI) * 0.14; h.body.scale.set(h.k * (1 + s), h.k * (1 - s), h.k * (1 + s)); }, E.lin);
  const arm = (h, a, b, d, e) => tw(d, (k) => { h.armG.rotation.x = a + (b - a) * k; }, e || E.out);

  // ---------- Chiêu ăn quân ----------
  const WORD = { pawn: 'XOẸT!', knight: 'RẦM!', bishop: 'BỪNG!', rook: 'UỲNH!', queen: 'TỎA SÁNG!', king: 'UY QUYỀN!' };
  function die(v, dir, col, big) {                        // quân bị ăn: văng ra, vỡ thành mảnh sáng, để lại linh hồn
    const c = V(v.root.position.x, v.root.position.y + 0.45, v.root.position.z); v.busy = true; v.face('hurt'); v.badge.visible = false; const p0 = v.root.position.clone();
    FX.burst(c, [col, '#ffffff'], big ? 22 : 15, { v: 3, s: 0.1 }); FX.ring(p0, col, big ? 1.5 : 1.05, 0.42); St.rig.shake = big ? 0.2 : 0.13;
    return tw(0.24, (k) => { v.root.position.set(p0.x + dir.x * k * 0.55, p0.y + k * 0.55, p0.z + dir.z * k * 0.55); v.body.rotation.x = -k * 0.9; v.body.rotation.z = k * 0.7; }, E.out).then(() => {
      sfx('shatter'); FX.shatter(v, big ? 110 : 80, { dir: V(dir.x, 0.2, dir.z), d: 0.85, light: v.style[v.team].glow }); FX.puff(v.root.position, 9, '#ffffff', 1.5); group.remove(v.root);
      if (A.onSoul) A.onSoul(v, V(v.root.position.x, 0.6, v.root.position.z));
    });
  }
  const freeze = async (d) => { const s = St.speed; St.speed = 0.04; await wait(d, true); St.speed = s; };
  let zoom0 = 0;                                          // máy quay lia tới chỗ giao tranh rồi trả về
  function focus(p) { if (St.reduce || St.shotOn) return; if (!zoom0) zoom0 = St.rig.gzoom; St.rig.gzoom = zoom0 * 0.8; St.rig.gfx = p.x * 0.42; St.rig.gfz = p.z * 0.42; }
  function unfocus() { if (zoom0) { St.rig.gzoom = zoom0; zoom0 = 0; } St.rig.gfx = St.rig.gfz = 0; }
  A.capture = async (from, to, capSq, combo) => {
    const h = A.map.get(from), v = A.map.get(capSq); if (!h || !v) { if (h) await A.move(from, to); return; }
    if (A.quick) { group.remove(v.root); A.map.delete(capSq); const p = V(v.root.position.x, 0.5, v.root.position.z); if (A.onSoul) A.onSoul(v, p); await A.move(from, to); FX.burst(p, h.style[h.team].glow, 10); sfx('hit'); return; }
    A.map.delete(from); A.map.delete(capSq); h.hop = false; h.busy = v.busy = true; h.badge.visible = v.badge.visible = false; h.face('angry');
    const P = h.style[h.team], col = P.glow === '#fff08a' ? '#ffc21f' : P.glow, vp = pos(capSq), a = h.root.position.clone(), dir = vp.clone().sub(a).setY(0).normalize(), yaw = yawTo(a, vp), mid = V(vp.x, 0.5, vp.z), big = v.kind === 'queen' || combo > 1;
    focus(vp); v.face('scare'); turn(v, yawTo(vp, a), 0.16); await turn(h, yaw, 0.1);
    const say = () => { if (A.onHit) A.onHit((h.style.word || WORD)[h.kind], mid, h, v); };
    if (h.style.id === 'xmas') await HV.xmas.hit[h.kind](h, v, { a, vp, mid, dir, yaw, big, say, freeze, die, arm, travel });
    else if (h.kind === 'pawn' || h.kind === 'king') {
      const st = vp.clone().addScaledVector(dir, -0.66); if (a.distanceTo(st) > 0.15) await travel(h, st, { d: 0.22 }); await arm(h, 0, -1.15, 0.12); sfx('slash');
      const s = arm(h, -1.15, 1.7, 0.13, E.in); tw(0.13, (k) => { h.body.rotation.x = 0.3 * k; }); FX.slash(mid, yaw, col, h.kind === 'king' ? 1.15 : 0.9, 0.5); await s; if (h.kind === 'king') FX.slash(mid, yaw, '#ffffff', 1.1, -0.6); sfx('hit'); say(); await freeze(0.05); await die(v, dir, col, big);
    } else if (h.kind === 'knight') {
      sfx('whoosh'); const top = 1.9; await tw(0.34, (k, r) => { h.root.position.lerpVectors(a, vp, k * 0.92); h.root.position.y = Math.sin(r * Math.PI * 0.5) * top; h.body.rotation.x = -0.5 * k; }, E.out); const b = h.root.position.clone();
      await tw(0.13, (k) => { h.root.position.lerpVectors(b, V(vp.x, 0.35, vp.z), k); h.body.rotation.x = -0.5 + k * 0.85; }, E.in); sfx('boom'); say(); FX.puff(vp, 14, '#ffffff', 2.1); FX.ring(vp, '#ffffff', 1.9, 0.5); St.rig.shake = 0.24; await freeze(0.06); const dd = die(v, dir, col, big); await tw(0.12, (k) => { h.root.position.y = 0.35 * (1 - k); }); await dd;
    } else if (h.kind === 'bishop') {
      sfx('magic'); FX.circle(a, col, 0.62, 0.75); FX.circle(vp, col, 0.72, 0.8); tw(0.2, (k) => { h.root.position.y = 0.22 * k; }); await arm(h, 0, -0.75, 0.24); for (let i = 0; i < 10; i++) St.sparks.add({ x: vp.x + (Math.random() - 0.5) * 1.1, y: 0.05, z: vp.z + (Math.random() - 0.5) * 1.1, vy: 1.6 + Math.random(), s: 0.08, life: 0.5, shape: 1, col });
      FX.beam(vp, col, 0.46, 0.55); await wait(0.08); sfx('hit'); say(); await freeze(0.05); await die(v, V(0, 0, 0), col, big); await tw(0.1, (k) => { h.root.position.y = 0.22 * (1 - k); });
    } else if (h.kind === 'rook') {
      const st = vp.clone().addScaledVector(dir, -0.72); await tw(0.14, (k) => { h.root.position.copy(a).addScaledVector(dir, -0.16 * k); h.body.rotation.x = -0.2 * k; }); sfx('whoosh'); const b = h.root.position.clone(); await tw(0.17 + a.distanceTo(st) * 0.02, (k) => { h.root.position.lerpVectors(b, st, k); h.body.rotation.x = 0.35 * k; if (Math.random() < 0.6) FX.puff(h.root.position, 1, '#ffffff'); }, E.in);
      arm(h, -1.2, 1.7, 0.12, E.in); await wait(0.07); sfx('boom'); say(); FX.spikes(vp, St.board.b, 6); FX.slash(mid, yaw, '#ffffff', 0.95, 0); await freeze(0.07); await die(v, dir, col, true);
    } else {
      sfx('magic'); await tw(0.22, (k) => { h.root.position.y = 0.95 * k; h.root.rotation.y = yaw + k * Math.PI * 2; }, E.out); arm(h, 0, -1.1, 0.12); FX.circle(vp, col, 0.72, 0.75); const from3 = [0, 1, 2, 3, 4].map((i) => FX.star(V(h.root.position.x + (i - 2) * 0.35, 2.0 + Math.random() * 0.5, h.root.position.z), V(vp.x + (Math.random() - 0.5) * 0.3, 0.45, vp.z + (Math.random() - 0.5) * 0.3), col, 0.2 + i * 0.045)); await Promise.race(from3); arm(h, -1.1, 1.3, 0.12, E.in); sfx('hit'); say(); await freeze(0.05); await die(v, dir, col, true); const y0 = h.root.position.y; await tw(0.14, (k) => { h.root.position.y = y0 * (1 - k); });
    }
    unfocus(); h.body.rotation.x = 0; h.root.position.y = 0; const p = pos(to); if (h.root.position.distanceTo(p) > 0.05) await travel(h, p, { d: 0.2 }); h.root.position.copy(p); sfx('step'); squash(h); A.map.set(to, h); h.sq = to; h.face('happy'); arm(h, h.armG.rotation.x, 0, 0.15); await turn(h, h.facing, 0.16); h.busy = false; const F = h; setTimeout(() => { if (F.ex === 'happy' && !F.hop) F.face('normal'); }, 900);
  };
  A.promote = async (sq, kind) => { const o = A.map.get(sq); if (!o) return; const p = pos(sq), col = o.style[o.team].glow; sfx('promote'); FX.circle(p, col, 0.75, 1.0); FX.beam(p, col, 0.45, 0.9); o.busy = true; await tw(0.32, (k) => { o.root.rotation.y += 0.35; o.root.position.y = k * 0.5; }); group.remove(o.root); const h = A.place(sq, o.team, kind); h.busy = true; FX.burst(V(p.x, 0.7, p.z), [col, '#ffffff'], 26, { g: 1 }); await tw(0.35, (k) => { h.root.scale.setScalar(k); h.root.rotation.y = h.facing + (1 - k) * 6.28; }, E.back); h.busy = false; };

  // ---------- Kết liễu Vua ----------
  A.finale = async (atkSq, kingSq, ui) => {
    const h = A.map.get(atkSq), K = A.map.get(kingSq); if (!h || !K) return; h.busy = K.busy = true; h.hop = false; const P = h.style[h.team], col = P.glow === '#fff08a' ? '#ffc21f' : P.glow, kp = pos(kingSq).clone(), home = h.root.position.clone(), others = [...A.map.values()].filter((x) => x !== h && x !== K);
    let dir = kp.clone().sub(home).setY(0); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1); dir.normalize(); const side = V(dir.z, 0, -dir.x); if (side.z < 0) side.multiplyScalar(-1);
    const at = (b, f, s, y) => [b.x + dir.x * f + side.x * s, y, b.z + dir.z * f + side.z * s], yaw = Math.atan2(dir.x, dir.z);
    A.marks({}); ui.start(); K.fear = false; K.face('scare');
    others.forEach((o) => { o.busy = true; }); tw(0.35, (k) => others.forEach((o) => { o.root.scale.setScalar(Math.max(0.001, 1 - k)); }), E.in).then(() => others.forEach((o) => { o.root.visible = false; }));
    // 1. Vua run sợ
    const lit = (f, sd) => St.light(dir.x * f + side.x * sd, dir.z * f + side.z * sd); lit(-0.93, 0.3); tw(0.3, (k) => { h.root.scale.setScalar(Math.max(0.001, 1 - k)); }).then(() => { h.root.visible = false; h.root.scale.setScalar(1); }); const kd = St.need(1.35, 1.75, 30); turn(K, yaw + Math.PI, 0.3); const shake = tw(1.7, (k) => { K.body.position.x = Math.sin(k * 130) * 0.014; }, E.lin); sfx('check'); St.near(kd * 0.4);
    await St.fly(at(kp, -kd * 0.93, kd * 0.3, 0.95), [kp.x, 0.72, kp.z], 0.75, E.io, { fov: 30, roll: 0 }); ui.line('Không còn đường thoát…'); await St.fly(at(kp, -kd * 0.72, kd * 0.22, 0.8), [kp.x, 0.76, kp.z], 0.85, E.lin); await shake;
    // 2. Người ra đòn xuất hiện
    const gap = 2.5, a0 = kp.clone().addScaledVector(dir, -gap); h.root.visible = true; lit(0.86, 0.42); h.root.position.copy(a0); h.root.rotation.y = yaw; h.face('angry'); const hd = St.need(1.3, 1.7, 30), hh = h.h * 0.62; sfx('charge'); ui.skill(h);
    St.cut(at(a0, hd * 0.86, hd * 0.42, 0.42), [a0.x, hh, a0.z], 30, -0.08); St.near(hd * 0.35); FX.circle(a0, col, 1.0, 1.6); const chg = St.time; const spark = setInterval(() => { if (St.time - chg < 1.5) for (let i = 0; i < 2; i++) St.sparks.add({ x: a0.x + (Math.random() - 0.5) * 1.5, y: 0.02, z: a0.z + (Math.random() - 0.5) * 1.5, vy: 1.2 + Math.random() * 1.3, s: 0.08, life: 0.8, shape: 1, col }); }, 30);
    arm(h, 0, -0.9, 0.5); await St.fly(at(a0, hd * 0.66, hd * 0.24, 0.52), [a0.x, hh + 0.05, a0.z], 1.35, E.out, { roll: 0.05 }); clearInterval(spark); ui.skillOff();
    // 3. Lao tới, chậm dần tới lúc chạm
    const m = kp.clone().addScaledVector(dir, -gap / 2), wd = St.need(gap + 1.5, 2.1, 34); lit(-0.1, 1); St.cut(at(m, -0.3, wd, 0.75), [m.x, 0.75, m.z], 34, 0.04); St.near(wd - 1.6); K.face('scare'); sfx('whoosh');
    const kc = V(kp.x, 0.62, kp.z), kill = {
      pawn: async () => { await tw(0.3, (k) => { h.root.position.copy(a0).addScaledVector(dir, k * (gap + 0.9)); h.body.rotation.x = 0.4; FX.trail(h.root.position, col, 0.1); }, E.in); FX.slash(kc, yaw, col, 1.7, 0.45, 0.5); FX.slash(kc, yaw, '#ffffff', 1.5, -0.5, 0.45); sfx('slash'); h.armG.rotation.x = 1.5; },
      knight: async () => { await tw(0.5, (k, r) => { h.root.position.copy(a0).addScaledVector(dir, k * gap); h.root.position.y = Math.sin(r * Math.PI * 0.5) * 2.7; h.body.rotation.x = -0.6 * k; St.shot.l.y = 0.75 + k * 0.7; }, E.out); const b = h.root.position.clone(); St.speed = 0.4; await tw(0.17, (k) => { h.root.position.lerpVectors(b, V(kp.x, 0.55, kp.z), k); h.body.rotation.x = 0.35; St.shot.l.y = 1.45 - k * 0.7; }, E.in); FX.ring(kp, '#ffffff', 3.4, 0.8); FX.puff(kp, 20, '#ffffff', 3); },
      bishop: async () => { FX.circle(kp, col, 1.35, 2.2); FX.circle(kp, '#ffffff', 0.9, 2.0, 1.55); sfx('magic'); await tw(0.55, (k) => { h.root.position.y = k * 0.7; h.armG.rotation.x = -0.9 - k * 0.3; }); FX.beam(kp, col, 0.85, 1.5); },
      rook: async () => { await tw(0.2, (k) => { h.root.position.copy(a0).addScaledVector(dir, -0.3 * k); h.body.rotation.x = -0.25 * k; }); const b = h.root.position.clone(); await tw(0.3, (k) => { h.root.position.lerpVectors(b, kp.clone().addScaledVector(dir, -0.72), k); h.body.rotation.x = 0.35 * k; FX.puff(h.root.position, 1, '#ffffff'); }, E.in); arm(h, -1.2, 1.7, 0.1, E.in); await wait(0.07); FX.spikes(kp, St.board.b, 9); FX.ring(kp, '#ffffff', 2.8, 0.7); },
      queen: async () => { FX.circle(kp, col, 1.2, 2.0); await tw(0.4, (k) => { h.root.position.y = k * 1.5; h.root.rotation.y = yaw + k * 12.566; St.shot.l.y = 0.75 + k * 0.35; }, E.out); h.armG.rotation.x = -1.1; sfx('magic'); const l = []; for (let i = 0; i < 16; i++) l.push(FX.star(V(h.root.position.x + (Math.random() - 0.5) * 2, 3 + Math.random() * 1.2, h.root.position.z + (Math.random() - 0.5) * 2), V(kp.x + (Math.random() - 0.5) * 0.7, 0.4 + Math.random() * 0.4, kp.z + (Math.random() - 0.5) * 0.7), col, 0.32 + i * 0.03)); h.armG.rotation.x = 1.2; await l[9]; },
    }; kill.king = kill.pawn; const xm = h.style.id === 'xmas'; if (xm) await HV.xmas.kill[h.kind](h, { a0, kp, kc, gap, dir, yaw, arm }); else await kill[h.kind]();
    // 4. Khoảnh khắc trúng đòn
    K.face('hurt'); ui.flash(); sfx('boom'); St.rig.shake = 0.34; if (xm) HV.xmas.pop(kc, 64, { v: 4.6, s: 1.5, life: 1.2 }); else FX.burst(kc, [col, '#ffffff', '#ffd12e'], 46, { v: 4.4, s: 0.13, life: 1.1, g: 3 }); St.speed = 0.06; const fw = St.need(2.5, 2.3, 34); St.near(fw - 1.5); St.fly(at(kp, -0.35, fw, 0.8), [kp.x + dir.x * 0.1, 0.85, kp.z + dir.z * 0.1], 0.5, E.out, { roll: -0.05, real: true }); await wait(0.3, true); St.speed = 0.42;
    const hat = K.hat, hp = V(0, 0, 0); hat.getWorldPosition(hp); const hq = hat.getWorldQuaternion(new T.Quaternion()), hs = hat.getWorldScale(V(0, 0, 0)); hat.removeFromParent(); St.scene.add(hat); const hatG = new T.Group(); St.scene.add(hatG); const c0 = V(kp.x, 0.07 + 0.86 * K.k, kp.z); hatG.position.copy(c0); hat.quaternion.copy(hq); hat.scale.copy(hs); hat.position.copy(hp).sub(c0); hatG.add(hat); A.crown = hatG;
    const land = kp.clone().addScaledVector(dir, 0.35).addScaledVector(side, 0.55); land.x = St.clamp(land.x, -3.8, 3.8); land.z = St.clamp(land.z, -3.8, 3.8);
    const fly = tw(1.15, (k, r) => { hatG.position.lerpVectors(c0, V(land.x, 0.13, land.z), r); hatG.position.y = c0.y * (1 - r) + 0.13 * r + Math.sin(r * Math.PI) * 1.35; hatG.rotation.set(r * 9.2, r * 3, r * 2); }, E.lin);
    const p0 = K.root.position.clone(); await tw(0.42, (k) => { K.root.position.copy(p0).addScaledVector(dir, k * 0.28); K.body.rotation.x = -0.55 * k; K.body.position.y = 0.075 + Math.sin(k * Math.PI) * 0.2; }, E.out); await tw(0.28, (k) => { K.body.rotation.x = -0.55 + k * 1.0; K.body.position.y = 0.075 - k * 0.05; }, E.in); await wait(0.12);
    sfx('shatter'); FX.beam(K.root.position, K.style[K.team].glow, 0.5, 1.7); FX.shatter(K, 320, { noHat: true, rise: 2.4, d: 1.9, light: K.style[K.team].glow }); group.remove(K.root); A.map.delete(kingSq); St.speed = 0.7; await fly; sfx('crown');
    // 5. Vương miện rơi lại trên bàn
    St.speed = 1; const cd = St.need(1.9, 1.9, 30), hx = h.root.position.clone(); const stand = kp.clone().addScaledVector(dir, -0.75); tw(0.35, (k) => { h.root.position.lerpVectors(hx, stand, k); h.body.rotation.x *= 1 - k; h.armG.rotation.x *= 1 - k; }); h.face('happy'); const vd = V(land.x - stand.x, 0, land.z - stand.z).normalize(); turn(h, Math.atan2(vd.x, vd.z), 0.35);
    tw(0.75, (k, r) => { hatG.position.y = 0.13 + Math.abs(Math.sin(r * Math.PI * 2.4)) * 0.26 * (1 - r); hatG.rotation.set(9.2 + r * 1.75, 3 + r * 2.2, 2 - r * 0.7); }, E.lin); const look = V((land.x + stand.x) / 2, 0.5, (land.z + stand.z) / 2);
    St.light(vd.x, vd.z); St.near(cd * 0.5); St.fly([look.x + vd.x * cd + side.x * 0.3, 0.6, look.z + vd.z * cd + side.z * 0.3], [look.x, 0.5, look.z], 1.0, E.io, { fov: 30, roll: 0 }); await wait(1.5); ui.end(); h.back = home;
  };
  A.afterFinale = () => { unfocus(); if (A.crown) { St.scene.remove(A.crown); A.crown = null; } A.map.forEach((h) => { h.root.visible = true; h.root.scale.setScalar(1); h.busy = false; h.body.rotation.set(0, 0, 0); h.body.position.x = 0; h.root.position.copy(pos(h.sq)); h.root.rotation.y = h.facing; if (h.ex !== 'normal') h.face('normal'); }); St.speed = 1; };
})();
