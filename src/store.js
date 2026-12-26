/* Lưu trữ: ví xu, đồ đã mở, cài đặt, ván đang chơi.
   Luôn lưu trong trình duyệt; khi chạy dưới dạng artifact thì đồng bộ thêm vào kho riêng của người chơi.
   Số xu = tổng đã kiếm - tổng tiền đã trả cho đồ đã mua, nên gộp hai máy chỉ cần lấy max và hợp.
   paid nhớ giá lúc mua, để sau này đổi giá thì người đã mua không bị trừ thêm. */
(function () {
  const mem = {}, S = (HV.store = {});
  const rd = (k) => { try { const v = localStorage.getItem(k); return JSON.parse(v === null ? mem[k] || 'null' : v); } catch (e) { return mem[k] ? JSON.parse(mem[k]) : null; } };
  const wr = (k, v) => { mem[k] = JSON.stringify(v); try { localStorage.setItem(k, mem[k]); } catch (e) { /* bị chặn thì giữ trong bộ nhớ */ } };
  const clean = (d) => { d = d && typeof d === 'object' ? d : {}; const paid = {}; if (d.paid && typeof d.paid === 'object') for (const k of Object.keys(d.paid).slice(0, 60)) if (d.paid[k] >= 0) paid[k] = Math.floor(+d.paid[k]); return { paid, earned: Math.max(0, Math.floor(+d.earned || 0)), owned: Array.isArray(d.owned) ? d.owned.filter((x) => typeof x === 'string').slice(0, 60) : [], board: String(d.board || 'palace'), style: String(d.style || 'royal'), wins: Math.max(0, +d.wins || 0), games: Math.max(0, +d.games || 0), at: +d.at || 0 }; };
  S.w = clean(rd('hv_wallet')); S.set = Object.assign({ sound: true, music: true, anim: true, badges: true, lite: false, spin: true }, rd('hv_set') || {});
  const price = (id) => { const [k, i] = id.split(':'), l = k === 'b' ? HV.BOARDS : HV.STYLES, it = l.find((x) => x.id === i); return it ? it.price : 0; };
  const OLD = { 's:xmas': 20, 'b:xmas': 20 }, cost = (i) => S.w.paid[i] ?? OLD[i] ?? price(i);      // OLD: hai món từng bán giá này khi game chưa nhớ giá mua
  S.coins = () => Math.max(0, S.w.earned - [...new Set(S.w.owned)].reduce((a, i) => a + cost(i), 0));
  S.has = (k, id) => price(k + ':' + id) === 0 || S.w.owned.includes(k + ':' + id);
  S.buy = (k, id) => { const p = price(k + ':' + id); if (S.has(k, id) || S.coins() < p) return false; S.w.paid[k + ':' + id] = p; S.w.owned.push(k + ':' + id); save(); return true; };
  S.equip = (k, id) => { S.w[k === 'b' ? 'board' : 'style'] = id; save(); };
  S.earn = (n) => { S.w.earned += n; save(); };
  S.count = (won) => { S.w.games++; if (won) S.w.wins++; save(); };
  S.saveSet = () => wr('hv_set', S.set);
  S.game = (g) => { if (g === undefined) return rd('hv_game'); wr('hv_game', g); };
  if (!S.has('b', S.w.board)) S.w.board = 'palace'; if (!S.has('s', S.w.style)) S.w.style = 'royal';
  function save() { S.w.at = Date.now(); wr('hv_wallet', S.w); push(); if (S.onChange) S.onChange(); }

  let doc = null, known = false, busy = false, again = false;
  async function push() { if (!doc || !known) return; if (busy) { again = true; return; } busy = true; try { await doc.set(JSON.parse(JSON.stringify(S.w))); } catch (e) { /* mất mạng: bản trong trình duyệt vẫn còn */ } busy = false; if (again) { again = false; push(); } }
  S.cloud = async () => {
    try {
      if (!window.claude || !window.claude.use) return; const [u, db] = await Promise.all([window.claude.use('user'), window.claude.use('db')]); if (!u || !db) return; const id = await u.id(); if (!id) return; doc = db.doc('data/users/' + id + '/hovuong');
      doc.onSnapshot((sn) => {
        if (sn.metadata && sn.metadata.fromCache) return; known = true; const r = clean(sn.exists ? sn.data() : null), a = JSON.stringify([S.w.earned, S.w.wins, S.w.games, [...S.w.owned].sort(), Object.entries(S.w.paid).sort()]);
        const newer = r.at > S.w.at; S.w.earned = Math.max(S.w.earned, r.earned); S.w.wins = Math.max(S.w.wins, r.wins); S.w.games = Math.max(S.w.games, r.games); S.w.owned = [...new Set(S.w.owned.concat(r.owned))]; for (const k in r.paid) S.w.paid[k] = Math.min(S.w.paid[k] ?? Infinity, r.paid[k]); if (newer) { if (S.has('b', r.board)) S.w.board = r.board; if (S.has('s', r.style)) S.w.style = r.style; S.w.at = r.at; }
        wr('hv_wallet', S.w); const b = JSON.stringify([S.w.earned, S.w.wins, S.w.games, [...S.w.owned].sort(), Object.entries(S.w.paid).sort()]), rr = JSON.stringify([r.earned, r.wins, r.games, [...r.owned].sort(), Object.entries(r.paid).sort()]); if (b !== rr) push(); if ((a !== b || newer) && S.onChange) S.onChange(true);
      }, () => {});
    } catch (e) { /* không có kho riêng: dùng bản trong trình duyệt */ }
  };
})();
