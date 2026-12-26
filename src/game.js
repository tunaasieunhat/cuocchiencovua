/* Điều khiển ván cờ: lượt đi, chọn quân, máy đi, hoàn tác, gợi ý, kết thúc và thưởng xu. */
(function () {
  const St = HV.stage, A = HV.actors, S = HV.store, sfx = (n, a) => HV.sfx.play(n, a), C = createChess();
  const G = (HV.game = { C, on: false, busy: false, sel: -1, to: [], log: [], cur: -1 }); let token = 0;
  const kind = (p) => HV.KINDS[p & 7], myTurn = () => G.on && !G.busy && !G.over && (G.mode === 'duo' || C.side === G.me);
  G.myTurn = myTurn;
  const view = (sd) => (sd ? Math.PI : 0);
  G.defaultView = () => { const r = St.rig; r.gaz = view(G.mode === 'duo' ? (S.set.spin ? C.side : 0) : G.me); r.gel = G.top ? 1.565 : St.W < St.H ? 1.02 : 0.88; r.gzoom = 1; St.light(Math.sin(r.gaz), Math.cos(r.gaz)); St.wake(); };

  G.start = (o) => {
    token++; A.afterFinale(); St.shotEnd(); St.speed = 1; St.skip = false; C.load(); Object.assign(G, { on: true, over: false, busy: false, sel: -1, to: [], hint: null, log: [], cap: [[], []], combo: [0, 0], mode: o.mode, level: o.level, me: o.me || 0, foe: o.foe || null, fin: null, res: null, undos: 3, hints: 3, checks: 0, undone: false, last: null });
    if (o.saved) { const g = o.saved; for (const m of g.moves) { if (!C.legal().includes(m)) break; note(m); C.push(m); } G.undos = g.undos; G.hints = g.hints; G.checks = g.checks || 0; }
    G.skins(); A.sync(C); HV.ui.enter(); const r = St.rig; G.defaultView(); r.az = r.gaz + (St.reduce ? 0 : 0.7); r.el = r.gel; r.snap = true; r.dirty = true; refresh(); save(); if (o.saved) return next(); const my = token, ready = () => { HV.ui.toast(o.mode === 'duo' ? 'Phe sáng đi trước' : G.me ? 'Bạn cầm phe tối. Hãy bảo vệ Vua!' : 'Bạn đi trước. Hãy bảo vệ Vua!'); next(); };
    if (A.quick || St.reduce) return ready(); intro(my).then(() => { if (my === token) { G.busy = false; refresh(); ready(); } });
  };
  // Màn mở trận: hai Vua đối mặt (VS), rồi quân đáp xuống bàn
  async function intro(my) {
    G.busy = true; A.hide(); const ui = HV.ui.intro; ui.start(G); await St.wait(1.75, true); if (my !== token) return; ui.open(); await A.entrance(() => my === token); if (my !== token) return; St.skip = false; ui.end();
  }
  G.resume = () => { const g = S.game(); if (g) G.start({ mode: g.mode, level: g.level, me: g.me, saved: g }); };
  G.skins = () => { A.skin = null; if (G.mode === 'net') { A.skin = {}; A.skin[G.me ? 'l' : 'd'] = HV.byId(HV.STYLES, G.foe.style); } };       // đấu online: đối thủ ra trận bằng bộ nhân vật của họ
  G.quit = () => { token++; HV.net.leave(); G.on = false; A.marks({}); };
  const save = () => G.mode !== 'net' && S.game(G.over ? null : { mode: G.mode, level: G.level, me: G.me, moves: C.moves(), undos: G.undos, hints: G.hints, checks: G.checks });
  function note(m) { const i = C.info(m); G.log.push(C.san(m)); if (i.cap) { G.cap[C.side].push(i.cap & 7); } G.combo[C.side] = i.cap ? G.combo[C.side] + 1 : 0; G.last = [i.from, i.to]; return i; }
  function refresh() {
    const ck = G.on && C.inCheck() ? C.kingAt(C.side) : -1; A.map.forEach((h) => { const k = h.kind === 'king' && h.sq === ck && !G.over; if (h.fear !== k && h.kind === 'king') A.fear(h, k); });
    A.marks({ last: G.last, check: ck, sel: G.cur >= 0 && G.sel < 0 ? G.cur : G.sel, to: G.sel >= 0 ? G.to : [], hint: G.hint }); HV.ui.hud(G);
  }
  G.refresh = refresh;

  function select(s) {
    if (G.sel >= 0) A.ungreet(A.map.get(G.sel)); G.hint = null; G.sel = s; G.to = [];
    if (s >= 0) { const seen = {}; G.to = C.legal().filter((m) => (m & 127) === s).map((m) => C.info(m)).filter((i) => (seen[i.to] ? false : (seen[i.to] = 1))); A.greet(A.map.get(s)); sfx('pick'); if (!G.to.length) HV.ui.toast(C.inCheck() ? 'Quân này không cứu được Vua lúc này' : 'Quân này chưa có nước đi'); }
    refresh();
  }
  G.tap = async (s) => {
    if (!myTurn() || s < 0) return; const p = C.at(s), mine = p && p >> 3 === C.side;
    if (G.sel >= 0 && G.to.some((m) => m.to === s)) return go(G.sel, s); if (mine) return select(s === G.sel ? -1 : s);
    if (G.sel >= 0) { sfx('no'); select(-1); } else if (p) { sfx('tap'); HV.ui.toast(HV.ROLE[kind(p)].vn + ' của đối thủ: ' + HV.ROLE[kind(p)].move); }
  };
  async function go(f, t) { let ms = C.legal().filter((m) => (m & 127) === f && ((m >> 7) & 127) === t); if (!ms.length) return; let m = ms[0]; if (ms.length > 1) { const k = await HV.ui.promo(C.side); if (!k || !myTurn()) return select(-1); m = ms.find((x) => ((x >> 14) & 7) === k); } return play(m); }

  async function play(m) {
    const my = token, sd = C.side; G.busy = true; if (G.sel >= 0) { const h = A.map.get(G.sel); if (h) h.hop = false; } G.sel = -1; G.to = []; G.hint = null; G.cur = -1; const i = note(m), combo = G.combo[sd]; G.lastCap = i.cap ? { sd, combo } : null; if (G.mode === 'net' && sd === G.me) HV.net.sent(m); C.push(m); A.map.forEach((h) => { if (h.fear) A.fear(h, false); }); A.marks({ last: G.last }); if (C.inCheck() && G.mode !== 'duo' && C.side === G.me) G.checks++; const st = C.status(); G.over = !['play', 'check'].includes(st); if (G.over) settle(st, sd); save();
    if (i.castle) { const k = i.to > i.from; await Promise.all([A.move(i.from, i.to), A.move(k ? i.to + 1 : i.to - 2, k ? i.to - 1 : i.to + 1)]); } else if (i.cap) await A.capture(i.from, i.to, i.capSq, combo); else await A.move(i.from, i.to);
    if (my !== token) return; if (i.promo) await A.promote(i.to, HV.KINDS[i.promo]); if (my !== token) return; refresh();
    if (G.over) return finish(st, sd, my); if (st === 'check') { sfx('check'); St.rig.shake = 0.1; HV.ui.banner(G.mode !== 'duo' && C.side === G.me ? 'BẢO VỆ VUA!' : 'CHIẾU!', C.side === (G.mode !== 'duo' ? G.me : C.side)); await St.wait(0.55); } if (my !== token) return; G.busy = false; if (G.mode === 'duo' && S.set.spin) G.defaultView(); refresh(); next();
  }
  G.play = play;
  async function next() {
    if (G.mode === 'net') return HV.net.turn(); if (G.over || G.mode === 'duo' || C.side === G.me) return; const my = token; G.busy = true; HV.ui.hud(G); const t = performance.now(), r = await HV.think(C.moves(), HV.byId(HV.LEVELS, G.level).ai); const left = 480 - (performance.now() - t); if (left > 0) await new Promise((q) => setTimeout(q, left)); if (my !== token || G.over) return; const m = C.legal().includes(r.m) ? r.m : C.legal()[0]; G.busy = false; play(m);
  }

  // Thưởng được ghi ngay khi ván kết thúc, trước cả hoạt cảnh, nên thoát giữa chừng cũng không mất
  function settle(st, sd, resign) {
    const win = st === 'mate' ? sd : resign !== undefined ? resign ^ 1 : -1, R = (G.res = { st, win, rows: [], total: 0 }); if (G.mode === 'duo') return;
    if (G.mode === 'net') { const O = HV.ONLINE; if (C.plies >= O.min && !['broken', 'lost'].includes(st)) { R.total = win === G.me ? O.win : win < 0 ? O.draw : 0; if (R.total) { R.rows.push([win < 0 ? 'Hòa cờ' : 'Thắng online', R.total]); S.earn(R.total); } } S.count(win === G.me); HV.net.over(); return; }
    const lv = HV.byId(HV.LEVELS, G.level), add = (a, b) => { R.rows.push([a, b]); R.total += b; };
    if (win === G.me) add('Thắng AI cấp ' + lv.name, lv.coins); else if (win < 0) add('Hòa cờ', HV.DRAW); S.count(win === G.me); if (R.total) S.earn(R.total);
  }
  async function finish(st, sd, my) {
    if (st === 'mate') { const kq = C.kingAt(C.side), l = C.attackers(kq, sd), a = l.includes(G.last[1]) ? G.last[1] : l[0]; G.fin = [a, kq]; await St.wait(0.35); if (my !== token) return; await finale(my); } else { sfx('step'); await St.wait(0.6); } if (my !== token) return; HV.ui.result(G);
  }
  async function finale(my) { St.skip = false; await A.finale(G.fin[0], G.fin[1], HV.ui.cine); St.skip = false; St.speed = 1; }
  G.replay = async () => { if (!G.fin) return; const my = ++token; A.afterFinale(); A.sync(C); St.shotEnd(); await finale(my); if (my === token) HV.ui.result(G, true); };
  G.end = (st, loser) => { if (!G.on || G.over) return; token++; HV.ui.intro.stop(); G.over = true; G.busy = false; G.fin = null; settle(st, 0, loser); save(); refresh(); HV.ui.result(G); };
  G.resign = () => { if (!G.on || G.over) return; if (G.mode === 'net') HV.net.resign(); G.end('resign', G.mode === 'duo' ? C.side : G.me); };
  G.undo = () => { if (G.mode === 'net' || !myTurn() || !C.plies) return sfx('no'); if (G.mode === 'ai') { if (G.undos < 1) { sfx('no'); return HV.ui.toast('Hết lượt đi lại trong ván này'); } if (C.plies < 2) return sfx('no'); } const n = G.mode === 'ai' ? 2 : 1, ms = C.moves().slice(0, -n); if (G.mode === 'ai') G.undos--; const ch = G.checks; C.load(); G.log = []; G.cap = [[], []]; G.combo = [0, 0]; G.last = null; ms.forEach((m) => { note(m); C.push(m); }); G.checks = ch; G.sel = -1; G.to = []; G.hint = null; A.sync(C); save(); sfx('whoosh'); if (G.mode === 'duo' && S.set.spin) G.defaultView(); refresh(); };
  G.askHint = async () => { if (G.mode === 'net' || !myTurn()) return sfx('no'); if (G.mode === 'ai' && G.hints < 1) { sfx('no'); return HV.ui.toast('Hết lượt gợi ý trong ván này'); } const my = token, n = C.plies; G.busy = true; HV.ui.hud(G); HV.ui.toast('Đang tính nước hay…'); const r = await HV.think(C.moves(), { time: 900 }); if (my !== token || n !== C.plies) return; G.busy = false; if (G.mode === 'ai') G.hints--; if (G.sel >= 0) A.ungreet(A.map.get(G.sel)); G.sel = -1; const i = C.info(r.m); G.hint = [i.from, i.to]; save(); HV.ui.toast('Gợi ý: ' + HV.ROLE[kind(i.piece)].vn + ' ' + C.name(i.from) + ' đến ' + C.name(i.to)); refresh(); };

  // ---------- Chạm, kéo, chụm ----------
  function pick(x, y) {
    const r = St.ray(x, y), pl = r.direction.y < 0 ? -r.origin.y / r.direction.y : -1; let sq = -1; if (pl > 0) { const px = r.origin.x + r.direction.x * pl, pz = r.origin.z + r.direction.z * pl, c = Math.floor(px + 4), k = Math.floor(4 - pz); if (c >= 0 && c < 8 && k >= 0 && k < 8) sq = k * 16 + c; }
    let best = 1e9, hit = -1; const v = new THREE.Vector3(); A.map.forEach((h, s) => { for (const [f, w] of [[0.18, 0.3], [0.48, 0.24], [0.78, 0.23]]) { v.set(h.root.position.x, h.h * f, h.root.position.z).sub(r.origin); const t = v.dot(r.direction); if (t < best && v.lengthSq() - t * t < w * w) { best = t; hit = s; } } });
    if (hit < 0) return sq; const p = C.at(hit), mine = p >> 3 === C.side; if (mine || (G.sel >= 0 && G.to.some((m) => m.to === hit))) return hit; if (G.sel >= 0 && G.to.some((m) => m.to === sq)) return sq; return hit;
  }
  G.pick = pick;
  G.input = (el) => {
    const P = new Map(); let sx = 0, sy = 0, moved = false, pin = 0;
    el.style.touchAction = 'none'; el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ } if (P.size === 1) { sx = e.clientX; sy = e.clientY; moved = false; } else { moved = true; const [a, b] = [...P.values()]; pin = Math.hypot(a[0] - b[0], a[1] - b[1]); } St.wake(); });
    el.addEventListener('pointermove', (e) => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (P.size === 1 && !moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 9) return; p[0] = e.clientX; p[1] = e.clientY; const r = St.rig; if (St.shotOn || !G.on) return; St.wake(); if (P.size === 1) { if (!moved) { moved = true; return; } r.gaz -= dx * 0.006; r.az -= dx * 0.004; r.gel = St.clamp(r.gel + dy * 0.005, 0.35, 1.565); G.top = false; } else { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) r.gzoom = St.clamp(r.gzoom * pin / d, 0.4, 1.35); pin = d; } });
    const up = (e) => { const p = P.get(e.pointerId); P.delete(e.pointerId); if (e.type === 'pointerup' && p && !moved && P.size === 0 && G.on && !St.shotOn) G.tap(pick(e.clientX, e.clientY)); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', (e) => { e.preventDefault(); if (St.shotOn || !G.on) return; St.rig.gzoom = St.clamp(St.rig.gzoom * Math.exp(e.deltaY * 0.001), 0.4, 1.35); St.wake(); }, { passive: false });
    addEventListener('keydown', (e) => { if (!G.on || HV.ui.modal() || St.shotOn) return; const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (D) { e.preventDefault(); const f = Math.cos(St.rig.gaz) < 0 ? -1 : 1; if (G.cur < 0) G.cur = G.sel >= 0 ? G.sel : C.kingAt(C.side); const c = (G.cur & 7) + D[0] * f, r = (G.cur >> 4) + D[1] * f; if (c >= 0 && c < 8 && r >= 0 && r < 8) G.cur = r * 16 + c; refresh(); if (G.sel >= 0) A.marks({ last: G.last, sel: G.cur, to: G.to, check: C.inCheck() ? C.kingAt(C.side) : -1 }); } else if ((e.key === 'Enter' || e.key === ' ') && G.cur >= 0 && (!document.activeElement || document.activeElement === document.body)) { e.preventDefault(); G.tap(G.cur); } else if (e.key === 'Escape' && G.sel >= 0) select(-1); });
  };
})();
