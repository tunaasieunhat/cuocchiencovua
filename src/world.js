/* Bàn cờ và cảnh nền cho từng chủ đề. Mặt bàn vẽ bằng canvas, đạo cụ nặn bằng Sculpt. */
(function () {
  const T = THREE, { Sculpt, G, ramp, cane } = HV.sculpt;
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const rng = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const shade = (hex, k) => { const c = new T.Color(hex); c.lerp(new T.Color(k > 0 ? '#ffffff' : '#000000'), Math.abs(k)); return c.getStyle(); };
  const SIZE = 9.2;

  // ---------- Mặt bàn ----------
  function boardTex(b, emi) {
    const N = 1536, c = cvs(N, N), x = c.getContext('2d'), u = N / SIZE, m = (SIZE - 8) / 2 * u, R = rng(77);
    const night = b.id === 'neon' || b.id === 'volcano' || b.id === 'cosmos';
    if (emi) { x.fillStyle = '#000'; x.fillRect(0, 0, N, N); } else { x.fillStyle = b.frame; x.fillRect(0, 0, N, N); }
    const line = (f) => { x.beginPath(); f(); x.stroke(); };
    for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) {
      const dark = (r + k) % 2 === 1, X = m + k * u, Y = m + r * u, base = dark ? b.b : b.a;
      x.save(); x.beginPath(); x.rect(X, Y, u, u); x.clip();
      if (!emi) {
        const g = x.createLinearGradient(X, Y, X + u, Y + u); g.addColorStop(0, shade(base, 0.07)); g.addColorStop(1, shade(base, -0.05)); x.fillStyle = g; x.fillRect(X, Y, u, u);
        if (b.id === 'palace') { x.strokeStyle = dark ? 'rgba(255,255,255,.28)' : 'rgba(170,150,110,.22)'; for (let i = 0; i < 3; i++) { x.lineWidth = 1 + R() * 3; line(() => { x.moveTo(X + R() * u, Y); x.bezierCurveTo(X + R() * u, Y + u * 0.3, X + R() * u, Y + u * 0.6, X + R() * u, Y + u); }); } }
        if (b.id === 'sakura') { x.strokeStyle = dark ? 'rgba(80,25,20,.22)' : 'rgba(170,110,70,.22)'; x.lineWidth = 2.5; for (let i = 0; i < 7; i++) { const yy = Y + (i + R() * 0.6) * u / 7; line(() => { x.moveTo(X, yy); x.bezierCurveTo(X + u * 0.3, yy + R() * 12 - 6, X + u * 0.7, yy + R() * 12 - 6, X + u, yy + R() * 6 - 3); }); } }
        if (b.id === 'snow') { x.strokeStyle = dark ? 'rgba(255,255,255,.45)' : 'rgba(120,175,205,.3)'; x.lineWidth = 2; for (let i = 0; i < 3; i++) line(() => { let px = X + R() * u, py = Y + R() * u; x.moveTo(px, py); for (let j = 0; j < 3; j++) x.lineTo((px += (R() - 0.5) * u * 0.6), (py += (R() - 0.5) * u * 0.6)); }); }
        if (b.id === 'xmas') { x.strokeStyle = dark ? 'rgba(255,255,255,.26)' : 'rgba(201,65,76,.13)'; x.lineCap = 'round'; x.lineWidth = 5; const cx = X + u / 2, cy = Y + u / 2, q = u * (dark ? 0.34 : 0.3); for (let i = 0; i < 6; i++) { x.save(); x.translate(cx, cy); x.rotate((i * Math.PI) / 3); line(() => { x.moveTo(0, 0); x.lineTo(0, -q); x.moveTo(-q * 0.24, -q * 0.86); x.lineTo(0, -q * 0.62); x.lineTo(q * 0.24, -q * 0.86); x.moveTo(-q * 0.16, -q * 0.5); x.lineTo(0, -q * 0.34); x.lineTo(q * 0.16, -q * 0.5); }); x.restore(); } }
        if (b.id === 'volcano') { x.fillStyle = 'rgba(0,0,0,.13)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(X + R() * u, Y + R() * u, 3 + R() * 9, 0, 7); x.fill(); } }
        x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 4; line(() => { x.moveTo(X + 3, Y + u - 3); x.lineTo(X + 3, Y + 3); x.lineTo(X + u - 3, Y + 3); });
      }
      if (b.id === 'cosmos') { for (let i = 0; i < 7; i++) { x.fillStyle = `rgba(255,255,255,${dark ? 0.25 + R() * 0.6 : 0.5})`; x.beginPath(); x.arc(X + R() * u, Y + R() * u, 1 + R() * 2.6, 0, 7); x.fill(); } }
      if (b.id === 'volcano' && dark) { x.strokeStyle = emi ? '#e04a10' : '#ff7a2e'; x.lineWidth = 3; if (R() < 0.55) line(() => { let px = X + R() * u, py = Y; x.moveTo(px, py); for (let j = 1; j < 5; j++) x.lineTo((px += (R() - 0.5) * u * 0.35), Y + j * u / 4); }); }
      x.restore();
      if (b.id === 'neon') { x.strokeStyle = emi ? (dark ? '#0a5d78' : '#0d86a6') : '#1fc4ea'; x.lineWidth = 4; x.strokeRect(X + 5, Y + 5, u - 10, u - 10); }
    }
    x.strokeStyle = emi ? (b.id === 'neon' ? '#19d3ff' : b.id === 'volcano' ? '#ff6a1e' : '#000') : b.edge; x.lineWidth = 12; x.strokeRect(m - 7, m - 7, N - 2 * m + 14, N - 2 * m + 14);
    x.lineWidth = 5; x.strokeRect(16, 16, N - 32, N - 32);
    x.fillStyle = emi ? (night && b.id !== 'cosmos' ? shade(b.ink, -0.45) : '#000') : b.ink; x.font = `700 ${u * 0.27}px "Be Vietnam Pro", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < 8; i++) {
      const p = m + (i + 0.5) * u, f = 'abcdefgh'[i], n = String(8 - i);
      x.fillText(f, p, N - m / 2 + 1); x.fillText(n, m / 2, p);
      x.save(); x.translate(p, m / 2); x.rotate(Math.PI); x.fillText(f, 0, 0); x.restore(); x.save(); x.translate(N - m / 2, p); x.rotate(Math.PI); x.fillText(n, 0, 0); x.restore();
    }
    return tex(c);
  }

  function skyTex(b) {
    const W = 1024, H = 1024, c = cvs(W, H), x = c.getContext('2d'), R = rng(b.id.length * 991 + 5), hz = H * 0.52;
    let g = x.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, b.sky[0]); g.addColorStop(0.62, b.sky[1]); g.addColorStop(1, b.sky[2]); x.fillStyle = g; x.fillRect(0, 0, W, hz + 1);
    g = x.createLinearGradient(0, hz, 0, H); g.addColorStop(0, b.sky[2]); g.addColorStop(0.35, b.under); g.addColorStop(1, shade(b.under, b.night ? -0.35 : -0.08)); x.fillStyle = g; x.fillRect(0, hz, W, H - hz);
    const wrap = (X, r, f) => { f(X); if (X + r > W) f(X - W); if (X - r < 0) f(X + W); };
    const cloud = (X, Y, s, top, low) => wrap(X, s * 3, (cx) => { const bl = []; for (let i = 0; i < 9; i++) bl.push([cx + (i - 4) * s * 0.55, Y - Math.sin((i / 8) * Math.PI) * s * (0.7 + R() * 0.7), s * (0.45 + Math.sin((i / 8) * Math.PI) * 0.5)]); x.fillStyle = low; bl.forEach(([a, d, r]) => { x.beginPath(); x.arc(a, d + r * 0.24, r, 0, 7); x.fill(); }); x.fillStyle = top; bl.forEach(([a, d, r]) => { x.beginPath(); x.arc(a - r * 0.08, d, r * 0.93, 0, 7); x.fill(); }); });
    if (b.id === 'neon' || b.id === 'cosmos') { for (let i = 0; i < (b.id === 'cosmos' ? 900 : 200); i++) { x.fillStyle = `rgba(255,255,255,${0.25 + R() * 0.75})`; x.beginPath(); x.arc(R() * W, R() * (b.id === 'cosmos' ? H : hz * 0.7), 0.5 + R() * R() * 1.9, 0, 7); x.fill(); } }
    if (b.id === 'cosmos') { for (let i = 0; i < 70; i++) { const t = i / 70, X = t * W, Y = H * 0.4 + Math.sin(t * 6.28) * 110 + (R() - 0.5) * 70, r = 40 + R() * 70, gg = x.createRadialGradient(X, Y, 0, X, Y, r), col = ['120,150,255', '255,150,210', '130,220,255'][i % 3]; gg.addColorStop(0, `rgba(${col},.17)`); gg.addColorStop(1, `rgba(${col},0)`); x.fillStyle = gg; x.fillRect(X - r, Y - r, r * 2, r * 2); } }
    if (b.id === 'xmas') {                                // đêm sao, cực quang, trăng tròn, đồi tuyết và mái nhà sáng đèn
      for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(255,255,255,${0.25 + R() * 0.75})`; const q = 0.6 + R() * R() * 2.1; x.beginPath(); x.ellipse(R() * W, R() * hz * 0.92, q * 0.52, q, 0, 0, 7); x.fill(); }
      for (const [col, y0, am, h] of [['110,255,190', hz * 0.5, 34, 130], ['150,140,255', hz * 0.36, 26, 95]]) for (let X = 0; X < W; X += 3) { const Y = y0 + Math.sin((X / W) * 12.566 + am) * am + Math.sin((X / W) * 31.4) * 9, k = 0.55 + 0.45 * Math.sin((X / W) * 18.85 + am), gg = x.createLinearGradient(0, Y - h, 0, Y); gg.addColorStop(0, `rgba(${col},0)`); gg.addColorStop(0.85, `rgba(${col},${(0.26 * k).toFixed(3)})`); gg.addColorStop(1, `rgba(${col},0)`); x.fillStyle = gg; x.fillRect(X, Y - h, 3, h); }
      const mx = W * 0.715, my = hz * 0.71, gm = x.createRadialGradient(mx, my, 20, mx, my, 130); gm.addColorStop(0, 'rgba(255,244,205,.75)'); gm.addColorStop(1, 'rgba(255,244,205,0)'); x.fillStyle = gm; x.fillRect(mx - 130, my - 130, 260, 260); const disc = (X, Y, q) => { x.beginPath(); x.ellipse(X, Y, q * 0.52, q, 0, 0, 7); x.fill(); }; x.fillStyle = '#fff6d8'; disc(mx, my, 44); x.fillStyle = 'rgba(226,205,150,.55)'; for (const [a, d, q] of [[-7, -10, 10], [7, 6, 13], [-4, 19, 7], [8, -20, 6]]) disc(mx + a, my + d, q);      // ảnh trời bị kéo ngang gấp đôi nên vẽ bầu dục
      const hill = (y, h, col, f, s) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let X = 0; X <= W; X += 4) x.lineTo(X, y - (Math.sin((X / W) * 6.283 * f + s) * 0.5 + 0.5) * h); x.lineTo(W, H); x.fill(); }, at = (X, y, h, f, s) => y - (Math.sin((X / W) * 6.283 * f + s) * 0.5 + 0.5) * h;
      hill(hz + 8, 44, '#5f7fb8', 3, 1); for (let i = 0; i < 130; i++) { const X = R() * W, Y = at(X, hz + 12, 44, 3, 1) + 4, q = 10 + R() * 16; x.fillStyle = shade('#2c5570', -R() * 0.25); x.beginPath(); x.moveTo(X, Y - q); x.lineTo(X + q * 0.36, Y); x.lineTo(X - q * 0.36, Y); x.fill(); } hill(hz + 24, 26, '#a9c3e8', 5, 3);
      for (let i = 0; i < 34; i++) { const X = 12 + (i / 34) * (W - 24) + R() * 14, w = 15 + R() * 10, h = 11 + R() * 6, Y = at(X, hz + 28, 26, 5, 3) + 6; x.fillStyle = ['#8a4a3c', '#a35c42', '#6f3f48'][i % 3]; x.fillRect(X - w / 2, Y - h, w, h); x.fillStyle = '#f4f9ff'; x.beginPath(); x.moveTo(X - w * 0.68, Y - h + 1); x.lineTo(X, Y - h - w * 0.55); x.lineTo(X + w * 0.68, Y - h + 1); x.fill(); x.fillStyle = '#ffd76a'; x.fillRect(X - w * 0.28, Y - h * 0.7, 3.6, 4.2); x.fillRect(X + w * 0.1, Y - h * 0.7, 3.6, 4.2); }
      hill(hz + 48, 18, '#d3e2f6', 4, 0.6);
    }
    if (b.id === 'palace' || b.id === 'snow') { for (let i = 0; i < 9; i++) cloud(R() * W, hz - 12 - R() * 45, 22 + R() * 22, 'rgba(255,255,255,.95)', 'rgba(176,208,236,.9)'); for (let i = 0; i < 16; i++) cloud(R() * W, hz + 50 + R() * R() * 420, 34 + R() * 40, 'rgba(255,255,255,.92)', 'rgba(170,205,236,.8)'); }
    if (b.id === 'sakura') { for (let i = 0; i < 9; i++) cloud(R() * W, hz - 14 - R() * 60, 18 + R() * 22, 'rgba(255,246,240,.95)', 'rgba(250,178,196,.85)'); for (let i = 0; i < 14; i++) cloud(R() * W, hz + 60 + R() * 380, 34 + R() * 34, 'rgba(255,250,246,.9)', 'rgba(250,190,204,.75)'); }
    if (b.id === 'volcano') { for (let i = 0; i < 12; i++) cloud(R() * W, hz - 60 - R() * 170, 24 + R() * 30, 'rgba(90,34,34,.9)', 'rgba(210,84,40,.75)'); x.fillStyle = 'rgba(255,220,120,.5)'; for (let i = 0; i < 60; i++) { x.beginPath(); x.ellipse(R() * W, hz + 30 + R() * 420, 12 + R() * 40, 2 + R() * 5, 0, 0, 7); x.fill(); } }
    if (b.id === 'neon') for (let i = 0; i < 60; i++) { const w = 14 + R() * 34, h = 30 + R() * 120, X = R() * W; x.fillStyle = shade('#1a1e3c', -R() * 0.4); x.fillRect(X, hz - h, w, h + 60); for (let k = 0; k < 12; k++) { x.fillStyle = R() < 0.5 ? '#ffd98a' : R() < 0.5 ? '#6fe4ff' : '#ff8cc0'; x.fillRect(X + 3 + R() * (w - 7), hz - h + 5 + R() * (h - 8), 2.5, 3.5); } }
    const t = tex(c); t.wrapS = T.RepeatWrapping; return t;
  }

  function floorTex(b) {
    const N = 1024, c = cvs(N, N), x = c.getContext('2d'), R = rng(313), C = N / 2; x.fillStyle = b.floor; x.fillRect(0, 0, N, N);
    if (b.id === 'sakura' || b.id === 'snow' || b.id === 'xmas') { for (let i = 0; i < 260; i++) { x.fillStyle = b.floor2; x.globalAlpha = 0.5; x.beginPath(); x.ellipse(R() * N, R() * N, 6 + R() * 34, 4 + R() * 16, 0, 0, 7); x.fill(); } x.globalAlpha = 1; if (b.id === 'sakura') for (let i = 0; i < 420; i++) { x.fillStyle = R() < 0.5 ? '#ffc4d6' : '#ff9fc0'; x.beginPath(); x.ellipse(R() * N, R() * N, 4, 2.6, R() * 3, 0, 7); x.fill(); } }
    else {
      x.strokeStyle = b.floor2; x.lineWidth = 7;
      for (let r = 60; r < C; r += 62) { x.beginPath(); x.arc(C, C, r, 0, 7); x.stroke(); const n = Math.round(r / 14); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (r % 124 ? 0.12 : 0); x.beginPath(); x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); x.lineTo(C + Math.cos(a) * (r + 62), C + Math.sin(a) * (r + 62)); x.stroke(); } }
      if (b.id !== 'volcano') { x.strokeStyle = b.edge; x.lineWidth = 9; for (const r of [C * 0.93, C * 0.86]) { x.beginPath(); x.arc(C, C, r, 0, 7); x.stroke(); } }
      if (b.id === 'volcano') { x.strokeStyle = '#ff7a2e'; x.lineWidth = 4; for (let i = 0; i < 16; i++) { x.beginPath(); let a = R() * 6.28, r = C; x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); for (let j = 0; j < 5; j++) { r -= 24 + R() * 14; a += (R() - 0.5) * 0.16; x.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r); } x.stroke(); } }
    }
    return tex(c);
  }

  // ---------- Đạo cụ ----------
  const PROPS = {
    palace(S, R) {
      const col = '#f6f8ff', gold = '#ffc93c';
      for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; S.add('p', G.lathe([[0.05, 0], [0.09, 0.06], [0.05, 0.16], [0.085, 0.3], [0.05, 0.42]], 8), col, { p: [Math.sin(a) * 8.1, -0.62, Math.cos(a) * 8.1] }); }
      S.add('p', new T.TorusGeometry(8.1, 0.085, 6, 60), col, { p: [0, -0.17, 0], r: [Math.PI / 2, 0, 0] });
      for (const a of [0.62, 1.15, 1.57 + 0.42, 2.52]) S.both('p', (s) => { const X = Math.sin(a) * 8.1 * s, Z = Math.cos(a) * 8.1; S.add('p', G.cyl(0.24, 0.28, 2.6, 14), col, { p: [X, 0.7, Z] }); S.add('p', G.box(0.74, 0.2, 0.74), gold, { p: [X, 2.05, Z] }); S.add('p', G.box(0.74, 0.22, 0.74), gold, { p: [X, -0.53, Z] }); S.add('p', G.ball(), s * Math.cos(a) > 0 ? '#3f8cf0' : '#ff5f7a', { p: [X, 2.42, Z], s: 0.27 }); });
    },
    sakura(S, R) {
      const tree = (X, Z, k) => { S.add('p', G.lock([[X, -0.65, Z], [X + 0.15 * k, 0.4, Z], [X - 0.1 * k, 1.4 * k, Z + 0.1]], { w: 0.24 * k, t: 0.24 * k, prof: (t) => 1.2 - t * 0.6 }), '#7a4a3c'); [[0, 1.75, 0, 0.85], [0.7, 1.45, 0.2, 0.62], [-0.68, 1.5, -0.1, 0.66], [0.1, 1.5, 0.66, 0.62], [-0.1, 1.45, -0.66, 0.6], [0.35, 2.2, -0.15, 0.55]].forEach(([a, y, c, r], i) => S.add('p', new T.IcosahedronGeometry(1, 2), i % 2 ? '#ffb7cf' : '#ff9cbd', { p: [X + a * k, y * k, Z + c * k], s: r * k, to: '#f77fa8' })); };
      tree(-6.6, -5.2, 1.25); tree(6.9, -4.6, 1.1); tree(-7.1, 4.6, 0.95); tree(6.7, 5.0, 1.0); tree(-8.0, -0.6, 0.85);
      const red = '#e2483d'; S.both('p', (s) => S.add('p', G.cyl(0.13, 0.17, 3.3, 12), red, { p: [7.7, 0.95, s * 1.15], r: [s * 0.04, 0, 0] })); S.add('p', G.box(0.3, 0.24, 3.7), red, { p: [7.7, 2.62, 0] }); S.add('p', G.box(0.44, 0.15, 4.1), '#3a2430', { p: [7.7, 2.8, 0] }); S.add('p', G.box(0.2, 0.18, 2.9), red, { p: [7.7, 2.1, 0] });
      for (const [X, Z] of [[-5.7, 6.2], [5.7, 6.4], [-5.6, -6.5], [5.6, -6.5]]) { S.add('p', G.cyl(0.1, 0.16, 0.5, 8), '#b9b4b0', { p: [X, -0.4, Z] }); S.add('p', G.box(0.32, 0.26, 0.32), '#fff0b0', { p: [X, -0.05, Z], glow: 0.8 }); S.add('p', G.cone(0.34, 0.24, 4), '#8f8a88', { p: [X, 0.2, Z], r: [0, 0.78, 0] }); }
    },
    snow(S, R) {
      const pine = (X, Z, k) => { S.add('p', G.cyl(0.1, 0.13, 0.5, 8), '#6b4a3c', { p: [X, -0.4, Z], s: k }); for (let i = 0; i < 3; i++) { S.add('p', G.cone(0.75 - i * 0.18, 0.85, 9), '#3f8a86', { p: [X, (0.1 + i * 0.5) * k, Z], s: k }); S.add('p', G.cone(0.52 - i * 0.14, 0.5, 9), '#ffffff', { p: [X, (0.32 + i * 0.5) * k, Z], s: k }); } };
      [[-6.7, -5, 1.4], [-7.7, -2.5, 1.0], [6.8, -5.1, 1.3], [7.8, -2, 1.05], [-7.2, 4, 1.0], [7.1, 4.4, 1.1], [-5.6, -6.8, 0.9], [8.0, 1.6, 0.8]].forEach((a) => pine(...a));
      for (let i = 0; i < 16; i++) { const a = R() * 6.28, r = 6.6 + R() * 1.4; if (Math.abs(Math.sin(a)) < 0.55) continue; S.add('p', G.gem(), i % 2 ? '#9fdcf7' : '#c9efff', { p: [Math.sin(a) * r, -0.4, Math.cos(a) * r], s: [0.16, 0.45 + R() * 0.5, 0.16], r: [R() * 0.6 - 0.3, R() * 3, R() * 0.6 - 0.3] }); }
      S.add('p', G.ball(), '#ffffff', { p: [-6.3, -0.3, 1.2], s: 0.42 }); S.add('p', G.ball(), '#ffffff', { p: [-6.3, 0.28, 1.2], s: 0.29 }); S.add('p', G.cone(0.05, 0.26, 8), '#ff8a2e', { p: [-6.0, 0.3, 1.28], r: [0, 0, -1.5] }); S.add('p', G.cyl(0.19, 0.19, 0.24, 14), '#2f3b57', { p: [-6.3, 0.62, 1.2] }); S.add('p', G.cyl(0.29, 0.29, 0.035, 16), '#2f3b57', { p: [-6.3, 0.52, 1.2] });
    },
    xmas(S, R) {                                          // phần a, b là hai lượt đèn nháy so le
      const LED = ['#ff5560', '#ffd34a', '#5ce08f', '#59b8ff', '#ff8fd0'], put = (n, X, Y, Z, s) => S.add(n % 2 ? 'a' : 'b', G.ball(8, 6), LED[n % 5], { p: [X, Y, Z], s });
      const pine = (X, Z, k, big) => { S.group([X, -0.64, Z], 0, k); S.add('p', G.cyl(0.13, 0.17, 0.5, 9), '#6b4630', { p: [0, 0.25, 0] }); for (let i = 0; i < 4; i++) { const r = 0.95 - i * 0.21, y = 0.75 + i * 0.52; S.add('p', G.cone(r, 0.85, 12), '#2f8a58', { p: [0, y, 0], to: '#1c6442' }); S.add('p', G.cone(r * 0.62, 0.46, 12), '#ffffff', { p: [0, y + 0.215, 0] }); if (big) for (let j = 0; j < 9 - i; j++) { const a = (j / (9 - i)) * 6.283 + i * 0.7; put(i * 3 + j, Math.sin(a) * r * 0.86, y - 0.24, Math.cos(a) * r * 0.86, 0.075); } } if (big) S.add('p', G.star(5, 0.34, 0.46, 0.09), '#ffd83c', { p: [0, 2.98, 0], glow: 1 }); S.end(); };
      const gift = (X, Z, s, c, r, q) => { S.group([X, -0.64, Z], [0, q, 0], s); S.add('p', G.box(1, 0.8, 1), c, { p: [0, 0.4, 0] }); S.add('p', G.box(1.08, 0.2, 1.08), c, { p: [0, 0.86, 0] }); S.add('p', G.box(0.2, 0.98, 1.1), r, { p: [0, 0.48, 0] }); S.add('p', G.box(1.1, 0.98, 0.2), r, { p: [0, 0.48, 0] }); S.both('p', (e) => S.add('p', G.lock([[0, 0.96, 0], [e * 0.2, 1.24, 0], [e * 0.4, 1.12, 0], [e * 0.1, 0.98, 0]], { w: 0.08, t: 0.05, out: [0, 0, -9], prof: () => 1 }), r)); S.end(); };
      const man = (X, Z, k, q, c) => { S.group([X, -0.64, Z], [0, q, 0], k); S.add('p', G.ball(), '#ffffff', { p: [0, 0.36, 0], s: 0.44 }); S.add('p', G.ball(), '#ffffff', { p: [0, 0.95, 0], s: 0.32 }); S.add('p', G.cone(0.05, 0.28, 8), '#ff8a2e', { p: [0, 0.96, 0.42], r: [1.57, 0, 0] }); S.both('p', (e) => { S.add('p', G.ball(7, 5), '#2b2024', { p: [e * 0.11, 1.03, 0.285], s: 0.035 }); S.add('p', G.lock([[e * 0.36, 0.5, 0], [e * 0.62, 0.72, 0], [e * 0.82, 0.86, 0.05]], { w: 0.028, t: 0.028, out: [0, 0, -9], prof: () => 1 }), '#6b4630'); }); for (const y of [0.32, 0.52]) S.add('p', G.ball(7, 5), '#2b2024', { p: [0, y, 0.43 - (y - 0.32) * 0.2], s: 0.035 }); S.add('p', G.ring(0.27, 0.07), c, { p: [0, 0.71, 0], r: [1.57, 0, 0] }); S.add('p', G.ring(0.27, 0.06), '#ffffff', { p: [0, 1.13, 0], r: [1.5, 0, 0] }); S.add('p', G.lock([[0, 1.13, 0], [0, 1.4, 0], [0.12, 1.6, 0], [0.32, 1.52, 0]], { w: 0.27, t: 0.27, n: 8, m: 12, prof: (t) => 1 - t * 0.88 }), c); S.add('p', G.ball(9, 6), '#ffffff', { p: [0.35, 1.5, 0], s: 0.08 }); S.end(); };
      const hut = (X, Z, k, q) => { S.group([X, -0.64, Z], [0, q, 0], k); S.add('p', G.box(1.7, 1.1, 1.4), '#b4714a', { p: [0, 0.55, 0] }); S.both('p', (e) => { S.add('p', G.box(1.32, 0.16, 1.75), '#ffffff', { p: [e * 0.5, 1.42, 0], r: [0, 0, -e * 0.72] }); S.add('p', G.box(0.4, 0.42, 0.06), '#ffdf7a', { p: [e * 0.52, 0.62, 0.7], glow: 1 }); S.add('p', G.box(0.06, 0.42, 0.4), '#ffdf7a', { p: [e * 0.86, 0.62, 0], glow: 1 }); }); S.add('p', G.flat([[-0.82, 0], [0.82, 0], [0, 0.74]], 1.36), '#b4714a', { p: [0, 1.08, 0] }); S.add('p', G.box(0.38, 0.72, 0.08), '#d2343f', { p: [0, 0.36, 0.7] }); S.add('p', G.box(0.3, 0.8, 0.3), '#8a4a3c', { p: [0.48, 1.9, -0.25] }); S.add('p', G.box(0.38, 0.12, 0.38), '#ffffff', { p: [0.48, 2.34, -0.25] }); for (let i = 0; i < 7; i++) { const t = i / 6; put(i, -0.95 + t * 1.9, 1.88 - Math.abs(t - 0.5) * 1.6, 0.9, 0.055); } S.end(); };
      pine(-6.5, -5.2, 1.42, true); pine(7.0, -5.6, 1.0); pine(-7.9, -2.2, 0.85); pine(7.9, 2.9, 0.9); pine(-7.3, 4.7, 0.95); pine(6.6, 5.3, 1.05, true); pine(-5.3, 6.7, 0.7);
      hut(7.1, -2.2, 0.95, -1.25); hut(-7.2, 1.6, 0.85, 1.35); man(6.3, 1.0, 0.95, -1.2, '#e0313f'); man(-6.1, -1.1, 0.85, 1.1, '#2fa866');
      gift(-5.35, -5.9, 0.75, '#e0313f', '#ffc93c', 0.4); gift(-5.6, -4.5, 0.55, '#2fa866', '#ffffff', 1.0); gift(-6.6, -3.8, 0.62, '#4f9be0', '#ffc93c', 0.2); gift(5.5, 5.6, 0.62, '#ffc93c', '#e0313f', 0.7); gift(5.9, 4.5, 0.5, '#e0313f', '#ffffff', 0.1); gift(5.6, -5.4, 0.6, '#8a5cd0', '#ffc93c', 0.9);
      for (const [X, Z, q] of [[5.75, -4.1, 0], [-5.75, 3.7, Math.PI]]) for (const e of [0, 1]) { S.group([X, -0.7, Z + (e ? 0.5 : -0.5)], [0, q + (e ? 1.57 : -1.57), 0], 1); cane(S, 'p', '#e0313f', '#ffffff', 1.55, 0.09, 0.25, 15); S.end(); }
      for (const [X, Z] of [[-5.7, 5.9], [5.7, -6.7], [-4.9, -6.9], [5.1, 6.9]]) { S.add('p', G.cyl(0.055, 0.085, 1.75, 8), '#2a3350', { p: [X, 0.2, Z] }); S.add('p', G.box(0.26, 0.32, 0.26), '#ffe28a', { p: [X, 1.2, Z], glow: 1 }); S.add('p', G.cone(0.27, 0.2, 4), '#ffffff', { p: [X, 1.46, Z], r: [0, 0.785, 0] }); }
      for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.283; if (i % 2) S.add('p', G.cyl(0.05, 0.06, 0.46, 7), '#ffffff', { p: [Math.sin(a) * 8.2, -0.44, Math.cos(a) * 8.2] }); put(i, Math.sin(a) * 8.13, -0.2 - Math.abs(Math.sin(i * 1.571)) * 0.08, Math.cos(a) * 8.13, 0.075); } S.add('p', new T.TorusGeometry(8.2, 0.075, 6, 60), '#2f8a58', { p: [0, -0.2, 0], r: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 16; i++) { const t = -4.5 + i * 0.6; put(i, t, -0.25, 4.78, 0.068); put(i + 2, 4.78, -0.25, -t, 0.068); put(i + 1, -t, -0.25, -4.78, 0.068); put(i + 3, -4.78, -0.25, t, 0.068); }
    },
    neon(S, R) {
      for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.28 + R() * 0.12, r = 12 + R() * 8, w = 1.4 + R() * 1.6, h = 5 + R() * 9, X = Math.sin(a) * r, Z = Math.cos(a) * r, top = -4 + h * 0.62 * (Math.abs(Math.cos(a)) > 0.75 ? 0.45 : 1); S.add('p', new T.BoxGeometry(w, h, w), ['#262f4c', '#2d2a4a', '#1f2a40'][i % 3], { p: [X, top - h / 2, Z], r: [0, a, 0] }); for (let k = 0; k < 9; k++) S.add('p', G.box(1, 1, 1), ['#ffd98a', '#19e0ff', '#ff3d96'][(i + k) % 3], { p: [X * (1 - (w / 2 + 0.02) / r) + Math.cos(a) * (R() - 0.5) * w * 0.7, top - 0.4 - R() * 3.5, Z * (1 - (w / 2 + 0.02) / r) - Math.sin(a) * (R() - 0.5) * w * 0.7], s: [0.16 + R() * 0.3, 0.14, 0.04], r: [0, a, 0], glow: 1 }); }
      for (const [X, Z, c] of [[-6.2, -5.6, '#ff3d96'], [6.2, -5.6, '#19e0ff'], [-6.2, 5.6, '#19e0ff'], [6.2, 5.6, '#ff3d96']]) { S.add('p', G.cyl(0.07, 0.1, 1.9, 8), '#3a4560', { p: [X, 0.3, Z] }); S.add('p', G.box(0.13, 1.0, 0.13), c, { p: [X, 1.2, Z], glow: 1 }); }
      S.add('p', new T.TorusGeometry(8.1, 0.05, 6, 60), '#19e0ff', { p: [0, -0.42, 0], r: [Math.PI / 2, 0, 0], glow: 1 }); S.add('p', new T.TorusGeometry(8.1, 0.04, 6, 60), '#ff3d96', { p: [0, -0.2, 0], r: [Math.PI / 2, 0, 0], glow: 1 });
    },
    volcano(S, R) {
      for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28 + R() * 0.15, side = Math.abs(Math.sin(a)), r = 7.3 + R() * 1.0, h = side > 0.6 ? 0.8 + R() * 2.0 : 0.4 + R() * 0.4; S.add('p', new T.ConeGeometry(0.4 + R() * 0.35, h, 5), i % 2 ? '#5a3636' : '#432a2c', { p: [Math.sin(a) * r, -0.65 + h / 2, Math.cos(a) * r], r: [R() * 0.3 - 0.15, R() * 3, R() * 0.3 - 0.15], to: '#7a3c30' }); }
      for (const [X, Z] of [[-5.9, -5.9], [5.9, -5.9], [-5.9, 5.9], [5.9, 5.9]]) { S.add('p', G.cyl(0.16, 0.24, 0.8, 8), '#3a2628', { p: [X, -0.25, Z] }); S.add('p', G.cyl(0.36, 0.2, 0.26, 10), '#5a3a38', { p: [X, 0.26, Z] }); [[0, 0.75, 0.2], [0.13, 0.55, 0.14], [-0.13, 0.55, 0.14]].forEach(([d, y, w], i) => S.add('p', G.lock([[X + d, 0.32, Z], [X + d * 1.4 + 0.04, 0.32 + y * 0.5, Z], [X + d * 0.4, 0.35 + y, Z]], { w, t: w }), i ? '#ffd05c' : '#ff7a2e', { glow: 1 })); }
    },
    cosmos(S, R) {
      for (let i = 0; i < 20; i++) { const a = R() * 6.28, r = 9.5 + R() * 6, y = -2.4 + R() * 4.4 * Math.abs(Math.sin(a)); S.add('p', new T.IcosahedronGeometry(1, 0), i % 2 ? '#5a68ac' : '#7b86c4', { p: [Math.sin(a) * r, y, Math.cos(a) * r], s: 0.2 + R() * 0.6, r: [R() * 3, R() * 3, 0] }); }
      const planet = (X, Y, Z, s, c, ring) => { S.add('p', G.ball(24, 16), c[0], { p: [X, Y, Z], s, to: c[1] }); if (ring) S.add('p', new T.TorusGeometry(s * 1.6, s * 0.13, 4, 40), ring, { p: [X, Y, Z], r: [1.25, 0.35, 0], s: [1, 1, 0.3] }); };
      planet(-13, 4.5, -9, 2.6, ['#ffb37a', '#e0607a'], '#ffe2a8'); planet(14, 3, -4, 1.7, ['#8ff0e0', '#3a8fd0']); planet(12, 5, 11, 2.2, ['#ffd0e8', '#9a7be0'], '#fff0d0'); planet(-14, 2.5, 9, 1.5, ['#c9f0ff', '#5a8fe0']);
      for (const [X, Z] of [[-6.1, -5.8], [6.1, -5.8], [-6.1, 5.8], [6.1, 5.8]]) { S.add('p', G.cyl(0.2, 0.32, 0.4, 8), '#3a4684', { p: [X, -0.45, Z] }); S.add('p', G.gem(), '#a9d8ff', { p: [X, 0.3, Z], s: [0.2, 0.46, 0.2], glow: 0.55 }); }
      S.add('p', new T.TorusGeometry(8.1, 0.06, 6, 60), '#ffd98a', { p: [0, -0.5, 0], r: [Math.PI / 2, 0, 0], glow: 0.7 });
    },
  };

  let far; const St3 = (x) => Math.max(-1, Math.min(1, x * 2.2)), built = {};
  function build(b) {
    if (built[b.id]) return built[b.id];
    const g = new T.Group(), night = b.id === 'neon' || b.id === 'volcano';
    const top = new T.MeshToonMaterial({ map: boardTex(b), gradientMap: ramp }); if (night) { top.emissiveMap = boardTex(b, true); top.emissive = new T.Color('#fff'); top.emissiveIntensity = 0.85; }
    const side = new T.MeshToonMaterial({ color: b.edge, gradientMap: ramp }), frame = new T.MeshToonMaterial({ color: b.frame, gradientMap: ramp });
    const slab = new T.Mesh(new T.BoxGeometry(SIZE, 0.3, SIZE), [side, side, top, side, side, side]); slab.position.y = -0.15; slab.receiveShadow = true;
    const step = new T.Mesh(new T.BoxGeometry(SIZE + 0.7, 0.34, SIZE + 0.7), frame); step.position.y = -0.47; step.receiveShadow = step.castShadow = true;
    const fl = new T.Mesh(new T.CylinderGeometry(8.6, 7.6, 1.1, 56), [new T.MeshToonMaterial({ color: b.floor2, gradientMap: ramp }), new T.MeshToonMaterial({ map: floorTex(b), gradientMap: ramp }), side]); fl.position.y = -0.64 - 0.55; fl.receiveShadow = true;
    const sky = new T.Mesh(new T.SphereGeometry(70, 32, 24), new T.MeshBasicMaterial({ map: skyTex(b), side: T.BackSide, depthWrite: false })); sky.renderOrder = -10;
    g.add(slab, step, fl, sky);
    const S = new Sculpt(); PROPS[b.id](S, rng(4242)); const parts = S.build(), pg = parts.p, clippingPlanes = [HV.stage.clip]; if (!far) { far = { toon: HV.sculpt.toonMat({ clippingPlanes }), ink: HV.sculpt.inkMat(0.022) }; far.ink.clippingPlanes = clippingPlanes; } const pm = new T.Mesh(pg, far.toon), po = new T.Mesh(pg, far.ink);
    pm.castShadow = false; g.add(pm, po); const led = ['a', 'b'].filter((k) => parts[k]).map((k) => { const m = new T.Mesh(parts[k], new T.MeshBasicMaterial({ vertexColors: true, clippingPlanes })); g.add(m); return m.material; });
    if (led.length) HV.stage.hook((dt, t) => { if (HV.stage.board === b) led.forEach((m, i) => m.color.setScalar(0.42 + 0.68 * (0.5 + 0.5 * St3(Math.sin(t * 2.6 + i * Math.PI))))); });
    return (built[b.id] = { group: g, b, sky, ink: po });
  }
  HV.world = { build, SIZE, skyTex };
})();
