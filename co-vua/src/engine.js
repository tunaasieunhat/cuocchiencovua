/* Luật cờ vua đầy đủ + máy đánh cờ.
   Toàn bộ nằm trong một hàm để có thể chạy cả ở luồng chính lẫn trong Web Worker (xem ai.js).
   Bàn cờ kiểu 0x88: ô = hàng * 16 + cột, hàng 0 là hàng 1 của Trắng. */
function createChess() {
  'use strict';
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  const CAP = 1, EP = 2, CASTLE = 4, DOUBLE = 8;
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const LET = ' PNBRQK';
  const KN = [31, 33, 14, 18, -31, -33, -14, -18];
  const DIAG = [15, 17, -15, -17], ORTH = [1, -1, 16, -16], ALL = DIAG.concat(ORTH);

  const bd = new Int8Array(128);          // 0 trống, 1..6 Trắng, 9..14 Đen
  let side = 0, castle = 0, ep = -1, half = 0, full = 1;
  const king = [4, 116];
  let hlo = 0, hhi = 0;
  let hist = [];

  // ---- Zobrist ----
  let seed = 0x2545f491;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
  const zp = new Int32Array(16 * 128 * 2);
  for (let i = 0; i < zp.length; i++) zp[i] = rnd();
  const zc = new Int32Array(32), ze = new Int32Array(32);
  for (let i = 0; i < 32; i++) { zc[i] = rnd(); ze[i] = rnd(); }
  const zsLo = rnd(), zsHi = rnd();
  const zx = (p, s) => { const i = (p * 128 + s) * 2; hlo ^= zp[i]; hhi ^= zp[i + 1]; };

  const rightsMask = new Uint8Array(128).fill(15);
  rightsMask[0] = 13; rightsMask[7] = 14; rightsMask[4] = 12;
  rightsMask[112] = 7; rightsMask[119] = 11; rightsMask[116] = 3;   // 1=K 2=Q 4=k 8=q

  function load(fen) {
    bd.fill(0); hist = [];
    const f = (fen || START).split(' ');
    let r = 7, c = 0;
    for (const ch of f[0]) {
      if (ch === '/') { r--; c = 0; } else if (ch >= '1' && ch <= '8') c += +ch;
      else {
        const t = LET.indexOf(ch.toUpperCase()), col = ch === ch.toUpperCase() ? 0 : 8, s = r * 16 + c;
        bd[s] = t | col; if (t === K) king[col >> 3] = s; c++;
      }
    }
    side = f[1] === 'b' ? 1 : 0;
    castle = 0;
    for (const ch of f[2] || '-') castle |= { K: 1, Q: 2, k: 4, q: 8 }[ch] || 0;
    ep = f[3] && f[3] !== '-' ? (f[3].charCodeAt(1) - 49) * 16 + f[3].charCodeAt(0) - 97 : -1;
    half = +(f[4] || 0); full = +(f[5] || 1);
    hlo = hhi = 0;
    for (let s = 0; s < 128; s++) if (!(s & 0x88) && bd[s]) zx(bd[s], s);
    if (side) { hlo ^= zsLo; hhi ^= zsHi; }
    hlo ^= zc[castle]; hhi ^= zc[castle + 16];
    if (ep >= 0) { hlo ^= ze[ep & 7]; hhi ^= ze[(ep & 7) + 8]; }
  }

  function fen() {
    let o = '';
    for (let r = 7; r >= 0; r--) {
      let e = 0;
      for (let c = 0; c < 8; c++) {
        const p = bd[r * 16 + c];
        if (!p) e++; else { if (e) { o += e; e = 0; } const l = LET[p & 7]; o += p & 8 ? l.toLowerCase() : l; }
      }
      if (e) o += e; if (r) o += '/';
    }
    const cs = (castle & 1 ? 'K' : '') + (castle & 2 ? 'Q' : '') + (castle & 4 ? 'k' : '') + (castle & 8 ? 'q' : '');
    return `${o} ${side ? 'b' : 'w'} ${cs || '-'} ${ep >= 0 ? name(ep) : '-'} ${half} ${full}`;
  }
  const name = (s) => 'abcdefgh'[s & 7] + ((s >> 4) + 1);

  // ---- Tấn công ----
  function attacked(s, by) {               // ô s có bị phe `by` nhắm tới không
    const c = by << 3, d = by ? 16 : -16;
    let t = s + d - 1; if (!(t & 0x88) && bd[t] === (P | c)) return true;
    t = s + d + 1; if (!(t & 0x88) && bd[t] === (P | c)) return true;
    for (let i = 0; i < 8; i++) { t = s + KN[i]; if (!(t & 0x88) && bd[t] === (N | c)) return true; }
    for (let i = 0; i < 8; i++) {
      const dd = ALL[i], sl = i < 4 ? B : R;
      t = s + dd;
      if (!(t & 0x88) && bd[t] === (K | c)) return true;
      while (!(t & 0x88)) {
        const p = bd[t];
        if (p) { if (p === (sl | c) || p === (Q | c)) return true; break; }
        t += dd;
      }
    }
    return false;
  }
  function attackers(s, by) {              // danh sách ô của phe `by` đang nhắm vào s
    const out = [], c = by << 3, d = by ? 16 : -16;
    for (const x of [-1, 1]) { const t = s + d + x; if (!(t & 0x88) && bd[t] === (P | c)) out.push(t); }
    for (const x of KN) { const t = s + x; if (!(t & 0x88) && bd[t] === (N | c)) out.push(t); }
    ALL.forEach((dd, i) => {
      const sl = i < 4 ? B : R; let t = s + dd;
      if (!(t & 0x88) && bd[t] === (K | c)) out.push(t);
      while (!(t & 0x88)) { const p = bd[t]; if (p) { if (p === (sl | c) || p === (Q | c)) out.push(t); break; } t += dd; }
    });
    return out;
  }
  const inCheck = (sd = side) => attacked(king[sd], sd ^ 1);

  // ---- Sinh nước đi: from | to<<7 | phong<<14 | cờ<<17 ----
  const mk = (f, t, pr, fl) => f | (t << 7) | (pr << 14) | (fl << 17);
  function gen(capsOnly) {
    const out = [], c = side << 3, fw = side ? -16 : 16;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = bd[s];
      if (!p || (p & 8) !== c) continue;
      const t = p & 7;
      if (t === P) {
        const last = side ? 0 : 7, one = s + fw;
        if (!bd[one]) {
          if (one >> 4 === last) { out.push(mk(s, one, Q, 0)); if (!capsOnly) for (const x of [R, B, N]) out.push(mk(s, one, x, 0)); }
          else if (!capsOnly) {
            out.push(mk(s, one, 0, 0));
            if (s >> 4 === (side ? 6 : 1) && !bd[one + fw]) out.push(mk(s, one + fw, 0, DOUBLE));
          }
        }
        for (let i = -1; i < 2; i += 2) {
          const to = one + i;
          if (to & 0x88) continue;
          const v = bd[to];
          if (v && (v & 8) !== c) {
            if (to >> 4 === last) { out.push(mk(s, to, Q, CAP)); if (!capsOnly) for (const x of [R, B, N]) out.push(mk(s, to, x, CAP)); }
            else out.push(mk(s, to, 0, CAP));
          } else if (to === ep && !v) out.push(mk(s, to, 0, CAP | EP));
        }
      } else if (t === N || t === K) {
        const D = t === N ? KN : ALL;
        for (let i = 0; i < 8; i++) {
          const to = s + D[i];
          if (to & 0x88) continue;
          const v = bd[to];
          if (!v) { if (!capsOnly) out.push(mk(s, to, 0, 0)); } else if ((v & 8) !== c) out.push(mk(s, to, 0, CAP));
        }
        if (t === K && !capsOnly) {
          const ks = side ? castle & 4 : castle & 1, qs = side ? castle & 8 : castle & 2;
          if ((ks || qs) && !attacked(s, side ^ 1)) {
            if (ks && !bd[s + 1] && !bd[s + 2] && !attacked(s + 1, side ^ 1)) out.push(mk(s, s + 2, 0, CASTLE));
            if (qs && !bd[s - 1] && !bd[s - 2] && !bd[s - 3] && !attacked(s - 1, side ^ 1)) out.push(mk(s, s - 2, 0, CASTLE));
          }
        }
      } else {
        const D = t === B ? DIAG : t === R ? ORTH : ALL;
        for (let i = 0; i < D.length; i++) {
          let to = s + D[i];
          while (!(to & 0x88)) {
            const v = bd[to];
            if (!v) { if (!capsOnly) out.push(mk(s, to, 0, 0)); }
            else { if ((v & 8) !== c) out.push(mk(s, to, 0, CAP)); break; }
            to += D[i];
          }
        }
      }
    }
    return out;
  }

  function push(m) {                       // trả về false (và tự hoàn tác) nếu để Vua bị chiếu
    const f = m & 127, t = (m >> 7) & 127, pr = (m >> 14) & 7, fl = m >> 17;
    const p = bd[f], c = side << 3;
    const cs = fl & EP ? t + (side ? 16 : -16) : t, cap = bd[cs];
    hist.push({ m, cap, castle, ep, half, hlo, hhi });
    if (ep >= 0) { hlo ^= ze[ep & 7]; hhi ^= ze[(ep & 7) + 8]; }
    if (cap) { zx(cap, cs); bd[cs] = 0; }
    zx(p, f); bd[f] = 0;
    const np = pr ? pr | c : p; zx(np, t); bd[t] = np;
    if ((p & 7) === K) {
      king[side] = t;
      if (fl & CASTLE) { const rf = t > f ? t + 1 : t - 2, rt = t > f ? t - 1 : t + 1; zx(R | c, rf); bd[rf] = 0; zx(R | c, rt); bd[rt] = R | c; }
    }
    hlo ^= zc[castle]; hhi ^= zc[castle + 16];
    castle &= rightsMask[f] & rightsMask[t];
    hlo ^= zc[castle]; hhi ^= zc[castle + 16];
    ep = -1;
    if (fl & DOUBLE) {                     // chỉ ghi ô bắt qua đường khi đối thủ có Tốt đứng cạnh
      const o = P | (c ^ 8);
      if ((!((t + 1) & 0x88) && bd[t + 1] === o) || (!((t - 1) & 0x88) && bd[t - 1] === o)) {
        ep = (f + t) >> 1; hlo ^= ze[ep & 7]; hhi ^= ze[(ep & 7) + 8];
      }
    }
    half = (p & 7) === P || cap ? 0 : half + 1;
    if (side) full++;
    side ^= 1; hlo ^= zsLo; hhi ^= zsHi;
    if (attacked(king[side ^ 1], side)) { pop(); return false; }
    return true;
  }
  function pop() {
    const h = hist.pop(), m = h.m;
    const f = m & 127, t = (m >> 7) & 127, pr = (m >> 14) & 7, fl = m >> 17;
    side ^= 1; if (side) full--;
    const c = side << 3;
    const p = pr ? P | c : bd[t];
    bd[t] = 0; bd[f] = p;
    if (h.cap) bd[fl & EP ? t + (side ? 16 : -16) : t] = h.cap;
    if ((p & 7) === K) {
      king[side] = f;
      if (fl & CASTLE) { const rf = t > f ? t + 1 : t - 2, rt = t > f ? t - 1 : t + 1; bd[rt] = 0; bd[rf] = R | c; }
    }
    castle = h.castle; ep = h.ep; half = h.half; hlo = h.hlo; hhi = h.hhi;
    return h;
  }

  function legal() { const o = []; for (const m of gen(false)) if (push(m)) { pop(); o.push(m); } return o; }
  function perft(d) { if (!d) return 1; let n = 0; for (const m of gen(false)) if (push(m)) { n += perft(d - 1); pop(); } return n; }

  function repeats() {
    let n = 1;
    for (let i = hist.length - 2, k = 1; i >= 0 && k <= half; i--, k++) if (hist[i + 1 - 1].hlo === hlo && hist[i].hhi === hhi && k % 2 === 1) n++;
    return n;
  }
  function thin() {                        // không đủ quân để chiếu hết
    let minor = 0; const bc = [];
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const t = bd[s] & 7;
      if (!t || t === K) continue;
      if (t === P || t === R || t === Q) return false;
      minor++; bc.push(t === B ? ((s >> 4) + (s & 7)) & 1 : 2);
    }
    return minor <= 1 || bc.every((x) => x !== 2 && x === bc[0]);
  }
  function status() {
    const any = legal().length > 0, chk = inCheck();
    if (!any) return chk ? 'mate' : 'stalemate';
    if (thin()) return 'material';
    if (half >= 100) return 'fifty';
    if (repeats() >= 3) return 'repeat';
    return chk ? 'check' : 'play';
  }
  function info(m) {
    const f = m & 127, t = (m >> 7) & 127, fl = m >> 17;
    const cs = fl & EP ? t + (side ? 16 : -16) : t;
    return { m, from: f, to: t, promo: (m >> 14) & 7, cap: bd[cs], capSq: bd[cs] ? cs : -1, castle: !!(fl & CASTLE), ep: !!(fl & EP), piece: bd[f] };
  }
  const VN = ['', '', 'M', 'T', 'X', 'H', 'V'];   // ký hiệu tiếng Việt: Mã, Tượng, Xe, Hậu, Vua
  function san(m) {
    const i = info(m), t = i.piece & 7;
    let s;
    if (i.castle) s = i.to > i.from ? 'O-O' : 'O-O-O';
    else {
      let d = '';
      if (t !== P) {
        const o = legal().filter((x) => x !== m && ((x >> 7) & 127) === i.to && bd[x & 127] === i.piece).map((x) => x & 127);
        if (o.length) d = !o.some((x) => (x & 7) === (i.from & 7)) ? name(i.from)[0] : !o.some((x) => x >> 4 === i.from >> 4) ? name(i.from)[1] : name(i.from);
      } else if (i.cap) d = name(i.from)[0];
      s = VN[t] + d + (i.cap ? 'x' : '') + name(i.to) + (i.promo ? '=' + VN[i.promo] : '');
    }
    push(m); const st = status(); pop();
    return s + (st === 'mate' ? '#' : inCheckAfter(m) ? '+' : '');
  }
  function inCheckAfter(m) { push(m); const c = inCheck(); pop(); return c; }

  // ---- Đánh giá thế cờ ----
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const T = {
    1: '0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 22 22 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -20 -20 10 10 5 0 0 0 0 0 0 0 0',
    2: '-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50',
    3: '-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20',
    4: '0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0',
    5: '-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20',
    6: '-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20',
    7: '-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50',
  };
  const pst = {};
  for (const k in T) {                     // [phe][ô 0x88]
    const v = T[k].split(' ').map(Number); pst[k] = [new Int16Array(128), new Int16Array(128)];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { pst[k][0][r * 16 + c] = v[(7 - r) * 8 + c]; pst[k][1][r * 16 + c] = v[r * 8 + c]; }
  }
  const PH = [0, 0, 1, 1, 2, 4, 0], PASS = [0, 5, 10, 20, 38, 65, 110, 0];
  const pf = [new Int8Array(10), new Int8Array(10)], pMin = [new Int8Array(10), new Int8Array(10)];
  const pawns = new Int16Array(16), rooks = new Int16Array(24);
  function evaluate() {
    let sc = 0, ph = 0, np = 0, nr = 0, wb = 0, bb = 0;
    pf[0].fill(0); pf[1].fill(0); pMin[0].fill(9); pMin[1].fill(9);
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = bd[s]; if (!p) continue;
      const t = p & 7, c = p >> 3;
      if (t === K) continue;
      ph += PH[t];
      const v = VAL[t] + pst[t][c][s]; sc += c ? -v : v;
      if (t === P) { const f = (s & 7) + 1, r = c ? 7 - (s >> 4) : s >> 4; pf[c][f]++; if (r < pMin[c][f]) pMin[c][f] = r; pawns[np++] = s | (c << 8); }
      else if (t === R) rooks[nr++] = s | (c << 8);
      else if (t === B) { if (c) bb++; else wb++; }
    }
    if (wb > 1) sc += 30; if (bb > 1) sc -= 30;
    for (let i = 0; i < np; i++) {
      const c = pawns[i] >> 8, s = pawns[i] & 127, f = (s & 7) + 1, r = c ? 7 - (s >> 4) : s >> 4, o = pf[c ^ 1], om = pMin[c ^ 1];
      let v = 0;
      if (pf[c][f] > 1) v -= 9;
      if (!pf[c][f - 1] && !pf[c][f + 1]) v -= 12;
      if ((!o[f] || 7 - om[f] <= r) && (!o[f - 1] || 7 - om[f - 1] <= r) && (!o[f + 1] || 7 - om[f + 1] <= r)) v += PASS[r];
      sc += c ? -v : v;
    }
    for (let i = 0; i < nr; i++) {
      const c = rooks[i] >> 8, f = (rooks[i] & 7) + 1, v = pf[c][f] ? 0 : pf[c ^ 1][f] ? 10 : 20;
      sc += c ? -v : v;
    }
    const mg = Math.min(24, ph);
    for (let c = 0; c < 2; c++) {
      const s = king[c], f = (s & 7) + 1; let v = (pst[6][c][s] * mg + pst[7][c][s] * (24 - mg)) / 24;
      if (mg > 10) for (let x = f - 1; x <= f + 1; x++) if (x > 0 && x < 9 && (!pf[c][x] || pMin[c][x] > 3)) v -= 11;
      sc += c ? -v : v;
    }
    sc |= 0;
    return (side ? -sc : sc) + 8;
  }

  // ---- Tìm nước: alpha-beta, đào sâu dần, bảng nhớ ----
  const TS = 1 << 18, tLo = new Int32Array(TS), tHi = new Int32Array(TS), tM = new Int32Array(TS), tS = new Int16Array(TS), tD = new Int8Array(TS), tF = new Uint8Array(TS);
  const MATE = 30000;
  let nodes = 0, stopAt = 0, stopped = false, killers = [], hh = new Int32Array(16 * 128);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  function order(ms, tt, ply) {
    const k = killers[ply] || [0, 0], sc = new Array(ms.length);
    for (let i = 0; i < ms.length; i++) {
      const m = ms[i], t = (m >> 7) & 127;
      sc[i] = m === tt ? 1e9 : (m >> 17) & CAP ? 1e6 + VAL[bd[t] & 7] * 10 - VAL[bd[m & 127] & 7] : (m >> 14) & 7 ? 9e5 : m === k[0] ? 8e5 : m === k[1] ? 7e5 : hh[bd[m & 127] * 128 + t];
    }
    return sc;
  }
  function pick(ms, sc, i) {
    let b = i; for (let j = i + 1; j < ms.length; j++) if (sc[j] > sc[b]) b = j;
    if (b !== i) { let x = ms[i]; ms[i] = ms[b]; ms[b] = x; x = sc[i]; sc[i] = sc[b]; sc[b] = x; }
    return ms[i];
  }
  function quiet(a, b, ply) {
    if ((++nodes & 2047) === 0 && now() > stopAt) stopped = true;
    if (stopped) return 0;
    const chk = ply < 40 && inCheck();
    let best = -MATE + ply;
    if (!chk) { best = evaluate(); if (best >= b) return best; if (best > a) a = best; }
    const ms = gen(!chk), sc = order(ms, 0, 63);
    let n = 0;
    for (let i = 0; i < ms.length; i++) {
      const m = pick(ms, sc, i);
      if (!chk && best + 200 + VAL[bd[(m >> 7) & 127] & 7] + ((m >> 14) & 7 ? 800 : 0) < a) continue;
      if (!push(m)) continue;
      n++; const v = -quiet(-b, -a, ply + 1); pop();
      if (stopped) return 0;
      if (v > best) { best = v; if (v > a) { a = v; if (a >= b) break; } }
    }
    return best;
  }
  function search(d, a, b, ply, nul) {
    if ((++nodes & 2047) === 0 && now() > stopAt) stopped = true;
    if (stopped) return 0;
    if (ply && (half >= 100 || repeats() >= 2)) return 0;
    const chk = inCheck(); if (chk) d++;
    if (d <= 0) return quiet(a, b, ply);
    const ix = hlo & (TS - 1); let tt = 0;
    if (tLo[ix] === hlo && tHi[ix] === hhi) {
      tt = tM[ix];
      if (ply && tD[ix] >= d) {
        let v = tS[ix]; if (v > MATE - 200) v -= ply; else if (v < -MATE + 200) v += ply;
        if (tF[ix] === 0 || (tF[ix] === 1 && v >= b) || (tF[ix] === 2 && v <= a)) return v;
      }
    }
    if (nul && !chk && d >= 3 && ply) {    // bỏ lượt thử, chỉ khi còn quân lớn
      let big = false; const c = side << 3;
      for (let s = 0; s < 120 && !big; s++) { if (s & 0x88) { s += 7; continue; } const p = bd[s]; if (p && (p & 8) === c && (p & 7) > 1 && (p & 7) < 6) big = true; }
      if (big && evaluate() >= b) {
        const se = ep, l = hlo, h = hhi, hf = half;
        if (ep >= 0) { hlo ^= ze[ep & 7]; hhi ^= ze[(ep & 7) + 8]; }
        ep = -1; side ^= 1; hlo ^= zsLo; hhi ^= zsHi; half = 0;
        const v = -search(d - 3, -b, -b + 1, ply + 1, false);
        side ^= 1; ep = se; hlo = l; hhi = h; half = hf;
        if (stopped) return 0;
        if (v >= b) return v > MATE - 200 ? b : v;
      }
    }
    const ms = gen(false), sc = order(ms, tt, ply), a0 = a;
    let best = -MATE * 2, bm = 0, n = 0;
    for (let i = 0; i < ms.length; i++) {
      const m = pick(ms, sc, i), cap = (m >> 17) & CAP, pc = bd[m & 127];
      if (!push(m)) continue;
      n++;
      let v;
      if (n === 1) v = -search(d - 1, -b, -a, ply + 1, true);
      else {
        const red = d >= 3 && n > 4 && !cap && !chk && !((m >> 14) & 7) ? (n > 12 ? 2 : 1) : 0;
        v = -search(d - 1 - red, -a - 1, -a, ply + 1, true);
        if (v > a && red) v = -search(d - 1, -a - 1, -a, ply + 1, true);
        if (v > a && v < b) v = -search(d - 1, -b, -a, ply + 1, true);
      }
      pop();
      if (stopped) return 0;
      if (v > best) {
        best = v; bm = m;
        if (v > a) {
          a = v;
          if (a >= b) {
            if (!cap) { const k = killers[ply] || (killers[ply] = [0, 0]); if (k[0] !== m) { k[1] = k[0]; k[0] = m; } hh[pc * 128 + ((m >> 7) & 127)] += d * d; }
            break;
          }
        }
      }
    }
    if (!n) return chk ? -MATE + ply : 0;
    let sv = best; if (sv > MATE - 200) sv += ply; else if (sv < -MATE + 200) sv -= ply;
    tLo[ix] = hlo; tHi[ix] = hhi; tM[ix] = bm; tS[ix] = sv; tD[ix] = d; tF[ix] = best >= b ? 1 : best <= a0 ? 2 : 0;
    return best;
  }

  /* lv: {depth, time, noise, blunder, naive} — noise làm máy yếu chọn nước chưa tối ưu */
  function think(lv) {
    const root = legal();
    if (!root.length) return { m: 0 };
    const t0 = now(); stopAt = t0 + (lv.time || 1000); stopped = false; nodes = 0; killers = []; hh.fill(0);
    if (lv.blunder && Math.random() < lv.blunder) return { m: root[(Math.random() * root.length) | 0], score: 0, depth: 0 };
    if (lv.noise) {
      let best = -1e9, bm = root[0], raw = 0;
      for (const m of root) {
        push(m);
        const st = legal().length === 0 ? (inCheck() ? MATE : 0) : null;
        let v = st !== null ? st : repeats() >= 3 ? 0 : lv.naive ? -evaluate() : -search(lv.depth - 1, -MATE, MATE, 1, true);
        pop();
        if (stopped) break;
        const w = v > MATE - 200 ? v : v + (Math.random() * 2 - 1) * lv.noise;
        if (w > best) { best = w; bm = m; raw = v; }
      }
      return { m: bm, score: raw, depth: lv.depth, nodes };
    }
    let bm = root[0], score = 0, dep = 0;
    for (let d = 1; d <= (lv.depth || 20); d++) {
      const v = search(d, -MATE, MATE, 0, false);
      if (stopped) break;
      const ix = hlo & (TS - 1);
      if (tLo[ix] === hlo && tHi[ix] === hhi && root.includes(tM[ix])) bm = tM[ix];
      score = v; dep = d;
      if (Math.abs(v) > MATE - 200 || now() - t0 > (lv.time || 1000) * 0.55) break;
    }
    return { m: bm, score, depth: dep, nodes };
  }

  load(START);
  return {
    START, load, fen, legal, push, pop, perft, status, inCheck, attackers, attacked, info, san, name, think, evaluate, repeats,
    at: (s) => bd[s], kingAt: (sd) => king[sd], get side() { return side; }, get plies() { return hist.length; }, get full() { return full; },
    moves: () => hist.map((h) => h.m),
  };
}
if (typeof module !== 'undefined') module.exports = createChess;
