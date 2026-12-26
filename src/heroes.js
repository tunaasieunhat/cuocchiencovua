/* Sáu nhân vật x sáu bộ trang phục x hai phe. Tất cả dựng bằng code, không dùng model có sẵn. */
(function () {
  const T = THREE, { Sculpt, G, toonMat, inkMat, V, cane, flake } = HV.sculpt;
  const HY = 0.64, HR = 0.235;                       // tâm và bán kính đầu
  const sp = (phi, th, r) => [r * Math.sin(th) * Math.sin(phi), HY + r * Math.cos(th), r * Math.sin(th) * Math.cos(phi)];
  const OUT = [0, HY, 0];
  const bell = (S, part, col, r0, r1, y0, y1, o) => S.add(part, G.lathe([[0, 0], [r0 * 0.96, 0], [r0, 0.02], [r0 * 0.84, 0.3], [r1 * 1.12, 0.72], [r1, 1], [0, 1]]), col, Object.assign({}, o, { p: [(o && o.x) || 0, y0, (o && o.z) || 0], s: [(o && o.sx) || 1, y1 - y0, (o && o.sz) || 1] }));

  // ---------- Tóc ----------
  function hair(S, col, type) {
    if (type === 'fringe') return fringe(S, col);
    const R = HR, tip = new T.Color(col).lerp(new T.Color('#fff'), 0.1).getStyle(), L = (pts, w, t, o) => S.add('head', G.lock(pts, Object.assign({ w, t: t || w * 0.45, out: OUT }, o)), col);
    S.add('head', new T.SphereGeometry(R * 1.08, 20, 12, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, type === 'short' ? 1.95 : 2.15), col, { p: OUT, s: [1, 0.96, 1] });
    S.add('head', new T.SphereGeometry(R * 1.1, 20, 8, 0, Math.PI * 2, 0, 0.92), col, { p: OUT, to: tip });
    const bang = (f, d, end, w) => L([sp(f * 0.6, 0.3, R * 1.02), sp(f, 0.85, R * 1.14), sp(f + d, 1.2, R * 1.16), sp(f + d * 1.7, end, R * 1.1)], w || 0.062, 0.022);
    if (type === 'short') { [[-0.95, -0.05, 1.85], [-0.55, 0.12, 1.5], [-0.15, 0.2, 1.52], [0.25, 0.16, 1.4], [0.62, -0.1, 1.55], [0.98, 0.05, 1.85]].forEach((a) => bang(...a)); }
    else if (type === 'swept') { [[-0.9, -0.12, 2.0], [-0.45, -0.22, 1.6], [0.02, -0.3, 1.42], [0.3, 0.3, 1.45], [0.65, 0.18, 1.7], [1.0, 0.08, 2.0]].forEach((a) => bang(...a)); }
    else if (type === 'hime') { [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].forEach((f) => bang(f, 0, 1.44, 0.05)); }
    else { [[-0.85, -0.06, 1.85], [-0.42, 0.14, 1.5], [0, 0.12, 1.42], [0.42, -0.1, 1.5], [0.85, 0.06, 1.85]].forEach((a) => bang(...a)); }
    const side = (len, w) => S.both('head', (s) => L([sp(s * 1.15, 0.9, R * 1.05), sp(s * 1.2, 1.5, R * 1.16), [s * 0.225, HY - 0.16, 0.06], [s * 0.2, HY - len, 0.085]], w || 0.045, 0.024));
    if (type === 'short') for (let i = 0; i < 7; i++) { const f = 1.5 + i * 0.55; L([sp(f, 0.9, R * 0.95), sp(f, 1.35, R * 1.2), sp(f, 1.9, R * 1.34)], 0.062, 0.035); }
    if (type === 'short') [[0, 0.1], [2.1, 0.35], [-2.1, 0.35]].forEach(([f, t]) => L([sp(f, t, R * 0.95), sp(f + 0.1, t + 0.1, R * 1.22), sp(f + 0.3, t + 0.5, R * 1.42)], 0.05, 0.035));
    if (type === 'swept') { side(0.2); for (let i = 0; i < 5; i++) { const f = 2.2 + i * 0.47; L([sp(f, 0.8, R), sp(f, 1.5, R * 1.14), sp(f, 2.2, R * 1.3), [Math.sin(f) * 0.27, HY - 0.28, Math.cos(f) * 0.27]], 0.075, 0.035); } }
    if (type === 'long' || type === 'hime') { side(type === 'hime' ? 0.3 : 0.26, 0.05); for (let i = 0; i < 7; i++) { const f = 1.9 + i * 0.415, x = Math.sin(f), z = Math.cos(f); L([sp(f, 0.7, R), sp(f, 1.5, R * 1.13), [x * 0.27, HY - 0.25, z * 0.25], [x * 0.3, HY - 0.47 - (i % 2) * 0.05, z * 0.3]], 0.08, 0.04, { prof: (t) => (t < 0.7 ? 0.85 + t * 0.2 : 1 - Math.pow((t - 0.7) / 0.3, 2)) }); } }
    if (type === 'twin') { side(0.2); S.both('head', (s) => { S.add('head', G.ball(), col, { p: [s * 0.2, HY + 0.13, -0.08], s: 0.055 }); L([[s * 0.2, HY + 0.13, -0.08], [s * 0.36, HY + 0.12, -0.1], [s * 0.4, HY - 0.14, -0.08], [s * 0.33, HY - 0.4, -0.02], [s * 0.4, HY - 0.5, 0]], 0.085, 0.06, { n: 12 }); }); }
    if (type === 'pony') { side(0.18); L([[0, HY + 0.17, -0.17], [0, HY + 0.24, -0.32], [0, HY + 0.02, -0.4], [0.03, HY - 0.26, -0.34], [0.06, HY - 0.36, -0.4]], 0.09, 0.06, { n: 12, out: [0, HY, -0.2] }); }
    if (type === 'bob') { side(0.17, 0.05); for (let i = 0; i < 7; i++) { const f = 1.7 + i * 0.48; L([sp(f, 0.9, R), sp(f, 1.6, R * 1.2), sp(f, 2.15, R * 1.2)], 0.075, 0.04); } }
  }

  function fringe(S, col) {                          // tóc lòi ra dưới mũ giáp
    const R = HR, L = (pts, w, t) => S.add('head', G.lock(pts, { w, t, out: OUT, n: 6 }), col);
    [[-0.62, 0.1, 1.62], [-0.22, 0.16, 1.5], [0.2, 0.12, 1.42], [0.6, -0.1, 1.62]].forEach(([f, d, e]) => L([sp(f, 0.95, R * 1.05), sp(f + d, 1.2, R * 1.12), sp(f + d * 1.7, e, R * 1.08)], 0.06, 0.02));
    S.both('head', (s) => L([sp(s * 1.05, 1.2, R * 1.04), sp(s * 1.1, 1.7, R * 1.12), sp(s * 1.0, 2.25, R * 1.12)], 0.045, 0.024));
    for (let i = 0; i < 6; i++) { const f = 1.75 + i * 0.555; L([sp(f, 1.7, R * 1.02), sp(f, 2.05, R * 1.16), sp(f, 2.4, R * 1.36)], 0.07, 0.035); }
  }

  // ---------- Phụ kiện đầu ----------
  const HAT = {
    crown(S, part, col, gem, n, h, r) {
      n = n || 5; r = r || 0.155; const y = HY + 0.2;
      S.add(part, G.cyl(r * 1.1, r * 1.02, 0.085, 24), col, { p: [0, y + 0.025, 0] });
      S.add(part, G.ring(r * 1.02, 0.014), col, { p: [0, y - 0.005, 0], r: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = Math.sin(a) * r * 1.08, z = Math.cos(a) * r * 1.08; S.add(part, G.cone(0.036, h || 0.12, 4), col, { p: [x * 0.96, y + 0.045 + (h || 0.12) / 2, z * 0.96], r: [0, a, 0] }); S.add(part, G.ball(7, 5), gem, { p: [x * 1.04, y + 0.055 + (h || 0.12), z * 1.04], s: 0.019 }); }
      S.add(part, G.gem(), gem, { p: [0, y + 0.03, r * 1.13], s: [0.03, 0.036, 0.016] });
    },
    tiara(S, col, gem) { S.add('head', G.ring(0.21, 0.014, Math.PI), col, { p: [0, HY + 0.09, 0.0], r: [-1.05, 0, 0] }); [[0, 0.11], [-0.075, 0.07], [0.075, 0.07]].forEach(([x, h]) => S.add('head', G.cone(0.026, h, 4), col, { p: [x, HY + 0.19 + h / 2, 0.15], r: [-0.25, 0, -x * 2] })); S.add('head', G.gem(), gem, { p: [0, HY + 0.2, 0.185], s: [0.025, 0.034, 0.016] }); },
    halo(S, col, r) { S.add('head', G.ring(r || 0.15, 0.016), col, { p: [0, HY + 0.36, -0.03], r: [Math.PI / 2 - 0.2, 0, 0], glow: 1 }); },
    horns(S, col, k, tipc) { S.both('head', (s) => S.add('head', G.lock([[s * 0.13, HY + 0.17, 0.05], [s * 0.2, HY + 0.28, 0.04], [s * 0.24 * k, HY + 0.36 * k, 0.0], [s * 0.17 * k, HY + 0.44 * k, 0.03]], { w: 0.042, t: 0.042, prof: (t) => 1 - t * 0.95 }), tipc || col, { to: col })); },
    cat(S, col, inn) { S.both('head', (s) => { S.add('head', G.cone(0.075, 0.15, 4), col, { p: [s * 0.13, HY + 0.255, 0], r: [0.05, 0.78, -s * 0.3], s: [1, 1, 0.6] }); S.add('head', G.cone(0.045, 0.1, 3), inn, { p: [s * 0.13, HY + 0.25, 0.034], r: [0.1, 0, -s * 0.3], s: [1, 1, 0.4] }); }); },
    witch(S, col, band, gem, k) { k = k || 1; const y = HY + 0.13; S.add('head', G.lathe([[0, 0], [0.33, -0.02], [0.34, 0], [0.2, 0.035], [0, 0.04]]), col, { p: [0, y, -0.02], r: [-0.12, 0, 0], s: k }); S.add('head', G.lock([[0, y, -0.02], [0, y + 0.13 * k, -0.04], [0.03, y + 0.26 * k, -0.08], [0.12 * k, y + 0.36 * k, -0.12]], { w: 0.19 * k, t: 0.19 * k, n: 10, m: 14, prof: (t) => 1 - t * 0.94 }), col); S.add('head', G.cyl(0.178 * k, 0.19 * k, 0.045, 20), band, { p: [0, y + 0.05, -0.025], r: [-0.1, 0, 0] }); S.add('head', G.star(5, 0.05, 0.45), gem, { p: [0, y + 0.06, 0.175 * k], r: [-0.2, 0, 0], glow: 0.5 }); },
    mitre(S, col, trim, gem) { S.add('head', G.lathe([[0, 0], [0.19, 0], [0.205, 0.07], [0.19, 0.17], [0.1, 0.29], [0, 0.34]], 20), col, { p: [0, HY + 0.12, -0.02], s: [1, 1, 0.82], r: [-0.12, 0, 0] }); S.add('head', G.cyl(0.198, 0.194, 0.045, 24), trim, { p: [0, HY + 0.15, -0.02], s: [1, 1, 0.84], r: [-0.12, 0, 0] }); S.add('head', G.box(0.028, 0.16, 0.02), trim, { p: [0, HY + 0.29, 0.115], r: [-0.42, 0, 0] }); S.add('head', G.box(0.1, 0.028, 0.02), trim, { p: [0, HY + 0.3, 0.115], r: [-0.42, 0, 0] }); S.add('head', G.ball(9, 6), gem, { p: [0, HY + 0.47, -0.055], s: 0.028 }); },
    straw(S, col, band) { S.add('head', G.cone(0.37, 0.2, 26), col, { p: [0, HY + 0.24, -0.02], r: [-0.12, 0, 0] }); S.add('head', G.ring(0.365, 0.012), band, { p: [0, HY + 0.14, -0.01], r: [Math.PI / 2 - 0.12, 0, 0] }); S.add('head', G.ball(7, 5), band, { p: [0, HY + 0.345, -0.03], s: 0.024 }); },
    helm(S, col, trim, plume, battl) {
      S.add('head', new T.SphereGeometry(0.275, 20, 9, 0, Math.PI * 2, 0, 1.12), col, { p: OUT }); S.add('head', new T.SphereGeometry(0.272, 18, 8, Math.PI / 2 + 0.98, Math.PI * 2 - 1.96, 0.9, 1.05), col, { p: OUT });
      S.add('head', G.ring(0.252, 0.02), trim, { p: [0, HY + 0.115, 0], r: [Math.PI / 2, 0, 0] });
      if (battl) { S.add('head', G.cyl(0.215, 0.2, 0.09, 18), col, { p: [0, HY + 0.24, 0] }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; S.add('head', G.box(0.095, 0.085, 0.07), col, { p: [Math.sin(a) * 0.185, HY + 0.32, Math.cos(a) * 0.185], r: [0, a, 0] }); } S.add('head', G.ring(0.213, 0.014), trim, { p: [0, HY + 0.275, 0], r: [Math.PI / 2, 0, 0] }); }
      if (plume) S.add('head', G.lock([[0, HY + 0.24, 0.06], [0, HY + 0.42, 0], [0, HY + 0.4, -0.2], [0, HY + 0.14, -0.36], [0, HY - 0.02, -0.36]], { w: 0.05, t: 0.075, n: 12, out: [0, HY, -0.05] }), plume);
    },
    kabuto(S, part, col, trim, crest, big) {
      S.add('head', new T.SphereGeometry(0.275, 20, 9, 0, Math.PI * 2, 0, 1.14), col, { p: OUT }); for (let i = 0; i < 3; i++) S.add('head', new T.CylinderGeometry(0.255 + i * 0.025, 0.285 + i * 0.03, 0.075, 22, 1, true, 1.0, Math.PI * 2 - 2.0), i % 2 ? trim : col, { p: [0, HY + 0.02 - i * 0.062, 0] });
      S.add('head', G.box(0.3, 0.035, 0.09), trim, { p: [0, HY + 0.115, 0.235], r: [0.35, 0, 0] });
      S.both(part, (s) => S.add(part, G.lock([[0, HY + 0.16, 0.26], [s * 0.1, HY + 0.2, 0.27], [s * 0.19 * big, HY + 0.3 * big, 0.25], [s * 0.15 * big, HY + 0.46 * big, 0.23]], { w: 0.034, t: 0.014, out: [0, HY, 0], prof: (t) => 1 - t * 0.9 }), crest));
      S.add(part, G.ball(9, 6), crest, { p: [0, HY + 0.17, 0.262], s: [0.036, 0.036, 0.016] });
    },
    band(S, col, plate) { S.add('head', G.ring(0.25, 0.022), col, { p: [0, HY + 0.1, 0], r: [Math.PI / 2 - 0.14, 0, 0], s: [1, 1, 1.4] }); if (plate) S.add('head', G.box(0.13, 0.05, 0.02), plate, { p: [0, HY + 0.135, 0.255], r: [-0.3, 0, 0] }); S.both('head', (s) => S.add('head', G.lock([[0, HY + 0.07, -0.25], [s * 0.06, HY + 0.04, -0.34], [s * 0.09, HY - 0.1, -0.38], [s * 0.05, HY - 0.2, -0.43]], { w: 0.03, t: 0.01, out: [0, HY, 0], prof: (t) => 1 - t * 0.35 }), col)); },
    visor(S, col, glow) { S.add('head', new T.CylinderGeometry(0.268, 0.272, 0.075, 22, 1, true, -1.0, 2.0), glow, { p: [0, HY + 0.115, 0], glow: 0.9 }); S.add('head', new T.CylinderGeometry(0.274, 0.276, 0.02, 22, 1, true, -1.05, 2.1), col, { p: [0, HY + 0.158, 0] }); S.add('head', new T.CylinderGeometry(0.274, 0.278, 0.02, 22, 1, true, -1.05, 2.1), col, { p: [0, HY + 0.074, 0] }); HAT.phones(S, col, glow); },
    phones(S, col, glow) { S.add('head', G.ring(0.262, 0.018, Math.PI), col, { p: [0, HY, -0.01] }); S.both('head', (s) => { S.add('head', G.cyl(0.07, 0.075, 0.05, 16), col, { p: [s * 0.255, HY + 0.01, -0.01], r: [0, 0, Math.PI / 2] }); S.add('head', G.ring(0.045, 0.013), glow, { p: [s * 0.285, HY + 0.01, -0.01], r: [0, Math.PI / 2, 0], glow: 1 }); }); },
    ears(S, col, glow) { S.both('head', (s) => S.add('head', G.flat([[-0.03, 0], [0.03, 0], [0.012, 0.19], [-0.008, 0.16]], 0.03, 0.006), col, { p: [s * 0.24, HY + 0.08, -0.03], r: [0, 0, -s * 0.28] })); S.both('head', (s) => S.add('head', G.box(0.012, 0.12, 0.04), glow, { p: [s * 0.265, HY + 0.17, -0.03], r: [0, 0, -s * 0.28], glow: 1 })); },
    bow(S, col, p) { S.both('head', (s) => S.add('head', G.lock([[p[0], p[1], p[2]], [p[0] + s * 0.06, p[1] + 0.045, p[2]], [p[0] + s * 0.12, p[1] + 0.02, p[2]]], { w: 0.02, t: 0.05, out: [p[0], p[1] - 1, p[2]], prof: (t) => 0.35 + t })), col); S.add('head', G.ball(7, 5), col, { p, s: 0.028 }); },
    buns(S, col, pin) { S.both('head', (s) => S.add('head', G.ball(), col, { p: [s * 0.15, HY + 0.23, -0.06], s: 0.085 })); S.both('head', (s) => { S.add('head', G.cyl(0.008, 0.008, 0.3, 6), pin, { p: [s * 0.19, HY + 0.27, -0.05], r: [0.2, 0, -s * 1.15] }); S.add('head', G.star(5, 0.036, 0.5), pin, { p: [s * 0.32, HY + 0.33, -0.02], r: [0, s * 0.3, 0] }); }); },
    // Giáng sinh
    santa(S, part, col, fur, k) { const y = HY + 0.115; S.add(part, G.ring(0.232 * k, 0.05), fur, { p: [0, y, -0.012], r: [Math.PI / 2 - 0.1, 0, 0] }); S.add(part, G.lock([[0, y - 0.01, -0.015], [0, y + 0.15 * k, -0.03], [0.06 * k, y + 0.29 * k, -0.06], [0.2 * k, y + 0.29 * k, -0.09], [0.29 * k, y + 0.15 * k, -0.08]], { w: 0.245 * k, t: 0.245 * k, n: 12, m: 16, prof: (t) => 1 - Math.pow(t, 0.9) * 0.86 }), col); S.add(part, G.ball(12, 8), fur, { p: [0.3 * k, y + 0.12 * k, -0.08], s: 0.062 * k }); },
    elf(S, col, trim, bell, skin) { const y = HY + 0.11; S.add('head', G.lock([[0, y - 0.01, -0.015], [0, y + 0.16, -0.03], [0, y + 0.33, -0.08], [0, y + 0.4, -0.2], [0, y + 0.33, -0.29]], { w: 0.245, t: 0.245, n: 12, m: 16, prof: (t) => 1 - Math.pow(t, 0.8) * 0.9 }), col); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; S.add('head', G.cone(0.075, 0.13, 4), trim, { p: [Math.sin(a) * 0.232, y - 0.005, Math.cos(a) * 0.232 - 0.012], r: [Math.PI, a, 0], s: [1, 1, 0.45] }); } S.add('head', G.ring(0.228, 0.026), trim, { p: [0, y + 0.05, -0.012], r: [Math.PI / 2 - 0.05, 0, 0] }); S.add('head', G.ball(10, 7), bell, { p: [0, y + 0.31, -0.31], s: 0.04, glow: 0.3 }); S.both('head', (s) => S.add('head', G.cone(0.045, 0.17, 8), skin, { p: [s * 0.285, HY + 0.02, -0.01], r: [0, 0, -s * 1.25], s: [1, 1, 0.55] })); },
    antlers(S, part, col, k, p) { S.group(p || [0, HY + 0.17, 0], 0, k); S.both(part, (s) => { const L = (pts, w) => S.add(part, G.lock(pts, { w, t: w, out: [0, 0, -9], prof: (t) => 1 - t * 0.55 }), col); L([[s * 0.07, 0, 0], [s * 0.17, 0.12, -0.02], [s * 0.2, 0.27, -0.02], [s * 0.33, 0.42, 0.02]], 0.033); L([[s * 0.15, 0.1, -0.01], [s * 0.26, 0.15, 0.05], [s * 0.3, 0.25, 0.07]], 0.025); L([[s * 0.2, 0.25, -0.02], [s * 0.13, 0.35, 0.02], [s * 0.14, 0.44, 0.04]], 0.025); L([[s * 0.27, 0.35, 0], [s * 0.37, 0.36, 0.04], [s * 0.42, 0.42, 0.05]], 0.02); }); S.end(); },
    tree(S, leaf, tip, balls, star) { const y = HY + 0.13; [[0.3, 0.24, 0.05], [0.235, 0.21, 0.19], [0.165, 0.19, 0.32]].forEach(([r, h, d], i) => { S.add('head', G.cone(r, h, 12), leaf, { p: [0, y + d, -0.02], r: [-0.06, i * 0.3, 0] }); S.add('head', G.ring(r * 0.93, 0.018), tip, { p: [0, y + d - h * 0.44, -0.02], r: [Math.PI / 2 - 0.06, 0, 0] }); for (let j = 0; j < 7 - i; j++) { const a = (j / (7 - i)) * Math.PI * 2 + i * 0.4; S.add('head', G.ball(8, 6), balls[(i + j) % balls.length], { p: [Math.sin(a) * r * 0.82, y + d - h * 0.27, Math.cos(a) * r * 0.82 - 0.02], s: 0.03, glow: 0.35 }); } }); S.add('head', G.star(5, 0.09, 0.46, 0.03), star, { p: [0, y + 0.5, -0.03], glow: 0.8 }); },
    nut(S, col, trim, gem) { S.add('head', new T.SphereGeometry(0.272, 20, 8, 0, Math.PI * 2, 0, 1.25), col, { p: OUT }); S.add('head', G.cyl(0.235, 0.225, 0.3, 22), col, { p: [0, HY + 0.27, -0.01] }); S.add('head', G.dome(), col, { p: [0, HY + 0.415, -0.01], s: [0.235, 0.06, 0.235] }); S.add('head', G.ring(0.232, 0.022), trim, { p: [0, HY + 0.135, -0.01], r: [Math.PI / 2, 0, 0] }); S.add('head', G.ring(0.238, 0.016), trim, { p: [0, HY + 0.4, -0.01], r: [Math.PI / 2, 0, 0] }); S.add('head', G.cyl(0.235, 0.245, 0.02, 22), '#221a26', { p: [0, HY + 0.12, 0.075], r: [0.18, 0, 0], s: [0.92, 1, 0.95] }); S.add('head', G.star(5, 0.075, 0.46, 0.02), trim, { p: [0, HY + 0.28, 0.235] }); S.add('head', G.ball(12, 8), gem, { p: [0, HY + 0.5, 0], s: [0.05, 0.075, 0.05] }); },
    holly(S, part, p, k) { S.both(part, (s) => S.add(part, G.lock([p, [p[0] + s * 0.05 * k, p[1] + 0.025 * k, p[2]], [p[0] + s * 0.1 * k, p[1] + 0.005, p[2] - 0.01]], { w: 0.034 * k, t: 0.012, out: [p[0], p[1], p[2] - 1] }), '#2f9e5f')); [[-0.018, 0], [0.018, 0], [0, 0.028]].forEach(([x, y]) => S.add(part, G.ball(7, 5), '#e8364a', { p: [p[0] + x * k, p[1] + y * k, p[2] + 0.016], s: 0.019 * k })); },
    topknot(S, col, tie) { S.add('head', G.lock([[0, HY + 0.22, -0.06], [0, HY + 0.34, -0.09], [0, HY + 0.36, -0.2], [0, HY + 0.24, -0.27]], { w: 0.055, t: 0.045, out: [0, HY, -0.1] }), col); S.add('head', G.ring(0.045, 0.016), tie, { p: [0, HY + 0.265, -0.075], r: [Math.PI / 2 - 0.2, 0, 0] }); },
  };

  // ---------- Vũ khí: gốc ở tay cầm, hướng lên +y ----------
  const ARM = {
    sword(S, b, h, len, w, glow) { w = w || 0.032; S.add('arm', G.flat([[-w, 0], [w, 0], [w * 0.9, len], [0, len + 0.07], [-w * 0.9, len]], 0.014, 0.007), b, { p: [0, 0.05, 0], glow: glow || 0 }); S.add('arm', G.box(0.15, 0.028, 0.038), h, { p: [0, 0.045, 0] }); S.add('arm', G.cyl(0.015, 0.015, 0.1, 8), h, { p: [0, -0.01, 0] }); S.add('arm', G.ball(7, 5), h, { p: [0, -0.065, 0], s: 0.022 }); },
    katana(S, b, h, len) { S.add('arm', G.lock([[0, 0.03, 0], [0, len * 0.5, 0.012], [0, len, -0.045]], { w: 0.008, t: 0.024, out: [0, 0, 1], prof: (t) => (t > 0.9 ? (1 - t) * 10 : 1) }), b); S.add('arm', G.cyl(0.042, 0.042, 0.014, 12), h, { p: [0, 0.03, 0] }); S.add('arm', G.cyl(0.015, 0.015, 0.14, 8), '#2a2230', { p: [0, -0.045, 0] }); },
    staff(S, rod, top, gem, kind, len) {
      len = len || 0.52; S.add('arm', G.cyl(0.015, 0.018, len + 0.3, 8), rod, { p: [0, len / 2 - 0.15, 0] }); const y = len + 0.05;
      if (kind === 'orb') { S.add('arm', G.ball(14, 10), gem, { p: [0, y, 0], s: 0.058, glow: 0.75 }); S.add('arm', G.ring(0.085, 0.013, 4.2), top, { p: [0, y, 0], r: [0, 0, -0.55 + Math.PI] }); }
      if (kind === 'star') { S.add('arm', G.star(5, 0.115, 0.45, 0.03), gem, { p: [0, y + 0.03, 0], glow: 0.75 }); S.add('arm', G.ring(0.045, 0.012), top, { p: [0, y - 0.075, 0], r: [Math.PI / 2, 0, 0] }); }
      if (kind === 'ring') { S.add('arm', G.ring(0.085, 0.014), top, { p: [0, y + 0.02, 0] }); S.both('arm', (s) => S.add('arm', G.ring(0.032, 0.008), top, { p: [s * 0.09, y - 0.03, 0] })); S.add('arm', G.gem(), gem, { p: [0, y + 0.02, 0], s: [0.028, 0.044, 0.028], glow: 0.6 }); }
      if (kind === 'cross') { S.add('arm', G.box(0.035, 0.2, 0.028), top, { p: [0, y + 0.02, 0] }); S.add('arm', G.box(0.13, 0.035, 0.028), top, { p: [0, y + 0.045, 0] }); S.add('arm', G.ball(9, 6), gem, { p: [0, y + 0.045, 0.012], s: 0.028, glow: 0.8 }); }
      if (kind === 'crescent') { S.add('arm', G.ring(0.09, 0.02, 4.0), top, { p: [0, y + 0.03, 0], r: [0, 0, -0.43 + Math.PI] }); S.add('arm', G.gem(), gem, { p: [0, y + 0.04, 0], s: 0.04, glow: 0.8 }); }
      if (kind === 'spear') { S.add('arm', G.flat([[-0.035, 0], [0, -0.03], [0.035, 0], [0, 0.17]], 0.014, 0.008), gem, { p: [0, y - 0.03, 0] }); S.add('arm', G.lock([[0, y - 0.05, 0], [0.03, y - 0.09, 0.02], [0.03, y - 0.16, 0.02]], { w: 0.028, t: 0.028 }), top); }
      if (kind === 'blade') { S.add('arm', G.lock([[0, y - 0.05, 0], [0.012, y + 0.1, 0], [0.09, y + 0.22, 0]], { w: 0.01, t: 0.042, out: [-1, y, 0], prof: (t) => 1 - t * 0.85 }), gem); S.add('arm', G.ring(0.026, 0.012), top, { p: [0, y - 0.05, 0], r: [Math.PI / 2, 0, 0] }); }
      if (kind === 'flake') { flake(S, 'arm', gem, [0, y + 0.03, 0], 0.13, 0.6); S.add('arm', G.ball(8, 6), top, { p: [0, y + 0.03, 0], s: 0.026 }); }
      if (kind === 'bauble') { S.add('arm', G.ball(14, 10), gem, { p: [0, y, 0], s: 0.082, glow: 0.35 }); S.add('arm', G.ring(0.079, 0.012), top, { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }); S.add('arm', G.cyl(0.026, 0.026, 0.035, 10), top, { p: [0, y + 0.09, 0] }); S.add('arm', G.star(5, 0.05, 0.46, 0.02), top, { p: [0, y + 0.145, 0], glow: 0.7 }); }
      if (kind === 'scythe') { S.add('arm', G.lock([[0, y, 0], [0.13, y + 0.06, 0], [0.26, y, 0], [0.31, y - 0.13, 0]], { w: 0.012, t: 0.05, out: [0.13, y - 0.4, 0], prof: (t) => 1 - t * 0.9 }), gem); S.add('arm', G.ball(7, 5), top, { p: [0, y, 0], s: 0.034 }); }
    },
    cane(S, a, b, len, r) { S.group([0, -0.1, 0], [0, -0.5, 0]); cane(S, 'arm', a, b, len, 0.027, r); S.end(); },
    spear(S, a, b, tip) { for (let i = 0; i < 9; i++) S.add('arm', G.cyl(0.02, 0.02, 0.082, 8), i % 2 ? b : a, { p: [0, -0.17 + i * 0.08, 0] }); S.add('arm', G.star(4, 0.1, 0.4, 0.03), tip, { p: [0, 0.6, 0], glow: 0.5 }); },
    gift(S, rod, box, rib) { for (let i = 0; i < 6; i++) S.add('arm', G.cyl(0.019, 0.019, 0.08, 8), i % 2 ? '#ffffff' : rod, { p: [0, -0.08 + i * 0.078, 0] }); S.group([0, 0.42, 0]); S.add('arm', G.box(0.21, 0.19, 0.19), box); S.add('arm', G.box(0.05, 0.196, 0.196), rib); S.add('arm', G.box(0.216, 0.196, 0.05), rib); S.both('arm', (s) => S.add('arm', G.lock([[0, 0.095, 0], [s * 0.05, 0.16, 0], [s * 0.1, 0.13, 0], [s * 0.03, 0.1, 0]], { w: 0.022, t: 0.012, out: [0, 0, -9], prof: () => 1 }), rib)); S.end(); },
    hammer(S, rod, head, trim, glow) { S.add('arm', G.cyl(0.017, 0.017, 0.46, 8), rod, { p: [0, 0.12, 0] }); S.add('arm', G.box(0.2, 0.13, 0.13), head, { p: [0, 0.37, 0] }); S.both('arm', (s) => S.add('arm', G.box(0.024, 0.15, 0.15), trim, { p: [s * 0.09, 0.37, 0], glow: glow || 0 })); },
  };
  function shield(S, type, main, trim, gem, glow) {        // khiên ở tay trái
    S.group([0.2, 0.25, 0.13], [0, 0.42, 0]);
    if (type === 'tower') { S.add('body', G.flat([[-0.13, 0.2], [0.13, 0.2], [0.14, -0.05], [0, -0.2], [-0.14, -0.05]], 0.03, 0.012), trim); S.add('body', G.flat([[-0.105, 0.175], [0.105, 0.175], [0.113, -0.04], [0, -0.163], [-0.113, -0.04]], 0.03, 0.006), main, { p: [0, 0, 0.018] }); S.add('body', G.box(0.036, 0.26, 0.02), trim, { p: [0, 0.02, 0.04] }); S.add('body', G.box(0.17, 0.036, 0.02), trim, { p: [0, 0.06, 0.04] }); S.add('body', G.ball(9, 6), gem, { p: [0, 0.06, 0.055], s: [0.032, 0.032, 0.016], glow: glow || 0 }); }
    if (type === 'round') { S.add('body', G.cyl(0.18, 0.18, 0.035, 26), trim, { r: [Math.PI / 2, 0, 0] }); S.add('body', G.cyl(0.15, 0.15, 0.035, 26), main, { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.012] }); S.add('body', G.star(5, 0.1, 0.45, 0.02), gem, { p: [0, 0, 0.036], glow: glow || 0 }); }
    if (type === 'hex') { S.add('body', G.cyl(0.19, 0.19, 0.03, 6), main, { r: [Math.PI / 2, 0, 0] }); S.add('body', G.cyl(0.155, 0.155, 0.03, 6), gem, { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.008], glow: 0.85 }); S.add('body', G.cyl(0.13, 0.13, 0.03, 6), main, { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.014] }); S.add('body', G.gem(), gem, { p: [0, 0, 0.036], s: [0.04, 0.06, 0.012], glow: 1 }); }
    if (type === 'wreath') { S.add('body', G.cyl(0.115, 0.115, 0.03, 22), main, { r: [Math.PI / 2, 0, 0] }); S.add('body', G.ring(0.14, 0.052), '#2f8f57'); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, q = i % 2 ? 0.165 : 0.115; S.add('body', G.cone(0.035, 0.1, 5), i % 2 ? '#3aa968' : '#25784a', { p: [Math.cos(a) * q, Math.sin(a) * q, 0.035], r: [0.5, 0, a + 1.2] }); if (i % 2) S.add('body', G.ball(7, 5), i % 4 === 1 ? '#e8364a' : trim, { p: [Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.058], s: 0.026 }); } S.add('body', G.star(5, 0.08, 0.46, 0.02), trim, { p: [0, 0, 0.022] }); S.both('body', (s) => { S.add('body', G.lock([[0, -0.13, 0.06], [s * 0.05, -0.095, 0.07], [s * 0.1, -0.12, 0.065], [s * 0.04, -0.15, 0.06]], { w: 0.024, t: 0.014, out: [0, -0.13, -9], prof: () => 1 }), gem); S.add('body', G.lock([[0, -0.14, 0.06], [s * 0.035, -0.19, 0.065], [s * 0.055, -0.235, 0.06]], { w: 0.02, t: 0.008, out: [0, 0, -9], prof: () => 1 }), gem); }); }
    if (type === 'plate') { for (let i = 0; i < 4; i++) S.add('body', G.box(0.25, 0.092, 0.03), i % 2 ? trim : main, { p: [0, 0.15 - i * 0.095, i * 0.006] }); S.add('body', G.cyl(0.06, 0.06, 0.02, 20), gem, { r: [Math.PI / 2, 0, 0], p: [0, 0.02, 0.035] }); }
    S.end();
  }
  function wings(S, type, col, col2, k) {
    S.both('body', (s) => {
      if (type === 'angel') for (let i = 0; i < 5; i++) { const a = 1.05 - i * 0.36, l = (0.42 - i * 0.045) * k; S.add('body', G.lock([[s * 0.05, 0.36 - i * 0.02, -0.12], [s * (0.08 + l * 0.45 * Math.cos(a) + 0.05), 0.37 + l * 0.5 * Math.sin(a) + 0.04, -0.19], [s * (0.07 + l * Math.cos(a)), 0.34 + l * Math.sin(a) - 0.02, -0.2 - i * 0.008]], { w: 0.056 * k, t: 0.018, out: [0, 0.3, 1], prof: (t) => (0.45 + Math.sin(Math.min(t, 0.7) * Math.PI) * 0.6) * (t > 0.7 ? Math.sqrt(1 - (t - 0.7) / 0.3) : 1) }), i % 2 ? col2 : col); }
      else { const pts = [[0, 0], [0.12, 0.17], [0.32, 0.27], [0.4, 0.1], [0.33, 0.06], [0.33, -0.05], [0.24, -0.01], [0.2, -0.12], [0.12, -0.04], [0.04, -0.1]].map(([x, y]) => [x * k, y * k]); S.group([s * 0.05, 0.36, -0.13], [0, s * 0.35, 0], [s, 1, 1]); S.add('body', G.flat(pts, 0.012, 0.006), col); S.add('body', G.lock([[0, 0, 0.01], [0.12 * k, 0.17 * k, 0.012], [0.32 * k, 0.27 * k, 0.012], [0.4 * k, 0.1 * k, 0.01]], { w: 0.014, t: 0.014, prof: () => 1 }), col2); S.end(); }
    });
  }

  // ---------- Thân người ----------
  function arms(S, col, cuff, skin, o) {
    o = o || {};
    const w = o.w || 0.042, sh = o.sh || 0.125;
    S.add('body', G.lock([[sh, 0.385, 0], [sh + 0.075, 0.3, 0.02], [sh + 0.07, 0.225, 0.075]], { w, t: w, out: [0, 0.3, 0], prof: (t) => 0.75 + t * (o.flare || 0.25) }), col); S.add('body', G.ball(9, 6), skin, { p: [sh + 0.07, 0.205, 0.09], s: 0.036 });
    S.add('arm', G.lock([[0, 0, 0], [-0.07, -0.085, 0.02], [-0.072, -0.155, 0.075]], { w, t: w, out: [0.15, -0.08, 0], prof: (t) => 0.75 + t * (o.flare || 0.25) }), col); S.add('arm', G.ball(9, 6), skin, { p: [-0.072, -0.175, 0.09], s: 0.036 });
    if (cuff) { S.add('body', G.ball(9, 6), cuff, { p: [sh + 0.071, 0.232, 0.07], s: [0.05, 0.022, 0.05], r: [0.6, 0, 0] }); S.add('arm', G.ball(9, 6), cuff, { p: [-0.072, -0.148, 0.07], s: [0.05, 0.022, 0.05], r: [0.6, 0, 0] }); }
  }
  const legs = (S, boot, pant) => S.both('body', (s) => { S.add('body', G.cyl(0.05, 0.046, 0.13, 10), pant, { p: [s * 0.068, 0.115, 0] }); S.add('body', G.ball(12, 8), boot, { p: [s * 0.07, 0.036, 0.02], s: [0.056, 0.042, 0.078] }); S.add('body', G.cyl(0.056, 0.054, 0.05, 10), boot, { p: [s * 0.069, 0.075, 0] }); });
  const headBall = (S, skin) => { S.add('head', G.ball(20, 14), skin, { p: OUT, s: [HR, HR * 0.95, HR * 0.97] }); S.add('body', G.cyl(0.045, 0.055, 0.08, 10), skin, { p: [0, 0.425, 0] }); };
  const hold = (S, rot, fn) => { S.group([-0.072, -0.175, 0.095], rot || [0.1, 0, 0.12]); fn(); S.end(); };
  const capeBack = (S, col, inn, r, y0) => { bell(S, 'body', col, r, 0.115, y0, 0.41, { z: -0.075, sz: 0.72 }); if (inn) S.add('body', G.ring(r * 0.99, 0.014), inn, { p: [0, y0 + 0.015, -0.075], r: [Math.PI / 2, 0, 0], s: [1, 0.72, 1] }); };

  const FUR = '#ffffff', furRing = (S, r, y, z, sz, w) => S.add('body', G.ring(r, w || 0.034), FUR, { p: [0, y, z || 0], r: [Math.PI / 2, 0, 0], s: [1, sz || 1, 1] });
  const belt = (S, r, y, k, gold) => { S.add('body', G.cyl(r, r * 1.03, 0.045 * k, 20), '#2b2024', { p: [0, y, 0], s: [1, 1, 0.9] }); S.add('body', G.box(0.066 * k, 0.056 * k, 0.02), gold, { p: [0, y, r * 0.9 + 0.006] }); S.add('body', G.box(0.034 * k, 0.026 * k, 0.022), '#2b2024', { p: [0, y, r * 0.9 + 0.008] }); };
  function beard(S, col, k) {
    for (const f of [-1.02, -0.76, -0.5, -0.25, 0, 0.25, 0.5, 0.76, 1.02]) { const a = Math.abs(f); S.add('head', G.lock([sp(f, 1.68 + (1.02 - a) * 0.58, HR * 1.0), sp(f * 0.92, 2.32, HR * 1.2), [Math.sin(f * 0.75) * 0.17, HY - 0.23 - (1.02 - a) * 0.11 * k, 0.05 + 0.15 * Math.cos(f)]], { w: 0.062, t: 0.045, out: OUT }), col); }
    S.both('head', (s) => S.add('head', G.lock([[0, HY - 0.078, 0.234], [s * 0.055, HY - 0.092, 0.24], [s * 0.115, HY - 0.062, 0.214]], { w: 0.028, t: 0.018, out: OUT }), col)); S.add('head', G.ball(8, 6), '#ff9d8a', { p: [0, HY - 0.03, 0.238], s: [0.026, 0.021, 0.018] });
  }

  // Ngựa, hoặc tuần lộc cho bộ Giáng sinh. legs = tách chân ra để chạy được (ông già Noel)
  function mount(S, st, P, dark, legs) {
    const coat = { royal: dark ? '#4a3f55' : '#ffffff', samurai: dark ? '#3a2a30' : '#e9dcc8', magic: dark ? '#6f8fb8' : '#fff4fb', cyber: P.metal, divine: dark ? '#2a1f33' : '#ffffff', xmas: dark ? '#8a5c3a' : '#c08a56' }[st], deer = st === 'xmas';
    const mane = { royal: P.trim, samurai: dark ? '#8a2020' : '#5b4a48', magic: dark ? P.sub : P.sub, cyber: P.glow, divine: dark ? P.trim : P.trim }[st], mg = st === 'cyber' ? 0.8 : st === 'divine' && dark ? 0.6 : 0;
    S.add('body', G.ball(20, 14), coat, { p: [0, 0.27, -0.04], s: [0.145, 0.135, 0.235] });
    if (legs) for (const x of [-1, 1]) for (const f of ['legF', 'legB']) { S.add(f, G.cyl(0.046, 0.036, 0.22, 10), coat, { p: [x * 0.082, -0.1, 0] }); S.add(f, G.cyl(0.043, 0.05, 0.05, 10), P.dark, { p: [x * 0.082, -0.215, 0] }); }
    else for (const x of [-1, 1]) for (const z of [-0.17, 0.1]) { S.add('body', G.cyl(0.044, 0.038, 0.2, 10), coat, { p: [x * 0.082, 0.13, z] }); S.add('body', G.cyl(0.043, 0.05, 0.05, 10), st === 'cyber' ? P.glow : P.dark, { p: [x * 0.082, 0.026, z], glow: mg }); }
    S.add('body', G.lock([[0, 0.27, 0.1], [0, 0.42, 0.2], [0, 0.56, 0.24]], { w: 0.09, t: 0.105, out: [0, 0.4, 0], m: 12, prof: (t) => 1.12 - t * 0.35 }), coat);
    S.add('body', G.ball(16, 12), coat, { p: [0, 0.59, 0.27], s: [0.1, 0.1, 0.12], r: [0.3, 0, 0] }); S.add('body', G.ball(14, 10), deer ? '#f3dfc6' : new T.Color(coat).lerp(new T.Color('#c98a78'), 0.28).getStyle(), { p: [0, 0.54, 0.375], s: [0.074, 0.064, 0.074] });
    S.both('body', (s) => { S.add('body', G.cone(0.032, 0.095, 8), coat, { p: [s * 0.058, 0.715, 0.235], r: [-0.1, 0, -s * 0.22] }); S.add('body', G.ball(9, 6), '#1f1526', { p: [s * 0.083, 0.612, 0.328], s: [0.02, 0.034, 0.024] }); S.add('body', G.ball(6, 4), '#ffffff', { p: [s * 0.096, 0.626, 0.34], s: 0.01, glow: 1 }); S.add('body', G.ball(6, 4), '#6b3a3a', { p: [s * 0.03, 0.55, 0.443], s: 0.009 }); });
    if (deer) { HAT.antlers(S, 'body', dark ? '#5a3c28' : '#7a5030', 0.86, [0, 0.665, 0.215]); S.add('body', G.ball(10, 7), '#ff3b45', { p: [0, 0.572, 0.452], s: 0.034, glow: 0.55 }); S.add('body', G.ball(14, 10), '#f3dfc6', { p: [0, 0.35, 0.165], s: [0.085, 0.11, 0.075], r: [-0.5, 0, 0] }); S.add('body', G.ball(10, 7), '#ffffff', { p: [0, 0.35, -0.275], s: [0.05, 0.075, 0.055], r: [-0.5, 0, 0] }); S.add('body', G.ring(0.098, 0.02), P.sub, { p: [0, 0.43, 0.2], r: [Math.PI / 2 - 0.45, 0, 0] }); S.add('body', G.ball(10, 7), P.trim, { p: [0, 0.385, 0.292], s: 0.032, glow: 0.3 }); }
    else for (let i = 0; i < 5; i++) { const y = 0.66 - i * 0.072, z = 0.2 - i * 0.028; S.add('body', G.lock([[0, y, z + 0.02], [0.03, y + 0.02, z - 0.07], [0.06, y - 0.06, z - 0.12]], { w: 0.035, t: 0.05, out: [0, y - 0.3, z] }), mane, { glow: mg }); }
    if (!deer) S.add('body', G.lock([[0, 0.33, -0.25], [0, 0.4, -0.35], [0.02, 0.26, -0.42], [0, 0.09, -0.4]], { w: 0.055, t: 0.055, out: [0, 0.2, -0.2], n: 10 }), mane, { glow: mg });
    S.add('body', G.ball(18, 10), P.cape, { p: [0, 0.285, -0.055], s: [0.158, 0.132, 0.15] }); S.both('body', (s) => S.add('body', G.gem(), P.trim, { p: [s * 0.157, 0.26, -0.055], s: [0.012, 0.045, 0.045] }));
    S.add('body', G.ring(0.092, 0.011), P.sub, { p: [0, 0.562, 0.338], r: [0.3, 0, 0], s: [0.94, 0.86, 1] });
    if (st === 'royal' || st === 'samurai') S.add('body', G.gem(), P.trim, { p: [0, 0.668, 0.348], s: [0.026, 0.04, 0.016], r: [-0.9, 0, 0] });
    if (st === 'magic' || (st === 'divine' && !dark)) S.add('body', G.cone(0.024, 0.18, 10), P.trim, { p: [0, 0.755, 0.345], r: [0.5, 0, 0], glow: 0.4 });
    if (st === 'divine') { S.group([0, 0.02, 0.02], 0, 1); wings(S, dark ? 'bat' : 'angel', dark ? P.sub : P.main, dark ? P.trim : P.sub, 1.0); S.end(); }
    if (st === 'cyber') S.both('body', (s) => S.add('body', G.box(0.012, 0.02, 0.26), P.glow, { p: [s * 0.142, 0.33, -0.04], glow: 1 }));
  }

  // Mỗi vai: st = mã bộ, P = bảng màu của phe, dark = phe tối
  const BODY = {
    pawn(S, st, P, dark, h) {
      headBall(S, P.skin); hair(S, h, st === 'xmas' ? 'fringe' : st === 'magic' ? 'bob' : st === 'cyber' && !dark ? 'bob' : 'short');
      legs(S, P.dark, st === 'samurai' ? P.main : P.metal);
      if (st === 'samurai') bell(S, 'body', P.dark, 0.165, 0.1, 0.1, 0.27); else bell(S, 'body', P.main, 0.155, 0.098, 0.14, 0.3);
      S.add('body', G.lathe([[0, 0], [0.105, 0], [0.12, 0.08], [0.085, 0.16], [0, 0.17]]), st === 'magic' ? P.sub : P.main, { p: [0, 0.255, 0], s: [1, 1, 0.82] });
      S.add('body', G.cyl(0.112, 0.118, 0.034, 18), P.sub, { p: [0, 0.262, 0], s: [1, 1, 0.86] }); S.add('body', G.box(0.045, 0.04, 0.02), P.trim, { p: [0, 0.262, 0.1] });
      arms(S, P.main, P.sub, P.skin);
      const scarf = (c) => { S.add('body', G.ring(0.088, 0.036), c, { p: [0, 0.415, 0.005], r: [Math.PI / 2, 0, 0], s: [1, 1, 1] }); S.add('body', G.lock([[0.03, 0.41, -0.09], [0.08, 0.36, -0.18], [0.05, 0.26, -0.24], [0.1, 0.18, -0.28]], { w: 0.045, t: 0.016, prof: (t) => 0.8 + t * 0.3 - (t > 0.95 ? 0.5 : 0) }), c); };
      if (st === 'royal') { HAT.band(S, P.sub, P.trim); scarf(P.cape); hold(S, [0.15, 0, 0.3], () => ARM.sword(S, P.metal, P.trim, 0.24)); }
      if (st === 'samurai') { HAT.band(S, dark ? P.trim : P.sub); HAT.topknot(S, h, P.trim); hold(S, [0.35, 0, 0.2], () => ARM.katana(S, P.metal, P.trim, 0.36)); }
      if (st === 'magic') { HAT.cat(S, h, dark ? P.sub : '#ffd9ea'); HAT.bow(S, P.trim, [0, 0.39, 0.095]); capeBack(S, P.cape, null, 0.17, 0.16); hold(S, 0, () => ARM.staff(S, dark ? P.metal : '#a86a3c', P.trim, P.glow, 'star', 0.2)); }
      if (st === 'cyber') { HAT.phones(S, P.dark, P.glow); S.add('body', G.ring(0.09, 0.012), P.glow, { p: [0, 0.4, 0], r: [Math.PI / 2, 0, 0], glow: 1 }); hold(S, [0.15, 0, 0.3], () => ARM.sword(S, P.glow, P.dark, 0.27, 0.022, 1)); }
      if (st === 'divine') { if (dark) { HAT.horns(S, P.trim, 0.85, P.main); wings(S, 'bat', P.sub, P.trim, 0.62); } else { HAT.halo(S, P.glow, 0.12); wings(S, 'angel', P.main, P.sub, 0.68); } hold(S, 0, () => (dark ? ARM.staff(S, P.metal, P.trim, P.trim, 'spear', 0.22) : ARM.sword(S, P.metal, P.trim, 0.22))); }
      if (st === 'xmas') { if (dark) HAT.elf(S, P.main, P.sub, P.trim, P.skin); else HAT.santa(S, 'head', P.sub, FUR, 0.98); scarf(P.sub); furRing(S, 0.15, 0.155); hold(S, [0.15, 0, 0.3], () => ARM.cane(S, P.sub, '#ffffff', 0.34, 0.06)); }
    },
    bishop(S, st, P, dark, h) {
      headBall(S, P.skin); hair(S, h, dark ? 'hime' : 'long');
      bell(S, 'body', P.main, 0.225, 0.1, 0.01, 0.42); S.add('body', G.ring(0.21, 0.018), P.trim, { p: [0, 0.035, 0], r: [Math.PI / 2, 0, 0] });
      S.both('body', (s) => S.add('body', G.lock([[s * 0.04, 0.42, 0.075], [s * 0.052, 0.3, 0.125], [s * 0.062, 0.13, 0.205], [s * 0.066, 0.06, 0.222]], { w: 0.03, t: 0.012, prof: () => 1 }), P.sub)); S.both('body', (s) => S.add('body', G.gem(), P.trim, { p: [s * 0.062, 0.12, 0.215], s: [0.018, 0.026, 0.01], r: [-0.3, 0, 0] }));
      arms(S, P.main, P.sub, P.skin, { w: 0.048, flare: 0.75 });
      if (st === 'royal') { HAT.mitre(S, P.main, P.trim, P.sub); capeBack(S, P.sub, null, 0.235, 0.03); hold(S, [0.06, 0, 0.06], () => ARM.staff(S, P.trim, P.trim, P.glow, 'orb')); }
      if (st === 'samurai') { HAT.straw(S, dark ? '#8a5a3a' : '#f0d79a', P.sub); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; S.add('body', G.ball(7, 5), P.dark, { p: [Math.sin(a) * 0.115, 0.37 - Math.cos(a) * 0.035, Math.cos(a) * 0.105 + 0.012], s: 0.026 }); } hold(S, [0.06, 0, 0.06], () => ARM.staff(S, P.dark, P.trim, P.glow, 'ring')); }
      if (st === 'magic') { HAT.witch(S, P.cape, P.trim, P.glow, 0.95); S.group([0.2, 0.24, 0.12], [-0.5, 0.2, 0]); S.add('body', G.box(0.16, 0.035, 0.12), P.sub); S.add('body', G.box(0.145, 0.026, 0.124), '#fffdf2', { p: [0.006, 0, 0.003] }); S.add('body', G.star(5, 0.036, 0.45), P.trim, { p: [0, 0.02, 0], r: [-1.57, 0, 0] }); S.end(); hold(S, [0.06, 0, 0.06], () => ARM.staff(S, dark ? P.metal : '#a86a3c', P.trim, P.glow, 'crescent')); }
      if (st === 'cyber') { S.add('head', G.lathe([[0, 0], [0.255, 0], [0.27, 0.09], [0.2, 0.23], [0.06, 0.34], [0, 0.35]], 20), P.main, { p: [0, HY + 0.06, -0.025], r: [-0.14, 0, 0] }); S.add('head', G.ring(0.262, 0.014), P.glow, { p: [0, HY + 0.085, -0.01], r: [Math.PI / 2 - 0.14, 0, 0], glow: 1 }); S.add('body', G.gem(), P.glow, { p: [0, 0.34, 0.11], s: [0.026, 0.04, 0.014], glow: 1 }); hold(S, [0.06, 0, 0.06], () => ARM.staff(S, P.dark, P.trim, P.glow, 'orb')); }
      if (st === 'divine') { if (dark) { HAT.horns(S, P.trim, 1.15, P.main); wings(S, 'bat', P.sub, P.trim, 0.85); } else { HAT.halo(S, P.glow); HAT.tiara(S, P.trim, P.glow); wings(S, 'angel', P.main, P.sub, 0.95); } hold(S, [0.06, 0, 0.06], () => ARM.staff(S, dark ? P.metal : P.trim, dark ? P.metal : P.trim, dark ? P.metal : P.glow, dark ? 'scythe' : 'cross')); }
      if (st === 'xmas') { HAT.tree(S, dark ? '#2f8f57' : '#eef8ff', dark ? '#ffffff' : '#bfe0f2', dark ? ['#e8364a', '#ffc93c'] : ['#e8364a', '#ffc93c', '#3aa968'], '#ffd23c'); furRing(S, 0.213, 0.04); hold(S, [0.06, 0, 0.06], () => ARM.staff(S, dark ? '#6b4630' : P.trim, P.trim, dark ? '#e8364a' : '#8fdcff', dark ? 'bauble' : 'flake')); }
    },
    rook(S, st, P, dark, h) {
      headBall(S, P.skin); hair(S, h, 'fringe');
      S.both('body', (s) => { S.add('body', G.cyl(0.075, 0.09, 0.15, 12), P.metal, { p: [s * 0.1, 0.09, 0] }); S.add('body', G.ball(12, 8), P.dark, { p: [s * 0.1, 0.035, 0.03], s: [0.08, 0.045, 0.105] }); });
      S.add('body', G.lathe([[0, 0], [0.17, 0], [0.2, 0.06], [0.215, 0.17], [0.16, 0.27], [0, 0.29]]), P.main, { p: [0, 0.14, 0], s: [1, 1, 0.84] }); S.add('body', G.cyl(0.195, 0.2, 0.045, 20), P.sub, { p: [0, 0.2, 0], s: [1, 1, 0.86] }); S.add('body', G.gem(), P.trim, { p: [0, 0.32, 0.17], s: [0.05, 0.05, 0.022] });
      arms(S, P.metal, P.trim, P.dark, { w: 0.055, sh: 0.17 });
      S.both('body', (s) => { S.add('body', G.dome(), P.main, { p: [s * 0.195, 0.365, 0], s: [0.105, 0.095, 0.105], r: [0, 0, -s * 0.4] }); S.add('body', G.ring(0.1, 0.014), P.trim, { p: [s * 0.195, 0.365, 0], r: [Math.PI / 2, -s * 0.4, 0] }); });
      if (st === 'royal') { HAT.helm(S, P.metal, P.trim, null, true); shield(S, 'tower', P.sub, P.trim, P.glow); hold(S, 0, () => ARM.hammer(S, P.dark, P.metal, P.trim)); }
      if (st === 'samurai') { HAT.kabuto(S, 'head', P.dark, P.sub, P.trim, 0.8); shield(S, 'plate', P.main, P.sub, P.trim); hold(S, 0, () => ARM.hammer(S, P.dark, P.metal, P.trim)); }
      if (st === 'magic') { HAT.helm(S, P.main, P.trim, null, true); shield(S, 'round', P.sub, P.main, P.trim, 0.4); hold(S, 0, () => ARM.hammer(S, dark ? P.metal : '#a86a3c', P.sub, P.trim)); }
      if (st === 'cyber') { HAT.helm(S, P.main, P.dark, null, true); S.add('head', G.ring(0.216, 0.012), P.glow, { p: [0, HY + 0.23, 0], r: [Math.PI / 2, 0, 0], glow: 1 }); shield(S, 'hex', P.dark, P.trim, P.glow, 1); hold(S, 0, () => ARM.hammer(S, P.dark, P.metal, P.glow, 1)); }
      if (st === 'divine') { HAT.helm(S, P.metal, P.trim, null, true); if (dark) { HAT.horns(S, P.trim, 1.0, P.main); wings(S, 'bat', P.sub, P.trim, 0.8); } else { HAT.halo(S, P.glow, 0.17); wings(S, 'angel', P.main, P.sub, 0.85); } shield(S, 'tower', dark ? P.sub : '#fffdf5', P.trim, P.glow, 0.8); hold(S, 0, () => ARM.hammer(S, P.dark, P.metal, P.trim)); }
      if (st === 'xmas') { HAT.nut(S, dark ? '#25855a' : P.sub, P.trim, '#ffffff'); shield(S, 'wreath', dark ? '#fff3dc' : P.sub, P.trim, '#e8364a'); hold(S, 0, () => ARM.gift(S, '#e8364a', dark ? '#e8364a' : '#3aa968', P.trim)); }
    },
    queen(S, st, P, dark, h) {
      const kimono = st === 'samurai';
      headBall(S, P.skin); hair(S, h, st === 'royal' || st === 'divine' ? 'long' : kimono ? 'hime' : st === 'cyber' ? 'pony' : st === 'xmas' ? (dark ? 'pony' : 'long') : 'twin');
      if (kimono) { bell(S, 'body', P.main, 0.21, 0.095, 0.0, 0.3); S.add('body', G.lock([[0.03, 0.27, 0.1], [0.05, 0.12, 0.165], [0.09, 0.02, 0.205]], { w: 0.05, t: 0.012, prof: (t) => 0.5 + t * 0.9 }), P.sub); S.add('body', G.cyl(0.108, 0.112, 0.085, 18), P.trim, { p: [0, 0.29, 0], s: [1, 1, 0.88] }); HAT.bow(S, P.sub, [0, 0.3, -0.12]); }
      else {
        bell(S, 'body', P.main, 0.29, 0.075, 0.0, 0.3); bell(S, 'body', P.sub, 0.235, 0.078, 0.09, 0.302); S.add('body', G.ring(0.283, 0.016), P.trim, { p: [0, 0.02, 0], r: [Math.PI / 2, 0, 0] });
        for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; S.add('body', G.ball(7, 5), P.trim, { p: [Math.sin(a) * 0.23, 0.095, Math.cos(a) * 0.23], s: 0.02 }); }
      }
      S.add('body', G.lathe([[0, 0], [0.078, 0], [0.108, 0.075], [0.098, 0.115], [0.07, 0.15], [0, 0.16]]), kimono ? P.main : P.main, { p: [0, 0.285, 0], s: [1, 1, 0.86] }); if (!kimono) S.add('body', G.cyl(0.083, 0.086, 0.026, 16), P.trim, { p: [0, 0.297, 0], s: [1, 1, 0.9] }); S.add('body', G.gem(), P.glow, { p: [0, 0.37, 0.098], s: [0.022, 0.03, 0.012], glow: 0.6 });
      arms(S, kimono ? P.main : P.skin, kimono ? P.sub : P.main, P.skin, { w: kimono ? 0.05 : 0.032, sh: 0.11, flare: kimono ? 0.9 : 0.15 });
      if (st === 'royal') { HAT.tiara(S, P.trim, P.glow); capeBack(S, P.cape, P.trim, 0.27, 0.03); hold(S, [0.06, 0, 0.1], () => ARM.staff(S, P.trim, P.trim, P.glow, 'star')); }
      if (kimono) { HAT.buns(S, h, P.trim); hold(S, [0.06, 0, 0.1], () => ARM.staff(S, P.dark, P.trim, P.metal, 'blade')); }
      if (st === 'magic') { HAT.witch(S, P.cape, P.sub, P.trim, 1.08); hold(S, [0.06, 0, 0.1], () => ARM.staff(S, P.trim, P.trim, P.glow, 'star')); }
      if (st === 'cyber') { HAT.visor(S, P.dark, P.glow); HAT.tiara(S, P.trim, P.glow); hold(S, [0.06, 0, 0.14], () => ARM.sword(S, P.glow, P.dark, 0.46, 0.026, 1)); }
      if (st === 'divine') { HAT.tiara(S, P.trim, P.glow); if (dark) { HAT.horns(S, P.trim, 1.2, P.main); wings(S, 'bat', P.sub, P.trim, 1.08); } else { HAT.halo(S, P.glow); wings(S, 'angel', P.main, P.sub, 1.2); } hold(S, [0.06, 0, 0.1], () => ARM.staff(S, dark ? P.metal : P.trim, P.trim, dark ? P.metal : P.glow, dark ? 'scythe' : 'star')); }
      if (st === 'xmas') { capeBack(S, P.cape, null, 0.27, 0.03); furRing(S, 0.283, 0.03, 0, 1, 0.04); S.add('body', G.ring(0.1, 0.04), FUR, { p: [0, 0.4, -0.01], r: [Math.PI / 2, 0, 0] }); HAT.tiara(S, P.trim, dark ? '#e8364a' : '#8fdcff'); if (dark) { HAT.holly(S, 'head', [-0.17, HY + 0.19, 0.12], 1.5); HAT.holly(S, 'head', [0.17, HY + 0.19, 0.12], 1.5); } else flake(S, 'head', '#d9f3ff', [0, HY + 0.34, 0.115], 0.12, 0.6, [-0.2, 0, 0]); hold(S, [0.06, 0, 0.1], () => ARM.staff(S, dark ? '#e8364a' : '#ffffff', P.trim, dark ? '#ffc93c' : '#8fdcff', dark ? 'star' : 'flake')); }
    },
    king(S, st, P, dark, h) {
      headBall(S, P.skin); hair(S, h, 'swept');
      capeBack(S, P.cape, st === 'royal' ? '#ffffff' : P.trim, 0.285, 0.0);
      bell(S, 'body', P.main, 0.2, 0.108, 0.01, 0.42); S.add('body', G.ring(0.19, 0.016), P.trim, { p: [0, 0.03, 0], r: [Math.PI / 2, 0, 0] });
      S.add('body', G.lock([[0, 0.41, 0.075], [0, 0.28, 0.115], [0, 0.1, 0.18], [0, 0.035, 0.198]], { w: 0.04, t: 0.012, prof: () => 1 }), P.sub); S.add('body', G.cyl(0.126, 0.132, 0.034, 20), P.trim, { p: [0, 0.27, 0], s: [1, 1, 0.98] });
      arms(S, P.main, P.trim, P.skin, { w: 0.048 });
      S.both('body', (s) => S.add('body', G.dome(), P.trim, { p: [s * 0.14, 0.375, -0.005], s: [0.075, 0.055, 0.075], r: [0, 0, -s * 0.35] }));
      if (st === 'royal') { HAT.crown(S, 'hat', P.trim, dark ? '#ff4d5e' : '#3fa0ff', 6, 0.12); for (let i = 0; i < 11; i++) { const a = -2.6 + (i / 10) * 5.2; S.add('body', G.ball(9, 6), dark ? '#e9dfe6' : '#ffffff', { p: [Math.sin(a + Math.PI) * 0.125, 0.41, Math.cos(a + Math.PI) * 0.115 - 0.005], s: 0.045 }); } hold(S, [0.12, 0, 0.34], () => ARM.sword(S, P.metal, P.trim, 0.42, 0.042)); }
      if (st === 'samurai') { HAT.kabuto(S, 'hat', P.main, P.sub, P.trim, 1.15); hold(S, [0.2, 0, 0.36], () => ARM.katana(S, P.metal, P.trim, 0.56)); }
      if (st === 'magic') { HAT.crown(S, 'hat', P.trim, P.glow, 5, 0.15, 0.16); S.add('hat', G.star(5, 0.07, 0.45, 0.025), P.glow, { p: [0, HY + 0.33, 0.17], glow: 0.7 }); hold(S, [0.05, 0, 0.1], () => ARM.staff(S, P.trim, P.trim, P.glow, 'star', 0.5)); }
      if (st === 'cyber') { HAT.phones(S, P.dark, P.glow); S.add('hat', G.ring(0.19, 0.016), P.glow, { p: [0, HY + 0.27, 0], r: [Math.PI / 2, 0, 0], glow: 1 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; S.add('hat', G.gem(), P.glow, { p: [Math.sin(a) * 0.19, HY + 0.35, Math.cos(a) * 0.19], s: [0.026, 0.075, 0.026], glow: 1 }); } hold(S, [0.12, 0, 0.34], () => ARM.sword(S, P.glow, P.dark, 0.5, 0.034, 1)); }
      if (st === 'divine') { HAT.crown(S, 'hat', P.trim, P.glow, 6, 0.14); if (dark) { HAT.horns(S, P.trim, 1.35, P.main); wings(S, 'bat', P.sub, P.trim, 1.15); } else { S.add('head', G.ring(0.3, 0.016), P.glow, { p: [0, HY + 0.12, -0.2], glow: 1 }); wings(S, 'angel', P.main, P.sub, 1.28); } hold(S, [0.12, 0, 0.34], () => ARM.sword(S, dark ? P.trim : P.metal, P.trim, 0.44, 0.042, dark ? 0.5 : 0.2)); }
      if (st === 'xmas') { if (dark) { HAT.crown(S, 'hat', P.trim, '#e8364a', 6, 0.12); HAT.antlers(S, 'hat', '#8a5c3a', 1.0, [0, HY + 0.2, -0.02]); HAT.holly(S, 'hat', [0, HY + 0.29, 0.185], 1.4); } else { HAT.santa(S, 'hat', P.sub, FUR, 1.02); HAT.crown(S, 'hat', P.trim, '#ff4d5e', 7, 0.1, 0.205); beard(S, '#ffffff', 1.15); } furRing(S, 0.192, 0.035); furRing(S, 0.272, 0.03, -0.075, 0.72, 0.036); belt(S, 0.135, 0.27, 1.1, P.trim); for (let i = 0; i < 11; i++) { const a = -2.6 + (i / 10) * 5.2; S.add('body', G.ball(9, 6), FUR, { p: [Math.sin(a + Math.PI) * 0.128, 0.41, Math.cos(a + Math.PI) * 0.118 - 0.005], s: 0.048 }); } hold(S, [0.12, 0, 0.2], () => ARM.cane(S, '#e8364a', '#ffffff', 0.62, 0.095)); }
    },
    knight(S, st, P, dark, h) {
      mount(S, st, P, dark);
      // kỵ sĩ (thu nhỏ, ngồi trên lưng ngựa)
      S.group([0, 0.27, -0.09], [0, 0, 0], 0.76); S.rider = true;
      headBall(S, P.skin); hair(S, h, st === 'magic' ? 'pony' : ['royal', 'samurai', 'xmas'].includes(st) ? 'fringe' : 'short');
      S.both('body', (s) => { S.add('body', G.lock([[s * 0.05, 0.16, 0.02], [s * 0.16, 0.13, 0.09], [s * 0.19, -0.02, 0.08]], { w: 0.055, t: 0.055, prof: () => 1 }), P.metal); S.add('body', G.ball(9, 6), P.dark, { p: [s * 0.19, -0.04, 0.11], s: [0.048, 0.042, 0.075] }); });
      S.add('body', G.lathe([[0, 0], [0.13, 0], [0.135, 0.1], [0.11, 0.2], [0, 0.25]]), P.main, { p: [0, 0.16, 0], s: [1, 1, 0.86] }); S.add('body', G.cyl(0.132, 0.136, 0.034, 18), P.trim, { p: [0, 0.2, 0], s: [1, 1, 0.88] });
      arms(S, P.main, P.trim, P.skin, { w: 0.044 });
      if (st === 'royal') { HAT.helm(S, P.metal, P.trim, P.cape); hold(S, [0.55, 0, 0.12], () => ARM.staff(S, P.dark, P.cape, P.metal, 'spear', 0.5)); }
      if (st === 'samurai') { HAT.kabuto(S, 'head', P.sub, P.main, P.trim, 0.75); hold(S, [0.55, 0, 0.12], () => ARM.staff(S, P.dark, P.trim, P.metal, 'blade', 0.46)); }
      if (st === 'magic') { HAT.bow(S, P.trim, [0, HY + 0.2, -0.19]); hold(S, [0.5, 0, 0.12], () => ARM.staff(S, dark ? P.metal : '#a86a3c', P.trim, P.glow, 'star', 0.4)); }
      if (st === 'cyber') { HAT.ears(S, P.dark, P.glow); HAT.phones(S, P.dark, P.glow); hold(S, [0.55, 0, 0.12], () => ARM.sword(S, P.glow, P.dark, 0.5, 0.026, 1)); }
      if (st === 'divine') { if (dark) HAT.horns(S, P.trim, 0.95, P.main); else HAT.halo(S, P.glow, 0.14); hold(S, [0.55, 0, 0.12], () => ARM.staff(S, dark ? P.metal : P.trim, P.trim, dark ? P.trim : P.metal, 'spear', 0.5)); }
      if (st === 'xmas') { if (dark) HAT.elf(S, P.main, P.sub, P.trim, P.skin); else HAT.santa(S, 'head', P.sub, FUR, 0.98); hold(S, [0.55, 0, 0.12], () => ARM.spear(S, '#e8364a', '#ffffff', P.trim)); }
      S.end();
    },
    // Ông già Noel cưỡi tuần lộc: chỉ xuất hiện trong màn mở trận của bàn Giáng sinh
    santa(S, st, P) {
      const red = '#dc2f3e', gold = '#ffc93c'; mount(S, 'xmas', Object.assign({}, P, { cape: '#a81f2d', sub: red }), false, true);
      S.group([0, 0.27, -0.09], [0, 0, 0], 0.76); headBall(S, P.skin); hair(S, '#f4f4fa', 'fringe'); beard(S, '#ffffff', 1.7); HAT.santa(S, 'head', red, FUR, 1.05); HAT.holly(S, 'head', [-0.12, HY + 0.13, 0.255], 1.2);
      S.both('body', (s) => { S.add('body', G.lock([[s * 0.06, 0.15, 0.02], [s * 0.19, 0.12, 0.1], [s * 0.21, -0.05, 0.09]], { w: 0.072, t: 0.072, prof: () => 1 }), red); S.add('body', G.ball(9, 6), FUR, { p: [s * 0.21, -0.035, 0.09], s: [0.075, 0.032, 0.075] }); S.add('body', G.ball(9, 6), '#2b2024', { p: [s * 0.21, -0.085, 0.12], s: [0.062, 0.05, 0.095] }); });
      S.add('body', G.lathe([[0, 0], [0.17, 0], [0.205, 0.08], [0.195, 0.17], [0.13, 0.27], [0, 0.31]]), red, { p: [0, 0.12, 0], s: [1, 1, 0.94] }); furRing(S, 0.178, 0.13, 0, 0.94, 0.036); S.add('body', G.box(0.05, 0.2, 0.03), FUR, { p: [0, 0.31, 0.165], r: [-0.3, 0, 0] }); belt(S, 0.205, 0.215, 1.35, gold); arms(S, red, FUR, '#ffffff', { w: 0.062, sh: 0.14 });
      hold(S, [0, 0, 0.1], () => { S.add('arm', G.cyl(0.013, 0.013, 0.12, 8), '#7a5030', { p: [0, 0.03, 0] }); S.add('arm', G.lathe([[0, 0], [0.085, 0], [0.09, 0.015], [0.058, 0.06], [0.045, 0.12], [0, 0.135]]), gold, { p: [0, 0.08, 0], glow: 0.25 }); S.add('arm', G.ball(7, 5), '#a8722a', { p: [0, 0.075, 0], s: 0.026 }); }); S.end();
    },
  };
  const SCALE = { santa: 2.1, pawn: 0.86, knight: 0.98, bishop: 1.0, rook: 1.0, queen: 1.08, king: 1.14 };

  // ---------- Đế và ký hiệu ----------
  function pedestal(S, P, big) {
    const r = big ? 0.4 : 0.365;
    S.add('base', G.cyl(r * 0.94, r, 0.05, 30), P.rim, { p: [0, 0.025, 0] }); S.add('base', G.cyl(r * 0.82, r * 0.9, 0.035, 30), P.base, { p: [0, 0.062, 0] });
  }

  const cache = {}, GEO = {};
  HV.faceGeo = () => GEO.face || (GEO.face = new T.SphereGeometry(HR * 1.012, 18, 14, Math.PI / 2 - 0.95, 1.9, 1.0, 1.5));
  function geos(style, team, kind) {
    const key = style.id + team + kind;
    if (cache[key]) return cache[key];
    const S = new Sculpt(), P = style[team], i = kind === 'santa' ? 5 : HV.KINDS.indexOf(kind) - 1, armPivot = kind === 'rook' ? 0.17 : kind === 'queen' ? 0.11 : 0.125;
    BODY[kind](S, style.id, P, team === 'd', P.hair[i]);
    const g = S.build(), B = new Sculpt(); pedestal(B, P, kind === 'king'); g.base = B.build().base;
    g.pivot = armPivot;
    return (cache[key] = g);
  }

  let toon, ink;
  HV.mats = () => { if (!toon) { toon = toonMat(); ink = inkMat(0.0085); } return { toon, ink }; };

  /* Một quân cờ: nhóm gốc > bệ + thân (nhún) > đầu, tay, mũ */
  class Hero {
    constructor(style, team, kind) {
      const { toon, ink } = HV.mats(), g = geos(style, team, kind), k = SCALE[kind];
      this.style = style; this.team = team; this.kind = kind; this.k = k;
      this.root = new T.Group(); this.root.userData.hero = this;
      this.body = new T.Group(); this.body.position.y = 0.075; this.body.scale.setScalar(k);
      const mesh = (geo, p, shadow) => { const m = new T.Mesh(geo, toon); m.castShadow = shadow !== false; const o = new T.Mesh(geo, ink); m.add(o); m.userData.ink = o; p.add(m); return m; };
      this.base = mesh(g.base, this.root); this.torso = mesh(g.body, this.body);
      const rider = kind === 'knight' || kind === 'santa';
      this.neck = new T.Group(); this.armG = new T.Group(); this.body.add(this.neck, this.armG);
      const pv = rider ? [0, 0.27 + 0.45 * 0.76, -0.09] : [0, 0.45, 0];
      this.neck.position.set(...pv);
      const hp = new T.Group(); hp.position.set(-pv[0], -pv[1], -pv[2]); this.neck.add(hp);
      this.head = mesh(g.head, hp); if (g.hat) this.hat = mesh(g.hat, hp);
      this.faceMesh = new T.Mesh(HV.faceGeo(), HV.face(style, team, kind, 'normal'));
      if (rider) { this.faceMesh.scale.set(0.76, 0.76 * 0.95, 0.76 * 0.97); this.faceMesh.position.set(0, 0.27 + HY * 0.76, -0.09); } else { this.faceMesh.scale.set(1, 0.95, 0.97); this.faceMesh.position.set(0, HY, 0); }
      this.faceMesh.renderOrder = 1; hp.add(this.faceMesh);
      // cánh tay cầm vũ khí: hình học đã tính từ khớp vai
      const am = mesh(g.arm, this.armG); this.arm = am;
      if (rider) this.armG.position.set(-g.pivot * 0.76, 0.27 + 0.385 * 0.76, -0.09), am.position.set(0, -0.27, 0.09); else this.armG.position.set(-g.pivot, 0.385, 0);
      if (g.legF) { this.legF = mesh(g.legF, this.body); this.legB = mesh(g.legB, this.body); this.legF.position.set(0, 0.24, 0.12); this.legB.position.set(0, 0.24, -0.18); }
      this.root.add(this.body); this.g = g; this.ex = 'normal'; this.seed = Math.random() * 10; this.facing = team === 'l' ? Math.PI : 0; this.root.rotation.y = this.facing;
    }
    face(ex) { if (this.ex === ex) return; this.ex = ex; this.faceMesh.material = HV.face(this.style, this.team, this.kind, ex); }
    ink(on) { this.root.traverse((o) => { if (o.userData.ink) o.userData.ink.visible = on; }); }
    get h() { return { pawn: 0.88, knight: 1.12, bishop: 1.12, rook: 1.12, queen: 1.18, king: 1.32 }[this.kind]; }
  }
  HV.Hero = Hero;
})();
