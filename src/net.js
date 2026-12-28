/* Đấu online: hai trình duyệt nối thẳng với nhau bằng WebRTC (thư viện PeerJS). Máy chủ PeerJS miễn phí chỉ
   giúp hai bên tìm thấy nhau, nước đi không lưu ở đâu cả. Mỗi bên tự kiểm tra luật cho mọi nước nhận được.
   Chủ phòng giữ địa chỉ PRE + mã phòng. Tìm ngẫu nhiên: ai tới trước giữ một "ghế chờ", người sau gọi vào ghế đó. */
(function () {
  const G = HV.game, S = HV.store, PRE = 'cuocchiencovua1-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', SEATS = 3;
  const N = (HV.net = { LIMIT: 90, GRACE: 15, WAIT: 60, DEAD: 13, link: false, foe: null }); let s = null, loading = null, timer = 0;
  const rnd = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ABC[b % ABC.length]).join(''), now = () => Date.now(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const name = (x) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim() : '') || 'Ẩn danh';
  const styleId = (x) => HV.byId(HV.STYLES, typeof x === 'string' ? x : '').id, isMoves = (l) => Array.isArray(l) && l.length < 2000 && l.every(Number.isInteger);
  N.name = () => { if (!S.set.name) { S.set.name = 'Kỳ thủ ' + (100 + ((Math.random() * 900) | 0)); S.saveSet(); } return name(S.set.name); }; N.rename = (x) => { if (!String(x).trim()) return; S.set.name = name(x); S.saveSet(); };       // để trống thì giữ tên cũ
  N.clean = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  N.link4 = (room) => (/^https?:$/.test(location.protocol) ? location.origin + location.pathname + '#phong=' + room : '');
  const lib = () => (window.Peer ? Promise.resolve() : loading || (loading = new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'lib/peerjs.min.js'; e.onload = ok; e.onerror = () => { loading = null; e.remove(); no(new Error('lib')); }; document.head.append(e); })));

  // ---------- Đường dây ----------
  function peer(x, id, h) {                               // tạo một đầu dây; tự nối lại máy chủ giới thiệu khi rớt mạng
    let p, dead = false; const o = { get p() { return p; }, up: () => !!p && p.open && !p.disconnected, wake: () => { if (!dead && p && p.disconnected && !p.destroyed) try { p.reconnect(); } catch (e) { /* thử lại ở lượt sau */ } }, kill: () => { dead = true; if (p) p.destroy(); } };
    const make = () => {
      if (dead) return; p = new window.Peer(id, Object.assign({ debug: 0, token: x.key }, window.HV_PEER)); const me = p;
      p.on('open', () => { if (!dead) h.open && h.open(); }); p.on('connection', (c) => { if (!dead && h.conn) h.conn(c); else c.close(); });
      p.on('disconnected', () => setTimeout(o.wake, 1500));
      p.on('error', (e) => { if (dead || me !== p) return; if (e.type === 'peer-unavailable') return h.miss && h.miss(e); if (e.type === 'unavailable-id') { if (h.taken) return h.taken(); } else if (e.type === 'browser-incompatible') return h.bad && h.bad(); if (h.trouble) h.trouble(e.type); if (p.destroyed || e.type === 'unavailable-id') { p.destroy(); setTimeout(() => { if (me === p) make(); }, 2500); } });
    }; make(); return o;
  }
  function dial(line, id, ms) {                           // gọi tới một địa chỉ: trả về đường dây, 'miss' nếu không có ai, 'fail' nếu không thông
    return new Promise((ok) => { let done = false, c = null; const end = (v) => { if (done) return; done = true; clearTimeout(t); line.off(miss); if (v !== c && c) try { c.close(); } catch (e) { /* đã đóng */ } ok(v); }, miss = () => end('miss'), t = setTimeout(() => end('fail'), ms); line.on(miss);
      try { c = line.o.p.connect(id, { reliable: true, serialization: 'json' }); } catch (e) { return end('fail'); } if (!c) return end('fail'); c.on('open', () => end(c)); c.on('error', () => end('fail')); c.on('close', () => end('fail')); });
  }
  function outgoing(x, h) { const ls = new Set(), line = { on: (f) => ls.add(f), off: (f) => ls.delete(f), o: null }; line.ready = new Promise((r) => { line.o = peer(x, PRE + 'k-' + rnd(12), Object.assign({ open: r, miss: () => [...ls].forEach((f) => f()) }, h)); }); return line; }
  const say = (c, d) => { try { if (c && c.open) { c.send(d); return true; } } catch (e) { /* dây vừa đứt */ } return false; }, send = (d) => s && say(s.conn, d);

  // ---------- Vào trận ----------
  function fresh(role) { N.stop(); s = { role, key: rnd(16), room: '', lines: [], conn: null, tok: '', playing: false, heard: 0, down: 0, q: [], me: 0, again: 0, drawAt: -99 }; clearInterval(timer); timer = setInterval(tick, 500); return s; }
  const ui = (x, st, a) => { if (s === x) HV.ui.net(x.auto && !['trouble', 'bad'].includes(st) ? 'found' : st, a); };
  const trouble = (x) => (t) => { if (!x.playing) ui(x, 'trouble', t); }, bad = (x) => () => ui(x, 'bad');
  N.stop = () => { if (!s) return; const x = s; s = null; N.link = false; clearInterval(timer); try { sessionStorage.removeItem('hv_net'); } catch (e) { /* bỏ qua */ } if (say(x.conn, { t: 'bye' })) setTimeout(() => x.lines.forEach((l) => l.kill()), 400); else x.lines.forEach((l) => l.kill()); if (x.lock) x.lock.release().catch(() => {}); };
  N.leave = () => N.stop();
  const hello = () => ({ v: 1, name: N.name(), style: S.w.style });

  function openRoom(x) {                                  // chủ phòng: giữ địa chỉ phòng và chờ khách
    x.lines.push(peer(x, PRE + x.room, { open: () => { if (!x.playing) ui(x, 'room', x.room); }, trouble: trouble(x), bad: bad(x), conn: (c) => {
      c.on('data', (d) => { if (s !== x || !d || typeof d !== 'object') return; if (c === x.conn) return hear(x, d); if (d.t !== 'hi') return;
        if (d.v !== 1) { say(c, { t: 'old' }); return void setTimeout(() => c.close(), 600); }
        if (x.playing && d.tok !== x.tok) { say(c, { t: 'full' }); return void setTimeout(() => c.close(), 600); }
        const old = x.conn; x.conn = c; if (old && old !== c) try { old.close(); } catch (e) { /* đã đóng */ }
        if (!x.playing) { x.tok = rnd(16); x.foe = { name: name(d.name), style: styleId(d.style) }; x.me = Math.random() < 0.5 ? 0 : 1; say(c, Object.assign(hello(), { t: 'start', tok: x.tok, you: x.me ^ 1, moves: [] })); begin(x, []); } else { say(c, Object.assign(hello(), { t: 'start', re: 1, tok: x.tok, you: x.me ^ 1, moves: list(x), over: result() })); relink(x); settle(x, d); }
      });
      c.on('close', () => { if (x.conn === c) unlink(x); }); c.on('error', () => { if (x.conn === c) unlink(x); });
    } }));
  }
  const auto = (x) => { x.auto = true; setTimeout(() => { if (s === x && !x.playing) N.find(); }, 20000); };       // ghép hụt thì quay lại tìm tiếp
  N.host = async (room, au) => { const x = fresh('host'); if (au) auto(x); x.room = room || rnd(5); ui(x, 'opening'); try { await lib(); } catch (e) { return ui(x, 'trouble', 'lib'); } if (s === x) openRoom(x); };

  N.join = async (room, au) => { const x = fresh('guest'); if (au) auto(x); x.room = N.clean(room); ui(x, 'joining', x.room); try { await lib(); } catch (e) { return ui(x, 'trouble', 'lib'); } if (s === x) call(x); };
  async function call(x) {                                // khách: gọi phòng, gọi lại tới khi được (chủ phòng có thể đang mở Zalo để gửi link)
    if (x.calling) return; x.calling = true; if (!x.line) { x.line = outgoing(x, { trouble: trouble(x), bad: bad(x) }); x.lines.push(x.line.o); } let fails = 0;
    while (s === x && !(x.conn && x.conn.open)) {
      await Promise.race([x.line.ready, sleep(6000)]); if (s !== x) return; if (!x.line.o.up()) { x.line.o.wake(); await sleep(1500); continue; }
      const c = await dial(x.line, PRE + x.room, 12000); if (s !== x) { if (c && c.close) c.close(); return; }
      if (typeof c === 'string') { if (!x.playing) ui(x, c === 'miss' ? 'nohost' : ++fails > 1 ? 'blocked' : 'joining', x.room); await sleep(c === 'miss' ? 2500 : 1200); continue; }
      x.conn = c; c.on('data', (d) => { if (s === x && c === x.conn && d && typeof d === 'object') hear(x, d); }); const off = () => { if (s === x && x.conn === c) { unlink(x); x.conn = null; if (x.playing) call(x); } }; c.on('close', off); c.on('error', off);
      say(c, Object.assign(hello(), { t: 'hi', tok: x.tok, moves: x.playing ? list(x) : [], over: x.playing ? result() : 0 }));
    }
    x.calling = false;
  }

  // Tìm ngẫu nhiên. Luôn thử giữ ghế trước, vì gọi vào ghế trống phải chờ 5 giây máy chủ mới báo. Người giữ ghế số lớn thỉnh thoảng gọi thử ghế số nhỏ hơn, nên hai người chờ ở hai ghế vẫn gặp nhau
  N.find = async () => {
    const x = fresh('find'); x.at = now(); ui(x, 'finding'); try { await lib(); } catch (e) { return ui(x, 'trouble', 'lib'); } if (s !== x) return; const line = outgoing(x, { trouble: trouble(x), bad: bad(x) }); x.lines.push(line.o); await line.ready; if (s !== x) return; let seat = SEATS, hold = null, off = false;
    const go = (room, host) => { if (off || s !== x) return; off = true; setTimeout(() => { if (s === x) (host ? N.host : N.join)(room, true); }, host ? 500 : 0); };
    const take = (i) => new Promise((r) => { let me = null, set = false; const fin = (v) => { if (set) return; set = true; if (!v && me) me.kill(); r(v ? me : null); }; me = peer({ key: rnd(16) }, PRE + 'q' + i, { open: () => fin(true), taken: () => fin(false), trouble: () => {}, conn: (c) => { const k = setTimeout(() => { x.wall = true; }, 8000); c.on('data', (d) => { if (!d || d.t !== 'find') return; clearTimeout(k); if (off || s !== x || d.v !== 1) return void say(c, { t: 'busy' }); const room = rnd(5); say(c, { t: 'go', room }); go(room, true); }); } }); x.lines.push(me); setTimeout(() => fin(false), 9000); });
    // wall: có người chờ ở ghế nhưng hai mạng không nối thẳng được
    const ask = async (i) => { const c = await dial(line, PRE + 'q' + i, 7000); if (c === 'fail') x.wall = true; if (typeof c === 'string') return c; const a = await new Promise((r) => { c.on('data', r); setTimeout(() => r(null), 4000); say(c, { t: 'find', v: 1 }); }); if (a && a.t === 'go' && N.clean(a.room).length === 5) { go(N.clean(a.room), false); return 'go'; } c.close(); return 'busy'; };
    while (s === x && !off) {
      for (let i = 0; i < seat && !off && s === x; i++) { if (!hold) { const h = await take(i); if (h) { if (off || s !== x) return h.kill(); hold = h; seat = i; break; } } const r = await ask(i); if (r === 'go' || off || s !== x) return; }
      await sleep(hold ? 4000 + Math.random() * 3000 : 1000 + Math.random() * 1000);
    }
  };

  // ---------- Trong trận ----------
  const list = (x) => G.C.moves().concat(x.q);
  function begin(x, moves) {
    x.playing = true; x.again = 0; x.q = []; x.drawAt = -99; x.asked = false; x.heard = now(); x.down = 0; N.link = true; N.foe = x.foe; x.turnAt = now(); if (navigator.wakeLock && !x.lock) navigator.wakeLock.request('screen').then((l) => { if (s === x) { x.lock = l; l.addEventListener('release', () => { x.lock = null; }); } else l.release(); }).catch(() => {});
    G.start({ mode: 'net', level: 'easy', me: x.me, foe: x.foe, saved: moves.length ? { moves } : null }); keep(x); HV.ui.netBar('');
  }
  const keep = (x, m) => { try { if (x.playing && !G.over) sessionStorage.setItem('hv_net', JSON.stringify({ role: x.role, room: x.room, key: x.key, tok: x.tok, me: x.me, foe: x.foe, moves: m === undefined ? list(x) : list(x).concat(m), at: now() })); else sessionStorage.removeItem('hv_net'); } catch (e) { /* bỏ qua */ } };
  N.saved = () => { try { const d = JSON.parse(sessionStorage.getItem('hv_net') || 'null'); return d && now() - d.at < N.WAIT * 1000 && isMoves(d.moves) ? d : null; } catch (e) { return null; } };
  N.resume = async () => { const d = N.saved(); if (!d) return false; const x = fresh(d.role); Object.assign(x, { room: d.room, key: d.key, tok: d.tok, me: d.me, foe: d.foe }); begin(x, d.moves); unlink(x); try { await lib(); } catch (e) { return false; } if (s !== x) return false; if (x.role === 'host') openRoom(x); else call(x); return true; };
  function unlink(x) { if (s !== x || !x.playing || x.down) return; x.down = now(); N.link = false; HV.ui.hud(G); bar(x); }
  function relink(x) { x.heard = now(); if (x.down) { x.turnAt += now() - x.down; x.down = 0; } N.link = true; HV.ui.netBar(''); HV.ui.hud(G); }
  function merge(x, l) {                                  // sau khi nối lại: bên nào thiếu nước thì được gửi bù
    if (!isMoves(l) || G.over) return; const mine = list(x), n = Math.min(mine.length, l.length); for (let i = 0; i < n; i++) if (mine[i] !== l[i]) return void broken(x); if (l.length > mine.length) { if (l.length > n + 1 || n % 2 === x.me) return void broken(x); x.q.push(...l.slice(n)); N.pump(); } else for (let i = n; i < mine.length; i++) send({ t: 'mv', n: i, m: mine[i] });
  }
  const result = () => (G.over && G.res ? { st: G.res.st, win: G.res.win } : 0);
  function settle(x, d) {                                 // nối lại sau khi bên kia đã kết thúc ván (hết giờ, bỏ trận…)
    if (!G.over && d.over && isMoves(d.moves) && d.moves.length <= list(x).length && ['left', 'resign', 'timeout', 'agree', 'lost', 'broken'].includes(d.over.st)) { const w = d.over.win; return void G.end(d.over.st === 'left' && w !== x.me ? 'gone' : d.over.st, w === 0 || w === 1 ? w ^ 1 : undefined); }
    merge(x, d.moves);
  }
  const broken = () => { send({ t: 'broken' }); G.end('broken'); };

  function hear(x, d) {
    x.heard = now(); if (x.down && x.playing && d.t !== 'start') relink(x);
    if (d.t === 'start') {
      if (d.v !== 1 || !isMoves(d.moves) || typeof d.tok !== 'string') return; x.foe = { name: name(d.name), style: styleId(d.style) }; x.tok = d.tok.slice(0, 40);
      if (d.re && x.playing) { relink(x); return settle(x, d); } if (x.playing && !(G.over && x.again === 1)) return; x.me = d.you === 1 ? 1 : 0; return begin(x, d.moves);
    }
    if (d.t === 'full') { N.stop(); return HV.ui.net('full'); } if (d.t === 'old') { N.stop(); return HV.ui.net('old'); }
    if (!x.playing) return;
    if (d.t === 'mv') { if (G.over || !Number.isInteger(d.n) || !Number.isInteger(d.m) || d.n < 0 || d.n % 2 === x.me) return; const have = list(x).length; if (d.n > have) return void send({ t: 'sync', moves: list(x) }); if (d.n === have && x.q.length < 4) { x.q.push(d.m); N.pump(); } }
    else if (d.t === 'sync') merge(x, d.moves);
    else if (d.t === 'emo') { if (Number.isInteger(d.i) && d.i >= 0 && d.i < HV.EMOTES.length && now() - (x.emoAt || 0) > 900) { x.emoAt = now(); HV.ui.emote(d.i, false); } }
    else if (d.t === 'bye') { x.gone = true; x.lines.forEach((l) => l.kill()); x.conn = null; if (!G.over) { HV.ui.netBar(''); G.end('left', x.me ^ 1); } else HV.ui.netAgain('gone'); }
    else if (d.t === 'again') { if (!G.over) return; x.again |= 2; if (x.again === 3) rematch(x); else HV.ui.netAgain('asked'); }
    else if (G.over) return;
    else if (d.t === 'resign') G.end('resign', x.me ^ 1);
    else if (d.t === 'flag') G.end('timeout', x.me ^ 1);
    else if (d.t === 'claim') { if (G.C.side === x.me && left(x) <= 0) G.end('timeout', x.me); }
    else if (d.t === 'broken') G.end('broken');
    else if (d.t === 'draw') { x.asked = true; HV.ui.netDraw(true); }
    else if (d.t === 'drawno') HV.ui.toast('Đối thủ chưa muốn hòa');
    else if (d.t === 'drawok' && G.C.plies - x.drawAt < 3) G.end('agree');
  }
  N.pump = () => { const x = s; if (!x || !x.playing || !G.on || G.over || G.busy || G.C.side === x.me || !x.q.length) return; const m = x.q.shift(); if (!G.C.legal().includes(m)) return void broken(x); G.play(m); };
  N.turn = () => { if (!s) return; s.turnAt = now(); if (s.down) s.down = now(); s.warned = false; clock(); N.pump(); };          // tới lượt mới: đồng hồ chạy lại từ đầu
  N.sent = (m) => { if (!s) return; send({ t: 'mv', n: G.C.plies, m }); s.asked = false; HV.ui.netDraw(false); keep(s, m); };
  N.over = () => { if (s) keep(s); HV.ui.netBar(''); HV.ui.netDraw(false); };
  N.resign = () => { send({ t: 'resign' }); };
  N.emote = (i) => { if (!s || now() - (s.myEmo || 0) < 1200) return; s.myEmo = now(); send({ t: 'emo', i }); HV.ui.emote(i, true); };
  N.draw = () => { if (!s || !N.link || G.over) return; if (s.asked) return N.answer(true); if (G.C.plies - s.drawAt < 10) return HV.ui.toast('Bạn vừa xin hòa rồi, chờ thêm vài nước nhé'); s.drawAt = G.C.plies; send({ t: 'draw' }); HV.ui.toast('Đã gửi lời xin hòa'); };
  N.answer = (ok) => { if (!s || !s.asked) return; s.asked = false; HV.ui.netDraw(false); if (G.over) return; send({ t: ok ? 'drawok' : 'drawno' }); if (ok) G.end('agree'); };
  N.again = () => { if (!s || s.gone || !N.link) return HV.ui.netAgain('gone'); s.again |= 1; send({ t: 'again' }); if (s.again === 3) rematch(s); else HV.ui.netAgain('sent'); };
  N.canAgain = () => !!s && !s.gone && N.link; N.asked = () => !!s && !!(s.again & 2);
  function rematch(x) { if (x.role !== 'host') { x.again = 1; return; } x.me ^= 1; say(x.conn, Object.assign(hello(), { t: 'start', tok: x.tok, you: x.me ^ 1, moves: [] })); begin(x, []); }

  // ---------- Đồng hồ và nhịp tim ----------
  const left = (x) => N.LIMIT - ((x.down || now()) - x.turnAt) / 1000;
  N.left = () => (s && s.playing ? Math.max(0, Math.ceil(left(s))) : 0); const clock = () => HV.ui.netClock(N.left());
  function bar(x) { if (!x.down || G.over) return; const w = Math.max(0, Math.ceil(N.WAIT - (now() - x.down) / 1000)), l = x.lines[x.lines.length - 1]; HV.ui.netBar(navigator.onLine === false || !l || !l.up() ? `Mạng của bạn bị rớt. Đang nối lại… ${w}s` : `Đối thủ mất kết nối. Chờ thêm ${w}s…`); }
  function tick() {
    const x = s; if (!x) return; if (!x.playing) return void (x.role === 'find' && HV.ui.netWait(Math.floor((now() - x.at) / 1000), x.wall)); const t = now();
    if (N.link && t - (x.ping || 0) > 4000) { x.ping = t; send({ t: 'ping' }); keep(x); } if (N.link && t - x.heard > N.DEAD * 1000) { const c = x.conn; unlink(x); if (x.role === 'guest') { x.conn = null; if (c) try { c.close(); } catch (e) { /* đã đứt */ } call(x); } }
    if (G.over) return; if (x.down) { bar(x); if (t - x.down > N.WAIT * 1000) { const l = x.lines[x.lines.length - 1], mine = navigator.onLine === false || !l || !l.up(); G.end(mine ? 'lost' : 'left', mine ? undefined : x.me ^ 1); } return; }
    if (G.busy) return; clock(); const r = left(x), my = G.C.side === x.me; if (my && r <= 15 && !x.warned) { x.warned = true; HV.ui.toast('Còn 15 giây để đi!'); HV.sfx.play('check'); }
    if (my && r <= 0) { send({ t: 'flag' }); G.end('timeout', x.me); } else if (!my && r <= -N.GRACE) { send({ t: 'claim' }); G.end('timeout', x.me ^ 1); }
  }
  const awake = () => { if (document.hidden || !s) return; s.lines.forEach((l) => l.wake()); if (s.playing) send({ t: 'ping' }); }; document.addEventListener('visibilitychange', awake); addEventListener('online', awake);
})();
