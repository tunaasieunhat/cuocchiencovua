/* Giao diện: trang chủ, thanh trong ván, cửa hàng, các bảng, chữ hiệu ứng. */
(function () {
  const St = HV.stage, A = HV.actors, S = HV.store, G = HV.game, U = (HV.ui = {}), MU = HV.music, sfx = (n, a) => HV.sfx.play(n, a);
  const $ = (i) => document.getElementById(i), esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'), coin = '<svg><use href="#i-coin"/></svg>', body = document.body;
  const style = () => HV.byId(HV.STYLES, S.w.style), board = () => HV.byId(HV.BOARDS, S.w.board), pic = (t, k, ex, st) => St.portrait(st || style(), t, k, ex);
  const glyphs = {}; const glyph = (k) => glyphs[k] || (glyphs[k] = A.glyph(k, null, '#1b1530', 48).toDataURL());
  let onClose = null, where = 'home';

  // ---------- Bảng chung ----------
  function open(title, html, o) { o = o || {}; onClose = o.close || null; $('sheet').querySelector('h2').textContent = title; $('sheet-b').innerHTML = html; $('b-close').hidden = !!o.lock; $('veil').className = o.clear ? 'clear' : ''; $('veil').hidden = false; $('sheet-b').scrollTop = 0; const f = $('sheet-b').querySelector('.go,button'); if (f) f.focus({ preventScroll: true }); }
  function shut(quiet) { if ($('veil').hidden) return; $('veil').hidden = true; const f = onClose; onClose = null; if (f && !quiet) f(); }
  U.modal = () => !$('veil').hidden; $('b-close').onclick = () => { sfx('tap'); shut(); }; $('veil').addEventListener('pointerdown', (e) => { if (e.target === $('veil') && !$('b-close').hidden) shut(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && U.modal() && !$('b-close').hidden) shut(); });
  const on = (sel, f) => $('sheet-b').querySelectorAll(sel).forEach((b) => { b.onclick = () => f(b); });
  let tt; U.toast = (s) => { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1400 + s.length * 32); };
  U.banner = (s, bad) => { if (bad && !G.over) danger(); const b = $('banner'); b.className = ''; void b.offsetWidth; b.textContent = s; b.className = 'on' + (bad ? ' bad' : ''); };
  function coins(pop) { const c = $('coins'); c.querySelector('b').textContent = S.coins().toLocaleString('vi-VN'); if (pop) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }

  // ---------- Khung máy quay theo giao diện ----------
  function inset() {
    const w = St.W, h = St.H, r = St.rig; if (where === 'shop') { const s = $('sheet').getBoundingClientRect(); r.inset = w >= 820 ? [70, w - s.left + 10, 14, 14] : [64, 6, h - s.top + 4, 6]; } else { const t = $('top').getBoundingClientRect(), b = $('bot').getBoundingClientRect(); r.inset = w > h ? [16, 16, 16, b.right > w * 0.45 ? 16 : b.right + 6] : [t.bottom + 6, 4, h - b.top + 6, 4]; if (w > h && h > 480 && w < 1100) r.inset[0] = 60; } r.dirty = true; r.box = St.W < St.H ? 4.3 : 4.6;
  }
  function pose() {                                       // cảnh nhóm nhân vật
    const wide = St.W >= 820 && where === 'home', shop = where === 'shop'; let W = St.W, H = St.H, ox = 0, oy = 0; if (shop) { const s = $('sheet').getBoundingClientRect(); if (W >= 820) { ox = (W - s.left) / 2; W = s.left; } else { oy = (H - s.top) / 2 - 20; H = s.top - 60; } } else if (wide) { ox = -W * 0.23; W *= 0.54; } else if (W > H) { ox = -W * 0.25; W *= 0.48; } else { const a = document.querySelector('#home .title').getBoundingClientRect().bottom, b = document.querySelector('#home nav').getBoundingClientRect().top; oy = St.H / 2 - (a + b) / 2; H = b - a; }
    const t = Math.tan((28 * Math.PI) / 360), d = Math.max((shop ? 3.3 : 2.9) / 2 / (t * (W / St.H)), (shop ? 2.2 : 2.15) / 2 / (t * (H / St.H))); return { d, off: [ox, oy] };
  }
  St.hook((dt, t) => { if ((where === 'home' || (where === 'shop' && tab === 's')) && P) { const a = St.reduce ? 0 : Math.sin(t * 0.35) * 0.16, d = P.d; St.shotOn = true; St.cut([Math.sin(a) * d, 0.62 + d * 0.23, Math.cos(a) * d + 0.2], [0, 0.55, 0.1], 28, 0, P.off); if (!St.reduce) St.wake(60); } });
  let P = null, tab = 's';
  addEventListener('resize', () => { if (where === 'game') inset(); else { P = pose(); if (where === 'shop') inset(); } });

  // ---------- Trang chủ ----------
  const TEAM = [['l', 'king', 0, 0.35, 0], ['l', 'queen', -0.82, 0.12, 0.12], ['l', 'rook', 0.82, 0.12, -0.12], ['l', 'bishop', -1.22, -0.8, 0.12], ['l', 'knight', 1.2, -0.8, -0.3], ['l', 'pawn', -0.42, 1.12, 0.1], ['d', 'pawn', 0.45, 1.12, -0.1]];
  function home() { G.quit(); where = 'home'; clearTimeout(calmT); MU.go('home', 1); $('b-music').hidden = false; U.intro.stop(); if (endSkip) endSkip(); shut(true); A.afterFinale(); A.marks({}); $('hud').hidden = true; $('home').hidden = false; $('coins').hidden = false; body.classList.remove('cine'); A.style = style(); St.setBoard(board()); A.troupe(TEAM.map(([team, kind, x, z, r]) => ({ team, kind, x, z, r }))); const g = S.game(); $('b-resume').hidden = !g || !g.moves || !g.moves.length; coins(); P = pose(); St.light(0, 1); St.skip = false; St.speed = 1; }
  U.home = home;
  U.enter = () => { where = 'game'; $('b-music').hidden = true; P = null; shut(true); $('home').hidden = true; $('hud').hidden = false; $('coins').hidden = false; body.classList.remove('cine'); U.hud(G); inset(); };

  // ---------- Nhạc theo tình huống ----------
  let calmT, dangerAt = 0;
  function danger() { clearTimeout(calmT); if (MU.now !== 'danger') dangerAt = performance.now(); MU.go('danger', 0.12); }
  function mood() {                                       // Vua hết nguy thì nhạc căng còn giữ tối thiểu 6 giây cho đỡ giật cục
    if (where !== 'game' || G.over) return; if (G.C.inCheck() && (G.mode === 'duo' || G.C.side === G.me)) { if (!G.busy) danger(); return; } clearTimeout(calmT);
    const left = MU.now === 'danger' ? 6000 - (performance.now() - dangerAt) : 0; if (left > 0) calmT = setTimeout(() => { if (where === 'game' && !G.over) MU.go('battle', 1.6); }, left); else MU.go('battle', 1);
  }

  let level = 'easy', sideSel = '0';
  const press = (sel, b) => $('sheet-b').querySelectorAll(sel).forEach((x) => x.setAttribute('aria-pressed', x === b));
  function setup() {
    open('Chọn trận', `<div><h3>Cấp độ</h3><div class="opts">${HV.LEVELS.map((l) => `<button class="opt lv" data-i="${l.id}" aria-pressed="${l.id === level}"><span>${l.name}<small>${l.note}</small></span><span class="pay">${coin}+${l.coins}</span></button>`).join('')}</div></div><div><h3>Phe của bạn</h3><div class="opts c3">${[['0', 'Sáng'], ['1', 'Tối'], ['r', 'Ngẫu nhiên']].map(([v, n]) => `<button class="opt sd" data-i="${v}" aria-pressed="${v === sideSel}">${n}</button>`).join('')}</div></div><button class="hot go" id="s-go">Vào trận</button><p class="note">Thưởng thêm khi thắng: Vua chưa bị chiếu +${HV.BONUS.calm}, giữ được Hậu +${HV.BONUS.queen}, thắng trong 30 nước +${HV.BONUS.fast}. Hòa được ${HV.BONUS.draw} xu.</p>`);
    on('.lv', (b) => { level = b.dataset.i; sfx('tap'); press('.lv', b); }); on('.sd', (b) => { sideSel = b.dataset.i; sfx('tap'); press('.sd', b); }); on('#s-go', () => G.start({ mode: 'ai', level, me: sideSel === 'r' ? (Math.random() * 2) | 0 : +sideSel })); $('s-go').focus({ preventScroll: true });
  }
  $('b-play').onclick = () => { sfx('tap'); setup(); }; $('b-duo').onclick = () => { sfx('tap'); G.start({ mode: 'duo', level: 'easy', me: 0 }); }; $('b-resume').onclick = () => { sfx('tap'); G.resume(); }; $('b-help').onclick = () => { sfx('tap'); help(); }; $('b-shop').onclick = () => { sfx('tap'); shop(home); };

  // ---------- Thanh trong ván ----------
  const VAL = [0, 1, 3, 3, 5, 9];
  U.hud = (G) => {
    if (!G.cap) return; mood(); const flip = G.mode === 'duo' ? (S.set.spin ? G.C.side : 0) : G.me, me = flip, foe = flip ^ 1, lv = HV.byId(HV.LEVELS, G.level), sum = (s) => G.cap[s].reduce((a, k) => a + VAL[k], 0), diff = sum(me) - sum(foe), chk = G.C.inCheck() && !G.over;
    const put = (el, s, name, d) => { el.classList.toggle('d', s === 1); el.children[0].src = pic(s ? 'd' : 'l', 'king', chk && G.C.side === s ? 'scare' : 'normal'); el.querySelector('b').textContent = name; el.querySelector('.cap').innerHTML = [...G.cap[s]].sort((a, b) => b - a).map((k) => `<img src="${glyph(HV.KINDS[k])}" alt="${HV.ROLE[HV.KINDS[k]].vn}">`).join('') + (d > 0 ? `<u>+${d}</u>` : ''); };
    put($('foe'), foe, G.mode === 'duo' ? (foe ? 'Phe tối' : 'Phe sáng') : 'Máy · ' + lv.name, -diff); put($('you'), me, G.mode === 'duo' ? (me ? 'Phe tối' : 'Phe sáng') : 'Bạn', diff);
    const t = $('turn'), mine = G.mode === 'duo' || G.C.side === G.me; t.textContent = G.over ? 'Hết ván' : chk && mine ? 'Vua bị chiếu' : mine ? (G.mode === 'duo' ? 'Tới lượt' : 'Lượt bạn') : 'Máy đang nghĩ'; t.className = G.over ? '' : chk && mine ? 'warn' : mine ? 'mine' : '';
    $('t-undo').querySelector('i').textContent = G.mode === 'ai' ? G.undos : ''; $('t-hint').querySelector('i').textContent = G.mode === 'ai' ? G.hints : ''; $('t-undo').disabled = !G.myTurn() || G.C.plies < (G.mode === 'ai' ? 2 : 1); $('t-hint').disabled = !G.myTurn();
  };
  $('t-undo').onclick = () => G.undo(); $('t-hint').onclick = () => G.askHint(); $('t-view').onclick = () => { sfx('tap'); G.top = !G.top; G.defaultView(); U.toast(G.top ? 'Nhìn từ trên xuống' : 'Góc nhìn 3D. Kéo để xoay, chụm để phóng to'); };
  $('t-log').onclick = () => { sfx('tap'); const l = G.log; let h = ''; for (let i = 0; i < l.length; i += 2) h += `<span>${i / 2 + 1}.</span><b>${esc(l[i])}</b><b>${esc(l[i + 1] || '')}</b>`; open('Nước đi', l.length ? `<div class="log">${h}</div><p class="note">V Vua, H Hậu, X Xe, T Tượng, M Mã. Dấu x là ăn quân, + là chiếu, # là chiếu hết.</p>` : '<p>Chưa có nước đi nào.</p>'); const b = $('sheet-b'); b.scrollTop = b.scrollHeight; };
  $('b-menu').onclick = () => { sfx('tap'); menu(); };
  function toggles() { return [['music', 'Nhạc nền', ''], ['sound', 'Tiếng hiệu ứng', ''], ['anim', 'Hoạt cảnh', 'Màn mở trận và chiêu ăn quân. Tắt để chơi nhanh hơn'], ['badges', 'Ký hiệu quân cờ', 'Huy hiệu nhỏ cho biết đó là quân gì'], ['spin', 'Xoay bàn theo lượt', 'Dùng khi chơi 2 người'], ['lite', 'Đồ họa nhẹ', 'Cho máy yếu hoặc bị nóng']].map(([k, n, d]) => `<label class="sw"><span>${n}${d ? `<small>${d}</small>` : ''}</span><input type="checkbox" id="set-${k}" ${S.set[k] ? 'checked' : ''}></label>`).join(''); }
  function apply() { HV.sfx.on = S.set.sound; MU.enable(S.set.music); $('b-music').setAttribute('aria-pressed', S.set.music); A.quick = !S.set.anim; A.badges = S.set.badges; if (St.lite !== S.set.lite) { St.quality(S.set.lite); A.inkAll(!S.set.lite); if (St.world) St.world.ink.visible = !S.set.lite; } St.wake(); }
  $('b-music').onclick = () => { S.set.music = !S.set.music; S.saveSet(); apply(); sfx('tap'); U.toast(S.set.music ? 'Đã bật nhạc' : 'Đã tắt nhạc'); };
  function menu() {
    open('Tạm nghỉ', `<div class="two"><button class="hot" id="m-back">Chơi tiếp</button><button id="m-home">Trang chủ</button><button id="m-shop">Cửa hàng</button><button id="m-help">Cách chơi</button></div><div>${toggles()}</div>${G.over ? '' : '<button id="m-resign">Đầu hàng</button>'}`);
    on('#m-back', () => shut()); on('#m-home', home); on('#m-shop', () => shop(back)); on('#m-help', help); let sure = false; on('#m-resign', (b) => { if (!sure) { sure = true; b.textContent = 'Bấm lần nữa để đầu hàng'; b.classList.add('hot'); } else { shut(true); G.resign(); } });
    $('sheet-b').querySelectorAll('input').forEach((i) => { i.onchange = () => { S.set[i.id.slice(4)] = i.checked; S.saveSet(); apply(); sfx('tap'); }; });
  }
  function back() { where = 'game'; P = null; A.style = style(); if (St.board !== board()) St.setBoard(board()); A.sync(G.C); St.shotEnd(); $('hud').hidden = false; inset(); G.defaultView(); St.rig.snap = true; G.refresh(); if (St.world) St.world.ink.visible = !S.set.lite; }

  // ---------- Cách chơi ----------
  function help() { open('Cách chơi', `<p>Luật cờ vua giữ nguyên, chỉ khác là mỗi quân là một nhân vật. <b>Bảo vệ Vua của bạn</b> và dồn Vua đối thủ tới đường cùng.</p><p>Chạm vào nhân vật để chọn, chấm xanh là ô đi được, vòng đỏ là quân ăn được. Kéo để xoay bàn cờ, chụm hai ngón để phóng to.</p>${['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'].map((k) => `<div class="hero"><img src="${pic('l', k, k === 'king' ? 'happy' : 'normal')}" alt=""><p><b>${HV.ROLE[k].vn}</b> <small>${HV.ROLE[k].title}</small><br>${HV.ROLE[k].move}</p></div>`).join('')}<div><h3>Nước đặc biệt</h3><p>Nhập thành: khi Vua và Xe chưa đi, chọn Vua rồi chạm ô cách 2 ô về phía Xe. Bắt Tốt qua đường và phong cấp cũng có đủ.</p></div><div><h3>Kiếm xu</h3><p>Thắng máy để nhận xu, cấp càng khó xu càng nhiều. Dùng xu mở bàn cờ và bộ nhân vật mới trong Cửa hàng.</p></div>`); }

  // ---------- Cửa hàng: xem thử ngay trên cảnh 3D ----------
  const thumb = {}; function boardThumb(cv, b) { const x = cv.getContext('2d'), W = (cv.width = 264), H = (cv.height = 164); const g = x.createLinearGradient(0, 0, 0, H); b.sky.forEach((c, i) => g.addColorStop(i / 2, c)); x.fillStyle = g; x.fillRect(0, 0, W, H); x.translate(W / 2, 98); const s = 27, pt = (i, k) => [(i - k) * s, (i + k - 4) * s * 0.52]; const quad = (a, c, col, y) => { x.fillStyle = col; x.beginPath(); a.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0], q[1] + (y || 0))); x.fill(); }; const e = 0.35; quad([pt(-e, -e), pt(4 + e, -e), pt(4 + e, 4 + e), pt(-e, 4 + e)], 0, b.edge, 13); quad([pt(-e, -e), pt(4 + e, -e), pt(4 + e, 4 + e), pt(-e, 4 + e)], 0, b.frame, 0); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) quad([pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1)], 0, (i + k) % 2 ? b.b : b.a); }
  const SHOW = [['l', 'king', -0.48, 0.62, 0.12], ['d', 'king', 0.48, 0.62, -0.12], ['l', 'queen', -1.22, 0.25, 0.2], ['d', 'queen', 1.22, 0.25, -0.2], ['l', 'rook', -0.86, -0.62, 0.1], ['d', 'knight', 0.86, -0.62, -0.3], ['l', 'pawn', 0, -0.35, 0]];
  function shop(ret) {
    const wasGame = where === 'game'; where = 'shop'; $('home').hidden = true; $('hud').hidden = true; $('coins').hidden = false; A.marks({}); let selS = S.w.style, selB = S.w.board;
    const draw = () => {
      const list = tab === 's' ? HV.STYLES : HV.BOARDS, k = tab, sel = tab === 's' ? selS : selB, it = HV.byId(list, sel), has = S.has(k, sel), eq = (tab === 's' ? S.w.style : S.w.board) === sel, lack = it.price - S.coins(), sc = $('sheet-b').querySelector('.goods'), x = sc && sc.dataset.t === tab ? sc.scrollLeft : 0, y = x || (sc && sc.dataset.t === tab) ? $('sheet-b').scrollTop : 0;
      open('Cửa hàng', `<div class="tabs" role="tablist"><button role="tab" data-t="s" aria-selected="${tab === 's'}">Nhân vật</button><button role="tab" data-t="b" aria-selected="${tab === 'b'}">Bàn cờ</button></div><div class="goods" data-t="${tab}">${list.map((g) => `<button class="good" data-i="${g.id}" aria-pressed="${g.id === sel}">${tab === 's' ? `<span class="pic"><img src="${pic('l', 'queen', 'normal', g)}" alt=""><img src="${pic('d', 'king', 'normal', g)}" alt=""></span>` : `<canvas data-b="${g.id}"></canvas>`}<b>${g.name}</b>${S.has(k, g.id) ? `<span class="pay tag">${(tab === 's' ? S.w.style : S.w.board) === g.id ? 'Đang dùng' : 'Đã có'}</span>` : `<span class="pay">${coin}${g.price}</span>`}</button>`).join('')}</div><button class="hot go" id="sh-go" ${eq || (!has && lack > 0) ? 'disabled' : ''}>${eq ? 'Đang dùng' : has ? 'Dùng ' + (tab === 's' ? 'bộ này' : 'bàn này') : lack > 0 ? `Còn thiếu ${lack} xu` : `Mở khóa với ${it.price} xu`}</button><p class="note">${it.note}. ${has ? '' : lack > 0 ? 'Thắng máy để kiếm thêm xu nhé.' : 'Bạn đang xem thử.'}</p>`, { clear: true, close: () => { P = null; ret(); } });
      const s2 = $('sheet-b').querySelector('.goods'); s2.scrollLeft = x; $('sheet-b').scrollTop = y; $('sheet-b').querySelectorAll('canvas').forEach((c) => boardThumb(c, HV.byId(HV.BOARDS, c.dataset.b)));
      on('[data-t]', (b) => { if (b.dataset.t !== tab) { tab = b.dataset.t; sfx('tap'); draw(); scene(); } }); on('.good', (b) => { if (tab === 's') selS = b.dataset.i; else selB = b.dataset.i; sfx('pick'); draw(); scene(); });
      on('#sh-go', () => { if (!has) { if (!S.buy(k, sel)) return; coins(true); sfx('promote'); U.banner('MỞ KHÓA!'); } else sfx('tap'); S.equip(k, sel); draw(); if (tab === 's') { (A.extra || []).forEach((h) => { h.face('happy'); h.hop = true; }); } });
    };
    const scene = () => { const st = HV.byId(HV.STYLES, selS), b = HV.byId(HV.BOARDS, selB); A.style = st; if (St.board !== b) St.setBoard(b); if (St.world) St.world.ink.visible = !S.set.lite; if (tab === 's') { St.light(0, 1); A.troupe(SHOW.map(([team, kind, x, z, r]) => ({ team, kind, x, z, r }))); P = pose(); } else { P = null; const c = createChess(); A.sync(c); St.shotEnd(); inset(); const r = St.rig; r.gaz = r.az = 0.5; r.gel = r.el = 0.72; r.gzoom = r.zoom = St.W < St.H ? 1.12 : 1.05; r.snap = true; } };
    draw(); requestAnimationFrame(() => { scene(); }); void wasGame;
  }

  // ---------- Phong cấp ----------
  U.promo = (sd) => new Promise((r) => { let done = false; const fin = (k) => { if (!done) { done = true; r(k); } }; open('Phong cấp cho Tốt', `<div class="opts c4">${[5, 4, 3, 2].map((k) => `<button class="opt" data-k="${k}"><img src="${pic(sd ? 'd' : 'l', HV.KINDS[k], 'happy')}" alt="">${HV.ROLE[HV.KINDS[k]].vn}</button>`).join('')}</div>`, { close: () => fin(0) }); on('.opt', (b) => { fin(+b.dataset.k); shut(true); }); });

  // ---------- Chữ truyện tranh, linh hồn bay về khay ----------
  A.onHit = (w, p, h, v) => { const [x, y] = St.project(p), n = G.lastCap ? G.lastCap.combo : 1, d = document.createElement('div'); d.className = 'word' + (n > 1 ? ' combo' : ''); d.innerHTML = n > 1 ? `LIÊN HOÀN ×${n}<small>Hạ ${HV.ROLE[v.kind].vn}</small>` : `${w}<small>Hạ ${HV.ROLE[v.kind].vn}</small>`; const m = Math.min(130, St.W * 0.32); d.style.left = St.clamp(x, m, St.W - m) + 'px'; d.style.top = St.clamp(y - 30, 110, St.H - 180) + 'px'; body.append(d); if (n > 1) sfx('combo', n); setTimeout(() => d.remove(), 950); };
  A.onSoul = (v, p) => { const el = G.lastCap && where === 'game' ? ($('you').classList.contains('d') === (G.lastCap.sd === 1) ? $('you') : $('foe')) : null; if (!el || St.reduce) { if (el) U.hud(G); return; } const [x, y] = St.project(p), t = el.querySelector('.cap').getBoundingClientRect(), i = new Image(); i.className = 'soul'; i.src = pic(v.team, v.kind, 'hurt'); i.style.left = x + 'px'; i.style.top = y + 'px'; body.append(i); const dx = t.left + 20 - x, dy = t.top + 8 - y, a = i.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'translate(0,-34px) scale(1.15)', opacity: 1, offset: 0.35 }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 60}px) scale(.8)`, offset: 0.7 }, { transform: `translate(${dx}px,${dy}px) scale(.25)`, opacity: 0.9 }], { duration: 850, easing: 'ease-in-out' }); a.onfinish = () => { i.remove(); if (where === 'game') U.hud(G); }; };

  // ---------- Lớp phim khi chiếu hết ----------
  U.cine = { start: () => { clearTimeout(calmT); MU.go('finale', 0.15); MU.ready(G.mode === 'ai' && G.res.win !== G.me ? 'lose' : 'win'); body.classList.add('cine'); $('b-skip').hidden = false; U.banner('CHIẾU HẾT!', G.mode === 'ai' && G.C.side === G.me); }, line: (s) => { $('line').textContent = s; $('line').classList.add('on'); }, skill: (h) => { $('line').classList.remove('on'); $('skill').children[0].textContent = HV.ROLE[h.kind].vn + ' · ' + HV.ROLE[h.kind].title; $('skill').children[1].textContent = HV.ROLE[h.kind].skill; body.classList.add('sk'); }, skillOff: () => body.classList.remove('sk'), flash: () => { MU.hit(); const f = $('flash'); f.className = ''; void f.offsetWidth; f.className = 'on'; }, end: () => { body.classList.remove('sk'); $('line').classList.remove('on'); $('b-skip').hidden = true; } };
  $('b-skip').onclick = () => { St.skip = true; St.speed = 1; };
  // ---------- Mở trận: hai Vua đối mặt ----------
  const later = (ms, f) => { let done = false; const g = () => { if (!done) { done = true; f(); } }; setTimeout(g, ms); return g; };
  U.intro = {
    start: (G) => {
      const v = $('vs'), foe = G.mode === 'duo' ? 1 : G.me ^ 1, nm = (s) => (G.mode === 'duo' ? (s ? 'Phe tối' : 'Phe sáng') : s === foe ? 'Máy · ' + HV.byId(HV.LEVELS, G.level).name : 'Bạn'); body.classList.add('cine'); $('b-skip').hidden = false;
      [0, 1].forEach((s) => { const el = v.children[s]; el.children[0].src = St.portrait(style(), s ? 'd' : 'l', 'king', 'angry', 640); el.children[1].textContent = nm(s); }); v.className = foe ? '' : 'flip'; v.hidden = false; sfx('whoosh'); setTimeout(() => { if (!v.hidden && !St.skip) { sfx('boom'); sfx('slash'); } }, 430);
    },
    open: () => { const v = $('vs'); v.classList.add('out'); sfx('whoosh'); setTimeout(() => { v.hidden = true; }, 420); },
    end: () => { body.classList.remove('cine'); $('b-skip').hidden = true; U.banner('VÀO TRẬN!'); sfx('promote'); },
    stop: () => { $('vs').hidden = true; body.classList.remove('cine'); $('b-skip').hidden = true; },
  };

  // ---------- Chữ VICTORY / LOSE kèm giọng đọc ----------
  let endSkip = null; $('endw').onclick = () => { if (endSkip) endSkip(); };
  U.verdict = (win, sub) => new Promise((ok) => {
    const e = $('endw'), word = win ? 'VICTORY' : 'LOSE'; e.className = win ? 'win' : 'lose'; e.children[2].textContent = sub || ''; e.children[3].setAttribute('aria-label', word); e.children[3].innerHTML = [...word].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
    e.children[1].innerHTML = Array.from({ length: win ? 34 : 26 }, (_, i) => `<i style="left:${(Math.random() * 100).toFixed(1)}%;--d:${Math.random().toFixed(2)};--c:${['#ffc21f', '#e0244a', '#2f8fe8', '#fff'][i % 4]};--r:${(Math.random() * 360) | 0}deg"></i>`).join('');
    body.classList.add('endv'); e.hidden = false; const say = setTimeout(() => { MU.duck(win ? 1.3 : 1.9); HV.sfx.voice(win ? 'victory' : 'lose'); if (win) { sfx('boom'); St.rig.shake = 0.1; } }, win ? 230 : 750);
    const end = later(win ? 2900 : 3500, () => { clearTimeout(say); endSkip = null; e.hidden = true; body.classList.remove('endv'); ok(); }); endSkip = end;
  });

  U.result = async (G, again) => {
    const R = G.res, win = G.mode === 'duo' ? R.win >= 0 : R.win === G.me, lose = G.mode === 'ai' && R.win === (G.me ^ 1), T = G.mode === 'duo' ? (R.win < 0 ? 'Hòa cờ' : R.win ? 'Phe tối thắng' : 'Phe sáng thắng') : win ? 'Chiến thắng' : lose ? 'Vua đã ngã' : 'Hòa cờ';
    const why = { mate: 'Chiếu hết.', stalemate: 'Hết nước đi nhưng Vua không bị chiếu.', material: 'Hai bên không đủ quân để chiếu hết.', fifty: '50 nước không ăn quân, không đi Tốt.', repeat: 'Thế cờ lặp lại 3 lần.', resign: 'Đầu hàng.' }[R.st]; clearTimeout(calmT); MU.go(win ? 'win' : lose ? 'lose' : 'home', win || lose ? 0.5 : 1.2); if (!again && (!MU.on || !(win || lose))) sfx(win ? 'win' : lose ? 'lose' : 'step');
    if (!again && (win || lose)) { const id = G.log; body.classList.remove('cine'); await U.verdict(win, G.mode === 'duo' ? T : ''); if (where !== 'game' || !G.over || G.log !== id) return; }
    open(T, `<p>${why} ${Math.ceil(G.log.length / 2)} nước đi.</p>${G.mode === 'ai' && R.total ? `<div class="tot">${R.rows.map(([a, b]) => `<div><span>${a}</span><b>+${b}</b></div>`).join('')}<div class="sum"><span>Nhận được</span><span class="pay">${coin}${R.total}</span></div></div>` : lose ? '<p>Lần này chưa có xu. Thử cấp dễ hơn hoặc dùng Gợi ý khi Vua gặp nguy nhé.</p>' : ''}<button class="hot go" id="r-new">Ván mới</button><div class="two">${G.fin ? '<button id="r-re">Xem lại chiêu cuối</button>' : ''}<button id="r-board">Xem bàn cờ</button><button id="r-shop">Cửa hàng</button><button id="r-home">Trang chủ</button></div>`, { clear: St.W >= 820 && St.W > St.H, lock: true });
    body.classList.remove('cine'); coins(!!R.total && !again); if (R.total && !again) setTimeout(() => sfx('coin'), 700);
    const calm = () => { A.afterFinale(); A.sync(G.C); St.shotEnd(); G.refresh(); }; on('#r-new', () => G.start({ mode: G.mode, level: G.level, me: G.me })); on('#r-re', () => { shut(true); G.replay(); }); on('#r-board', () => { shut(true); calm(); }); on('#r-shop', () => { calm(); shop(() => { back(); U.result(G, true); }); }); on('#r-home', home);
  };

  // ---------- Khởi động ----------
  S.onChange = (remote) => { coins(); if (remote && where === 'home') home(); };
  St.onSlow = () => { S.set.lite = true; S.saveSet(); apply(); U.toast('Đã bật đồ họa nhẹ cho mượt. Đổi lại trong menu.'); };
  const prog = (k, t) => new Promise((r) => { $('load-b').style.width = k + '%'; if (t) $('load-t').textContent = t; setTimeout(r, 16); });
  async function boot() {
    try { St.init($('stage')); } catch (e) { $('load-t').textContent = 'Máy này chưa bật được đồ họa 3D (WebGL). Bạn thử trình duyệt khác nhé.'; return; }
    G.input(St.R.domElement); try { await Promise.race([Promise.all([document.fonts.load('700 40px "Be Vietnam Pro"', 'abc'), document.fonts.load('40px Dela', 'Hộ')]), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* dùng phông dự phòng */ }
    const st = style(); let n = 0; for (const t of ['l', 'd']) for (const k of HV.KINDS.slice(1)) { await prog(8 + n * 6, 'Đang triệu tập ' + HV.ROLE[k].vn + '…'); new HV.Hero(st, t, k); n++; } await prog(84, 'Đang dựng bàn cờ…'); St.setBoard(board()); await prog(100); $('home').hidden = false; home(); apply(); MU.preload(); HV.sfx.voiceReady(); body.classList.remove('loading'); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 420); S.cloud();
  }
  boot();
})();
