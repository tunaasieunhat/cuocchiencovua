/* Gương mặt anime vẽ bằng canvas: mỗi phe, mỗi vai có màu mắt riêng và 6 biểu cảm. */
(function () {
  const T = THREE, cache = {};
  function mix(hex, k) { const c = new T.Color(hex); k > 0 ? c.lerp(new T.Color('#fff'), k) : c.lerp(new T.Color('#0b0820'), -k); return '#' + c.getHexString(); }

  function eye(c, x, y, s, col, kind, ex) {        // s = -1 mắt trái ảnh, 1 mắt phải ảnh
    const w = kind === 'rook' ? 23 : 26, h = ex === 'angry' ? 27 : kind === 'rook' ? 27 : 34;
    c.save(); c.translate(x, y);
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#2a1626';
    if (ex === 'blink') { c.lineWidth = 7; c.beginPath(); c.moveTo(-w, 4); c.quadraticCurveTo(0, 22, w, 4); c.stroke(); c.restore(); return; }
    if (ex === 'happy') { c.lineWidth = 8; c.beginPath(); c.moveTo(-w, 14); c.quadraticCurveTo(0, -26, w, 14); c.stroke(); c.restore(); return; }
    if (ex === 'hurt') { c.lineWidth = 9; c.beginPath(); c.moveTo(-s * -20, -16); c.lineTo(s * -14, 2); c.lineTo(-s * -20, 20); c.stroke(); c.restore(); return; }
    c.beginPath(); c.ellipse(0, 2, w, h, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.save(); c.clip();
    const k = ex === 'scare' ? 0.52 : 1, g = c.createLinearGradient(0, -h, 0, h);
    g.addColorStop(0, mix(col, -0.62)); g.addColorStop(0.5, col); g.addColorStop(1, mix(col, 0.55));
    c.beginPath(); c.ellipse(-s * 2, 4, w * 0.86 * k, h * 0.95 * k, 0, 0, 7); c.fillStyle = g; c.fill();
    c.beginPath(); c.ellipse(-s * 2, 2, w * 0.36 * k, h * 0.46 * k, 0, 0, 7); c.fillStyle = mix(col, -0.85); c.fill();
    c.fillStyle = 'rgba(30,10,40,.28)'; c.fillRect(-40, -h, 80, 13);
    c.restore();
    c.fillStyle = '#fff';
    c.beginPath(); c.ellipse(-8, -10, 9 * k + 1, 11 * k + 1, 0.3, 0, 7); c.fill();
    c.beginPath(); c.ellipse(9, 14, 5, 6, 0, 0, 7); c.fill();
    // mí và lông mi
    c.lineWidth = 9; c.beginPath();
    if (ex === 'angry') { c.moveTo(s * (w + 3), -h * 0.62); c.quadraticCurveTo(0, -h * 0.86, -s * (w + 1), -h * 0.1); }
    else { c.moveTo(-w - 2, -h * 0.28); c.quadraticCurveTo(0, -h * 1.36, w + 2, -h * 0.28); }
    c.stroke();
    if (ex !== 'angry') {
      c.lineWidth = 6; c.beginPath(); c.moveTo(s * (w - 1), -h * 0.36); c.lineTo(s * (w + 10), -h * 0.62); c.stroke();
      if (kind === 'queen') { c.beginPath(); c.moveTo(s * (w - 7), -h * 0.62); c.lineTo(s * (w + 5), -h * 0.98); c.moveTo(s * (w - 1), -2); c.lineTo(s * (w + 11), -7); c.stroke(); }
    }
    c.lineWidth = 3; c.beginPath(); c.moveTo(-w * 0.5, h + 1); c.quadraticCurveTo(0, h + 6, w * 0.5, h + 1); c.stroke();
    c.restore();
  }

  function draw(o) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const c = cv.getContext('2d'), ex = o.ex, y = 116, dx = 54;
    c.fillStyle = 'rgba(255,110,130,.34)';
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(128 + s * 74, y + 46, 20, 11, 0, 0, 7); c.fill(); }
    eye(c, 128 - dx, y, -1, o.eye, o.kind, ex); eye(c, 128 + dx, y, 1, o.eye, o.kind, ex);
    // lông mày
    c.strokeStyle = mix(o.hair, -0.42); c.lineCap = 'round'; c.lineWidth = o.kind === 'rook' ? 11 : o.kind === 'queen' ? 5 : 7;
    for (const s of [-1, 1]) {
      const a = { angry: 15, scare: -13, hurt: -9 }[ex] || (o.kind === 'rook' ? 5 : 0), by = y - (ex === 'angry' ? 37 : 53);
      c.beginPath(); c.moveTo(128 + s * (dx - 22), by + a); c.quadraticCurveTo(128 + s * dx, by - 8, 128 + s * (dx + 24), by - a * 0.6 + 3); c.stroke();
    }
    // miệng
    c.strokeStyle = '#7a2b35'; c.fillStyle = '#c2414f'; c.lineWidth = 5; c.beginPath();
    const my = y + 66;
    if (ex === 'happy') { c.moveTo(108, my - 4); c.quadraticCurveTo(128, my + 28, 148, my - 4); c.closePath(); c.fill(); c.stroke(); }
    else if (ex === 'angry') { c.moveTo(110, my + 8); c.quadraticCurveTo(128, my - 14, 146, my + 8); c.lineTo(140, my + 12); c.lineTo(116, my + 12); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.stroke(); }
    else if (ex === 'scare') { c.moveTo(108, my + 4); for (let i = 1; i <= 4; i++) c.lineTo(108 + i * 10, my + (i % 2 ? -5 : 5)); c.stroke(); }
    else if (ex === 'hurt') { c.ellipse(128, my + 4, 12, 15, 0, 0, 7); c.fill(); c.stroke(); }
    else if (o.kind === 'rook') { c.moveTo(114, my); c.lineTo(142, my); c.stroke(); }
    else if (o.kind === 'pawn') { c.moveTo(112, my - 3); c.quadraticCurveTo(128, my + 18, 144, my - 3); c.closePath(); c.fill(); c.stroke(); }
    else { if (o.kind === 'queen') c.strokeStyle = '#d43a5c'; c.moveTo(114, my - 2); c.quadraticCurveTo(128, my + 10, 144, my - 5); c.stroke(); }
    if (ex === 'scare') { c.fillStyle = '#8fd8ff'; c.strokeStyle = '#2f86c8'; c.lineWidth = 3; c.beginPath(); c.moveTo(222, 58); c.quadraticCurveTo(206, 88, 222, 92); c.quadraticCurveTo(238, 88, 222, 58); c.fill(); c.stroke(); }
    if (ex === 'angry') { c.strokeStyle = '#e0243c'; c.lineWidth = 5; for (const q of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(214 + q[0] * 4, 40 + q[1] * 13); c.quadraticCurveTo(214 + q[0] * 4, 40 + q[1] * 4, 214 + q[0] * 13, 40 + q[1] * 4); c.stroke(); } }
    if (o.kind === 'rook' && ex !== 'happy') { c.strokeStyle = 'rgba(190,80,70,.75)'; c.lineWidth = 4; c.beginPath(); c.moveTo(196, y + 24); c.lineTo(216, y + 44); c.moveTo(212, y + 26); c.lineTo(202, y + 42); c.stroke(); }
    return cv;
  }

  HV.face = function (style, team, kind, ex) {
    const key = [style.id, team, kind, ex].join('|');
    if (cache[key]) return cache[key];
    const p = style[team], i = kind === 'santa' ? 5 : HV.KINDS.indexOf(kind) - 1;
    const t = new T.CanvasTexture(draw({ eye: p.eye[i], hair: p.hair[i], kind, ex }));
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return (cache[key] = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  };
})();
