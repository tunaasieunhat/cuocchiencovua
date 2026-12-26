/* Nhạc nền. File trong music/ đã được cắt gọn, cân âm lượng và nối vòng sẵn.
   loop: [đầu, cuối] của vòng lặp, tính bằng giây trong file. vol: độ to so với tiếng hiệu ứng.
   Bài finale có 2 cú nổ cách nhau 4 giây: cú đầu vào lúc "CHIẾU HẾT!", cú sau (hit) vào lúc Vua trúng đòn.
   Bàn có nhạc riêng thì đặt M.theme, bài tên <bài>-<theme> sẽ thay cho bài gốc. Bài santa đi kèm màn ông già Noel. */
(function () {
  const M = (HV.music = { on: true, now: null, theme: '' });
  const TRACKS = {
    home: { vol: 0.42, loop: [6.672, 111.354] },
    battle: { vol: 0.3, loop: [26.089, 126.089] },
    danger: { vol: 0.42, loop: [2.186, 28.4862] },
    'battle-xmas': { vol: 0.3, loop: [8.772, 96.0447] },
    'danger-xmas': { vol: 0.4, loop: [17.138, 44.5666] },
    santa: { vol: 0.46 },
    finale: { vol: 0.62, hit: 4.0 },
    win: { vol: 0.5 },
    lose: { vol: 0.46 },
  };
  // Bài đã giải nén rất tốn bộ nhớ nên mỗi lúc chỉ giữ những bài sắp cần
  const real = (n) => (M.theme && TRACKS[n + '-' + M.theme] ? n + '-' + M.theme : n), base = (n) => n.split('-')[0], GAME = () => [real('battle'), real('danger'), 'finale'];
  const KEEP = { home: () => ['home'], santa: () => ['santa', real('battle')], battle: GAME, danger: GAME, finale: () => ['finale', 'win', 'lose'], win: () => ['win'], lose: () => ['lose'] };
  const files = {}, bufs = {}, at = {}; let ac, bus, deck = null, want = null, unlocked = false, viaTag = false;

  const file = (n) => files[n] || (files[n] = fetch('music/' + n + '.mp3').then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch((e) => { delete files[n]; throw e; }));
  const decode = (n) => bufs[n] || (bufs[n] = file(n).then((b) => new Promise((ok, no) => { const p = ac.decodeAudioData(b.slice(0), ok, no); if (p && p.catch) p.catch(no); })).catch((e) => { delete bufs[n]; throw e; }));

  // Mở khóa âm thanh ở lần chạm đầu tiên, vì trình duyệt không cho tự phát nhạc
  function unlock() {
    if (!M.on) return;
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ac = new C(); } catch (e) { return; } bus = ac.createGain(); bus.connect(ac.destination); }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    if (!unlocked) { unlocked = true; if (want) start(want, 0.25); }
  }
  ['pointerdown', 'pointerup', 'keydown'].forEach((e) => addEventListener(e, unlock, { capture: true }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ac) ac.suspend().catch(() => {}); if (deck && deck.tag) deck.tag.pause(); } else if (M.on) { if (ac) ac.resume().catch(() => {}); if (deck && deck.tag) deck.tag.play().catch(() => {}); } });

  const pos = (d) => { const l = TRACKS[d.n].loop, p = d.from + ac.currentTime - d.t0; return l && p > l[1] ? l[0] + ((p - l[0]) % (l[1] - l[0])) : p; };
  function stop(fade) {
    const d = deck; deck = null; if (!d) return;
    if (d.tag) { const v = d.tag.volume, t = performance.now(), id = setInterval(() => { const k = 1 - (performance.now() - t) / (fade * 1000 + 1); d.tag.volume = Math.max(0, v * k); if (k <= 0) { clearInterval(id); d.tag.pause(); } }, 40); return; }
    at[d.n] = pos(d); const T = ac.currentTime, g = d.g.gain, v = g.value; g.cancelScheduledValues(T); g.setValueAtTime(v, T);
    g.linearRampToValueAtTime(0, T + fade); d.s.stop(T + fade + 0.05);
  }
  function play(n, buf, from, rise) {
    const t = TRACKS[n], s = ac.createBufferSource(), g = ac.createGain(), T = ac.currentTime; s.buffer = buf; if (t.loop) { s.loop = true; s.loopStart = t.loop[0]; s.loopEnd = t.loop[1]; }
    g.gain.setValueAtTime(rise ? 0 : t.vol, T); if (rise) g.gain.linearRampToValueAtTime(t.vol, T + rise); s.connect(g); g.connect(bus); s.start(T, from);
    const d = (deck = { n, s, g, t0: T, from }); s.onended = () => { if (deck === d) deck = null; s.disconnect(); g.disconnect(); };
  }
  // Mở bằng file:// thì trình duyệt chặn fetch, nên phát bằng thẻ audio thay thế
  function tag(n) { const a = new Audio('music/' + n + '.mp3'), t = TRACKS[n]; a.loop = !!t.loop; a.volume = t.vol; a.play().catch(() => {}); deck = { n, tag: a }; }

  async function start(n, fade) {
    if (viaTag) { stop(fade); return tag(n); }
    const t = TRACKS[n], b = base(n), game = b === 'battle' || b === 'danger'; let buf; if (t.hit || !t.loop) stop(fade);
    try { buf = await decode(n); } catch (e) { if (want === n && M.on && location.protocol === 'file:') { viaTag = true; stop(fade); tag(n); } return; }
    if (want !== n || !M.on || (deck && deck.n === n)) return;
    stop(fade); const back = b === 'battle' && at[n]; play(n, buf, back || 0, back ? fade : b === 'home' || b === 'battle' ? 0.05 : 0); if (!game) for (const k in at) at[k] = 0;
    const keep = KEEP[b](); for (const k in bufs) if (!keep.includes(k)) delete bufs[k]; (game || b === 'santa' ? keep : []).forEach((k) => decode(k).catch(() => {})); (game ? ['win', 'lose'] : b === 'santa' ? [real('danger'), 'finale'] : M.theme ? ['santa', real('battle')] : ['battle']).forEach((k) => file(k).catch(() => {}));
  }
  /* Chuyển sang bài n, bài cũ nhỏ dần trong fade giây. Gọi lại với bài đang phát thì không làm gì. */
  M.go = (n, fade, again) => { const r = real(n); if (M.now === n && want === r && !again) return; M.now = n; want = r; if (again) { at[r] = 0; if (deck && deck.n === r) stop(0.1); } if (M.on && unlocked && ac) start(r, fade === undefined ? 0.8 : fade); };
  /* Đúng lúc Vua trúng đòn: nhảy thẳng tới cú nổ, dù hoạt cảnh nhanh hay chậm hơn bản nhạc một chút */
  M.hit = async () => { if (want !== 'finale' || !M.on || !unlocked) return; if (viaTag) { if (deck) deck.tag.currentTime = TRACKS.finale.hit; return; } if (!ac || !bufs.finale) return; let b; try { b = await bufs.finale; } catch (e) { return; } if (want !== 'finale') return; stop(0.02); play('finale', b, TRACKS.finale.hit, 0); };
  /* Cú nhấn trong bài n nằm ở giây t: nếu nhạc đang lệch với hình thì nhảy cho khớp */
  M.cue = (n, t) => { if (want === n && deck && deck.n === n && deck.s && Math.abs(pos(deck) - t) > 0.07) { const b = deck.s.buffer; stop(0.03); play(n, b, t, 0.01); } };
  /* Nhạc nhường chỗ cho giọng nói trong sec giây */
  M.duck = (sec) => { if (!ac) return; const g = bus.gain, T = ac.currentTime; g.cancelScheduledValues(T); g.setValueAtTime(g.value, T); g.linearRampToValueAtTime(0.4, T + 0.08); g.setValueAtTime(0.4, T + sec); g.linearRampToValueAtTime(1, T + sec + 0.7); };
  M.enable = (v) => { if (M.on === v) return; M.on = v; if (!v) stop(0.25); else { unlock(); if (unlocked && want) start(want, 0.3); } };
  M.ready = (n) => { if (M.on && ac && !viaTag) decode(n).catch(() => {}); };   // giải nén sẵn bài sắp phát
  M.preload = () => { if (M.on && location.protocol !== 'file:') file('home').catch(() => {}); };
  M.state = () => ({ now: M.now, on: M.on, playing: deck && deck.n, pos: deck && deck.s ? +pos(deck).toFixed(2) : null, bufs: Object.keys(bufs), ctx: ac && ac.state, tag: viaTag });
})();
