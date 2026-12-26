// Build Your City — procedural pixel-art textures (16px tiles, warm classic palette)
(function () {
  const BYC = (window.BYC = window.BYC || {});

  BYC.TILE = 16;
  const P = (BYC.PAL = {
    grass: '#5a9e4b', grassDark: '#4c8a40', grassLight: '#6fb35a', grassFlower: '#f2e27a',
    road: '#5b5560', roadDark: '#4d4852', roadLight: '#68626d', line: '#e8c547',
    walk: '#9b9488', walkDark: '#7f786d',
    wall: '#f2d0a4', wallShade: '#d9b183', door: '#6b4a2b',
    win: '#3b6aa0', winHi: '#8fc1e8', lit: '#ffd76a', litHi: '#fff3b0',
    roofs: [['#c8553d', '#e07a5c', '#933b2b'], ['#d9824a', '#eea36a', '#a65e30'],
            ['#7d6aa8', '#9d8bc6', '#584a7c'], ['#4f7fb8', '#74a0d2', '#375b87']],
    tree: '#3f7d3a', treeHi: '#6fb35a', treeDark: '#2f5e2c', trunk: '#6b4a2b',
    water: '#3b7dd8', waterDark: '#2f66b5', waterLight: '#6fa6ea',
    iron: ['#9c5a3c', '#c27c4e', '#6e3b27'], stone: ['#8d8a86', '#b9b5ad', '#6a6763'],
    shadow: 'rgba(20,16,30,0.28)', ink: '#2a2433',
    cars: ['#e04f3f', '#3f7fd9', '#f2c14e', '#efeadf', '#5fb36a', '#a067c4'],
  });

  BYC.rng = function (seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  function px(ctx, x, y, col, w, h) { ctx.fillStyle = col; ctx.fillRect(x, y, w || 1, h || 1); }
  function disc(ctx, cx, cy, r, col) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1) px(ctx, cx + x, cy + y, col);
  }

  // ---------- ground ----------
  BYC.drawGrassTile = function (ctx, ox, oy, r) {
    px(ctx, ox, oy, P.grass, 16, 16);
    for (let i = 0; i < 10; i++) px(ctx, ox + ((r() * 16) | 0), oy + ((r() * 16) | 0), P.grassDark);
    for (let i = 0; i < 5; i++) px(ctx, ox + ((r() * 16) | 0), oy + ((r() * 16) | 0), P.grassLight);
    if (r() < 0.06) px(ctx, ox + 2 + ((r() * 12) | 0), oy + 2 + ((r() * 12) | 0), P.grassFlower);
  };
  BYC.drawWaterTile = function (ctx, ox, oy, r, edges) {
    px(ctx, ox, oy, P.water, 16, 16);
    for (let i = 0; i < 6; i++) px(ctx, ox + ((r() * 14) | 0), oy + ((r() * 16) | 0), P.waterLight, 2, 1);
    for (let i = 0; i < 6; i++) px(ctx, ox + ((r() * 16) | 0), oy + ((r() * 16) | 0), P.waterDark);
    // sandy shoreline toward land: N E S W
    const sand = '#d9c79a', wet = '#6fa6ea';
    if (edges & 1) { px(ctx, ox, oy, sand, 16, 2); px(ctx, ox, oy + 2, wet, 16, 1); }
    if (edges & 2) { px(ctx, ox + 14, oy, sand, 2, 16); px(ctx, ox + 13, oy, wet, 1, 16); }
    if (edges & 4) { px(ctx, ox, oy + 14, sand, 16, 2); px(ctx, ox, oy + 13, wet, 16, 1); }
    if (edges & 8) { px(ctx, ox, oy, sand, 2, 16); px(ctx, ox + 2, oy, wet, 1, 16); }
  };
  BYC.drawDeposit = function (ctx, ox, oy, r, kind) {
    const c = kind === 1 ? P.iron : P.stone;
    for (let i = 0; i < 5; i++) {
      const x = ox + 2 + ((r() * 11) | 0), y = oy + 2 + ((r() * 11) | 0);
      px(ctx, x, y + 1, c[2], 3, 2); px(ctx, x, y, c[0], 3, 2); px(ctx, x, y, c[1]);
    }
  };

  // ---------- roads (mask N=1 E=2 S=4 W=8) ----------
  function drawRoad(ctx, mask, r, kind) {
    px(ctx, 0, 0, P.walk, 16, 16);
    for (let i = 0; i < 6; i++) px(ctx, (r() * 16) | 0, (r() * 16) | 0, P.walkDark);
    px(ctx, 2, 2, P.road, 12, 12);
    if (mask & 1) px(ctx, 2, 0, P.road, 12, 2);
    if (mask & 4) px(ctx, 2, 14, P.road, 12, 2);
    if (mask & 2) px(ctx, 14, 2, P.road, 2, 12);
    if (mask & 8) px(ctx, 0, 2, P.road, 2, 12);
    ctx.fillStyle = P.walkDark;
    if (!(mask & 1)) ctx.fillRect(2, 1, 12, 1);
    if (!(mask & 4)) ctx.fillRect(2, 14, 12, 1);
    if (!(mask & 8)) ctx.fillRect(1, 2, 1, 12);
    if (!(mask & 2)) ctx.fillRect(14, 2, 1, 12);
    for (let i = 0; i < 8; i++) px(ctx, 3 + ((r() * 10) | 0), 3 + ((r() * 10) | 0), r() < 0.5 ? P.roadDark : P.roadLight);
    const ns = (mask & 5) !== 0, ew = (mask & 10) !== 0;
    const count = [1, 2, 4, 8].filter((b) => mask & b).length;
    if (kind === 'rb') {
      disc(ctx, 8, 8, 4, '#e9e4d8');
      disc(ctx, 8, 8, 3, P.grass);
      px(ctx, 7, 6, P.grassLight, 2, 1); px(ctx, 8, 8, P.grassFlower);
      ctx.fillStyle = P.line;
      for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2; ctx.fillRect(8 + Math.round(Math.cos(t) * 6.5) - (Math.cos(t) > 0 ? 1 : 0), 8 + Math.round(Math.sin(t) * 6.5) - (Math.sin(t) > 0 ? 1 : 0), 1, 1); }
      return;
    }
    if (count <= 2 && ns && !ew) { px(ctx, 7, 1, P.line, 2, 4); px(ctx, 7, 9, P.line, 2, 4); }
    else if (count <= 2 && ew && !ns) { px(ctx, 1, 7, P.line, 4, 2); px(ctx, 9, 7, P.line, 4, 2); }
    else if (count >= 3) {
      ctx.fillStyle = '#e9e4d8';
      for (let k = 3; k < 13; k += 3) {
        if (mask & 1) ctx.fillRect(k, 0, 2, 2);
        if (mask & 4) ctx.fillRect(k, 14, 2, 2);
        if (mask & 8) ctx.fillRect(0, k, 2, 2);
        if (mask & 2) ctx.fillRect(14, k, 2, 2);
      }
    }
    if (kind === 'lamp') {
      // lamp post on a sidewalk corner that has no road arm
      const cx = !(mask & 8) ? 0 : 15, cy = !(mask & 1) ? 0 : 15;
      px(ctx, cx, cy, '#3a3540'); px(ctx, cx, cy, '#f2e6b0');
    }
  }

  // ---------- buildings ----------
  function baseShadow(ctx) { px(ctx, 3, 13, P.shadow, 13, 3); px(ctx, 14, 4, P.shadow, 2, 10); }
  function win(ctx, x, y, lit, w, h) {
    px(ctx, x, y, lit ? P.lit : P.win, w || 2, h || 2);
    px(ctx, x, y, lit ? P.litHi : P.winHi);
  }

  function drawHouse(ctx, v, lit) {
    const roof = P.roofs[v % 4];
    baseShadow(ctx);
    px(ctx, 2, 8, P.wall, 12, 6); px(ctx, 12, 8, P.wallShade, 2, 6); px(ctx, 2, 13, P.wallShade, 12, 1);
    px(ctx, 1, 2, roof[0], 14, 7); px(ctx, 1, 2, roof[1], 14, 1); px(ctx, 1, 5, roof[1], 14, 1);
    px(ctx, 1, 8, roof[2], 14, 1); px(ctx, 14, 2, roof[2], 1, 7);
    if (v >= 4) { px(ctx, 10, 0, '#7b6d63', 2, 3); px(ctx, 10, 0, '#9a8b80', 2, 1); }
    win(ctx, 3, 10, lit); win(ctx, 10, 10, lit);
    px(ctx, 7, 10, P.door, 2, 4); px(ctx, 8, 12, P.line);
  }

  function drawShop(ctx, v, lit, cafe) {
    const aw = cafe ? ['#6b4a2b', '#e8c547'] : v ? ['#3f9e6a', '#efeadf'] : ['#c8553d', '#efeadf'];
    baseShadow(ctx);
    px(ctx, 1, 3, '#cbb89c', 14, 6); px(ctx, 1, 3, '#ddd0b8', 14, 1); px(ctx, 14, 3, '#a8957a', 1, 6);
    px(ctx, 2, 8, P.wall, 12, 6); px(ctx, 12, 8, P.wallShade, 2, 6);
    for (let x = 1; x < 15; x++) px(ctx, x, 8, aw[(x >> 1) % 2], 1, 2);
    px(ctx, 1, 10, 'rgba(0,0,0,0.25)', 14, 1);
    px(ctx, 3, 11, lit ? P.lit : P.winHi, 6, 2); px(ctx, 3, 11, lit ? P.litHi : '#c9e4f5', 2, 1);
    px(ctx, 10, 11, P.door, 2, 3);
    // rooftop sign
    if (cafe) { px(ctx, 4, 4, '#e8c547', 8, 3); px(ctx, 6, 5, '#6b4a2b', 3, 1); px(ctx, 9, 5, '#6b4a2b'); }
    else { px(ctx, 5, 4, aw[0], 6, 2); px(ctx, 6, 4, '#efeadf', 4, 1); }
  }

  function drawFactory(ctx) {
    baseShadow(ctx);
    px(ctx, 1, 7, '#a39e96', 13, 7); px(ctx, 12, 7, '#87827b', 2, 7);
    for (let i = 0; i < 3; i++) {
      const x = 1 + i * 4;
      for (let k = 0; k < 4; k++) px(ctx, x + k, 3 + (3 - k), '#7b8a99', 1, k + 1);
      px(ctx, x + 3, 2, '#a7c3d9', 1, 5);
    }
    px(ctx, 12, 0, '#5d5560', 2, 7); px(ctx, 12, 0, '#c8553d', 2, 1);
    px(ctx, 3, 10, '#5b5560', 4, 4); for (let y = 10; y < 14; y += 2) px(ctx, 3, y, '#76707a', 4, 1);
    win(ctx, 9, 9, false);
  }

  function drawMine(ctx, kind) {
    const c = kind === 'iron' ? P.iron : P.stone;
    px(ctx, 0, 2, '#8a6d4c', 16, 13); px(ctx, 1, 3, '#9e8160', 14, 11);
    if (kind === 'iron') {
      // headframe
      px(ctx, 3, 2, '#5b3a22', 1, 9); px(ctx, 8, 2, '#5b3a22', 1, 9); px(ctx, 3, 2, '#5b3a22', 6, 1);
      px(ctx, 4, 4, '#5b3a22', 4, 1); px(ctx, 5, 1, '#3a3540', 2, 2);
      px(ctx, 4, 9, '#2a2433', 4, 3);
    } else {
      px(ctx, 2, 4, c[1], 9, 9); px(ctx, 3, 5, c[0], 7, 7); px(ctx, 4, 7, c[2], 5, 4); px(ctx, 5, 8, '#4d4a47', 3, 2);
    }
    // ore piles + cart
    px(ctx, 11, 9, c[2], 4, 3); px(ctx, 12, 8, c[0], 2, 2); px(ctx, 11, 10, c[1]);
    px(ctx, 10, 13, '#5b5560', 4, 2); px(ctx, 10, 12, c[0], 4, 1);
    px(ctx, 0, 14, P.shadow, 16, 2);
  }

  function drawPower(ctx) {
    baseShadow(ctx);
    px(ctx, 8, 6, '#b5b0a6', 7, 8); px(ctx, 13, 6, '#99948a', 2, 8); px(ctx, 8, 5, '#8a857c', 7, 1);
    win(ctx, 10, 9, false);
    // cooling tower
    px(ctx, 1, 3, '#d9d4c9', 6, 11); px(ctx, 2, 6, '#c5bfb2', 4, 4); px(ctx, 0, 12, '#c5bfb2', 8, 2);
    px(ctx, 1, 3, '#efeadf', 6, 1); px(ctx, 6, 3, '#a9a397', 1, 11);
    px(ctx, 12, 0, '#5d5560', 2, 5); px(ctx, 12, 0, '#efeadf', 2, 1);
  }

  function drawSolar(ctx) {
    px(ctx, 0, 0, '#8fbf6e', 16, 16);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      const x = 1 + c * 7, y = 1 + r * 5;
      px(ctx, x + 1, y + 1, P.shadow, 6, 4);
      px(ctx, x, y, '#2f4f8a', 6, 4); px(ctx, x, y, '#5b86c9', 6, 1);
      px(ctx, x + 2, y, '#24406f', 1, 4); px(ctx, x + 4, y, '#24406f', 1, 4);
    }
  }

  function drawFireStation(ctx, lit) {
    baseShadow(ctx);
    px(ctx, 1, 3, '#7a2e22', 14, 5); px(ctx, 1, 3, '#933b2b', 14, 1);
    px(ctx, 1, 8, '#b0412e', 14, 6); px(ctx, 13, 8, '#8f3424', 2, 6);
    for (let x = 2; x < 13; x += 2) px(ctx, x, 9, '#9a3828', 1, 1);
    px(ctx, 2, 9, '#d9d4c9', 6, 5); for (let y = 10; y < 14; y += 2) px(ctx, 2, y, '#a9a397', 6, 1);
    win(ctx, 10, 10, lit);
    px(ctx, 6, 1, '#e04f3f', 4, 2); px(ctx, 7, 1, '#ff9b8a', 1, 1);
  }

  function drawPark(ctx) {
    px(ctx, 0, 0, '#6fb35a', 16, 16);
    px(ctx, 7, 0, '#d9c79a', 2, 16); px(ctx, 0, 7, '#d9c79a', 16, 2);
    disc(ctx, 8, 8, 3, '#d9c79a'); disc(ctx, 8, 8, 2, P.waterLight); px(ctx, 8, 7, '#efeadf');
    [[3, 3], [12, 3], [3, 12], [12, 12]].forEach(([x, y]) => {
      px(ctx, x - 2, y + 1, P.shadow, 5, 2); disc(ctx, x, y, 2, P.tree); px(ctx, x - 1, y - 1, P.treeHi);
    });
    px(ctx, 11, 7, '#8a5a3a', 3, 1);
  }

  function drawRubble(ctx, r) {
    px(ctx, 1, 2, '#3a3036', 14, 12); px(ctx, 2, 3, '#4d4248', 12, 10);
    for (let i = 0; i < 14; i++) px(ctx, 2 + ((r() * 12) | 0), 3 + ((r() * 10) | 0), r() < 0.5 ? '#6a6763' : '#8d8a86', 2, 1);
    px(ctx, 3, 4, '#6b4a2b', 5, 1); px(ctx, 9, 9, '#6b4a2b', 1, 4);
  }

  function drawTree(ctx, v) {
    px(ctx, 4, 12, P.shadow, 10, 3);
    px(ctx, 7, 10, P.trunk, 2, 4);
    const cx = 8, cy = 7, rad = v ? 5 : 4;
    for (let y = -rad; y <= rad; y++)
      for (let x = -rad; x <= rad; x++) {
        if (x * x + y * y > rad * rad + 1) continue;
        let c = P.tree;
        if (x + y > rad - 1) c = P.treeDark;
        else if (x + y < -rad + 2) c = P.treeHi;
        px(ctx, cx + x, cy + y, c);
      }
    px(ctx, cx - 2, cy - 2, '#8fcf6e');
  }

  function drawFire(ctx, f) {
    const cols = ['#e04f3f', '#f28a3a', '#f2c14e', '#fff3b0'];
    const r = BYC.rng(10 + f);
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 7 - i; k++) {
        const x = 2 + ((r() * 12) | 0), h = 3 + ((r() * (9 - i * 2)) | 0);
        px(ctx, x, 14 - h - i, cols[i], 2, h);
      }
    }
  }

  // ---------- vehicles (facing east) ----------
  function drawCar(ctx, col) {
    px(ctx, 1, 1, 'rgba(20,16,30,0.35)', 9, 5);
    px(ctx, 0, 0, P.ink, 10, 5); px(ctx, 1, 1, col, 8, 3);
    px(ctx, 6, 1, '#2a3340', 2, 3); px(ctx, 2, 1, '#2a3340', 1, 3);
    px(ctx, 3, 1, 'rgba(255,255,255,0.25)', 3, 1);
    px(ctx, 9, 1, '#fff3b0'); px(ctx, 9, 3, '#fff3b0');
    px(ctx, 0, 1, '#ff4a3d'); px(ctx, 0, 3, '#ff4a3d');
  }
  function drawTruck(ctx, cargo, cab) {
    px(ctx, 0, 0, P.ink, 12, 5);
    px(ctx, 1, 1, cargo[0], 7, 3); px(ctx, 1, 1, cargo[1], 7, 1);
    px(ctx, 9, 1, cab, 2, 3); px(ctx, 10, 1, '#2a3340', 1, 3);
    px(ctx, 11, 1, '#fff3b0'); px(ctx, 11, 3, '#fff3b0'); px(ctx, 0, 1, '#ff4a3d'); px(ctx, 0, 3, '#ff4a3d');
  }
  function drawFireTruck(ctx) {
    px(ctx, 0, 0, P.ink, 12, 5); px(ctx, 1, 1, '#e04f3f', 10, 3);
    px(ctx, 1, 2, '#efeadf', 7, 1); px(ctx, 9, 1, '#2a3340', 1, 3);
    px(ctx, 5, 1, '#8fc1e8', 2, 1);
    px(ctx, 11, 1, '#fff3b0'); px(ctx, 11, 3, '#fff3b0');
  }

  // ---------- icons ----------
  function drawIcon(ctx, kind) {
    const c = '#f2d0a4';
    switch (kind) {
      case 'pan':
        px(ctx, 7, 2, c, 2, 12); px(ctx, 2, 7, c, 12, 2);
        px(ctx, 6, 3, c, 4, 1); px(ctx, 5, 4, c, 6, 1); px(ctx, 6, 12, c, 4, 1); px(ctx, 5, 11, c, 6, 1);
        px(ctx, 3, 6, c, 1, 4); px(ctx, 4, 5, c, 1, 6); px(ctx, 12, 6, c, 1, 4); px(ctx, 11, 5, c, 1, 6);
        break;
      case 'bulldoze':
        px(ctx, 2, 6, '#e8c547', 9, 5); px(ctx, 3, 3, '#e8c547', 5, 3); px(ctx, 4, 4, '#8fc1e8', 3, 2);
        px(ctx, 11, 5, '#9b9488', 3, 8); px(ctx, 10, 11, '#9b9488', 5, 2);
        px(ctx, 1, 11, P.ink, 10, 3); px(ctx, 2, 12, '#5b5560', 8, 1);
        break;
      case 'grid':
        ctx.fillStyle = c;
        for (let i = 1; i < 16; i += 5) { ctx.fillRect(i, 1, 1, 14); ctx.fillRect(1, i, 14, 1); }
        break;
      case 'car': ctx.translate(3, 5); drawCar(ctx, P.cars[0]); break;
      case 'undo': case 'redo': {
        if (kind === 'redo') { ctx.translate(16, 0); ctx.scale(-1, 1); }
        px(ctx, 5, 5, c, 7, 2); px(ctx, 11, 6, c, 2, 5); px(ctx, 6, 10, c, 6, 2);
        px(ctx, 2, 5, c, 1, 2); px(ctx, 3, 4, c, 1, 4); px(ctx, 4, 3, c, 1, 6);
        break;
      }
      case 'coin':
        disc(ctx, 8, 8, 6, '#a67c1e'); disc(ctx, 8, 7, 5, '#e8c547'); px(ctx, 7, 4, '#a67c1e', 2, 6); px(ctx, 5, 4, '#fff3b0', 2, 2);
        break;
      case 'bolt':
        px(ctx, 8, 1, '#f2c14e', 4, 2); px(ctx, 7, 3, '#f2c14e', 4, 2); px(ctx, 6, 5, '#f2c14e', 4, 2);
        px(ctx, 5, 7, '#f2c14e', 7, 2); px(ctx, 8, 9, '#f2c14e', 3, 2); px(ctx, 7, 11, '#f2c14e', 2, 2); px(ctx, 6, 13, '#f2c14e', 2, 2);
        break;
      case 'smile':
        disc(ctx, 8, 8, 6, '#f2c14e'); px(ctx, 5, 5, P.ink, 2, 2); px(ctx, 9, 5, P.ink, 2, 2);
        px(ctx, 4, 9, P.ink); px(ctx, 11, 9, P.ink); px(ctx, 5, 10, P.ink, 6, 1);
        break;
      case 'sun':
        disc(ctx, 8, 8, 4, '#f2c14e');
        [[8, 1], [8, 14], [1, 8], [14, 8], [3, 3], [12, 3], [3, 12], [12, 12]].forEach(([x, y]) => px(ctx, x, y, '#f2c14e', 1, 1));
        break;
      case 'moon':
        disc(ctx, 8, 8, 5, '#efeadf'); disc(ctx, 10, 6, 4, 'rgba(0,0,0,0)');
        ctx.clearRect(9, 2, 6, 8); px(ctx, 6, 6, '#c9c3b5'); px(ctx, 5, 10, '#c9c3b5', 2, 1);
        break;
      case 'report':
        px(ctx, 2, 2, '#efeadf', 12, 12); px(ctx, 4, 9, '#5fb36a', 2, 4); px(ctx, 7, 6, '#3f7fd9', 2, 7); px(ctx, 10, 4, '#e8c547', 2, 9);
        px(ctx, 3, 13, P.ink, 10, 1);
        break;
      case 'mayor':
        px(ctx, 1, 4, '#efeadf', 14, 2); px(ctx, 3, 2, '#efeadf', 10, 2); px(ctx, 6, 0, '#efeadf', 4, 2);
        for (let x = 2; x < 15; x += 3) px(ctx, x, 7, '#d9d4c9', 2, 6);
        px(ctx, 1, 13, '#efeadf', 14, 2);
        break;
      case 'light':
        px(ctx, 5, 0, P.ink, 6, 13); px(ctx, 7, 13, '#5b5560', 2, 3);
        disc(ctx, 8, 3, 1, '#e04f3f'); disc(ctx, 8, 6, 1, '#6a5a2a'); disc(ctx, 8, 10, 1, '#5fd36a');
        break;
      case 'sound': case 'mute':
        px(ctx, 2, 6, c, 3, 4); px(ctx, 5, 4, c, 2, 8); px(ctx, 7, 2, c, 1, 12);
        if (kind === 'sound') { px(ctx, 10, 5, c, 1, 6); px(ctx, 12, 3, c, 1, 10); }
        else { for (let i = 0; i < 5; i++) { px(ctx, 9 + i, 5 + i, '#e04f3f'); px(ctx, 13 - i, 5 + i, '#e04f3f'); } }
        break;
      case 'fireicon': drawFire(ctx, 1); break;
      case 'people':
        disc(ctx, 5, 5, 2, c); px(ctx, 3, 8, c, 5, 6); disc(ctx, 11, 5, 2, '#d9b183'); px(ctx, 9, 8, '#d9b183', 5, 6);
        break;
    }
  }

  BYC.makeTextures = function (scene) {
    function tex(key, w, h, fn) {
      if (scene.textures.exists(key)) scene.textures.remove(key);
      const c = scene.textures.createCanvas(key, w, h);
      const ctx = c.getContext();
      ctx.imageSmoothingEnabled = false;
      fn(ctx);
      c.refresh();
    }
    for (let m = 0; m < 16; m++) {
      tex('road' + m, 16, 16, (ctx) => drawRoad(ctx, m, BYC.rng(100 + m)));
      tex('roadL' + m, 16, 16, (ctx) => drawRoad(ctx, m, BYC.rng(100 + m), 'lamp'));
      tex('rb' + m, 16, 16, (ctx) => drawRoad(ctx, m, BYC.rng(100 + m), 'rb'));
    }
    for (let v = 0; v < 8; v++) {
      tex('house' + v, 16, 16, (ctx) => drawHouse(ctx, v, false));
      tex('house' + v + 'L', 16, 16, (ctx) => drawHouse(ctx, v, true));
    }
    for (let v = 0; v < 2; v++) {
      tex('shop' + v, 16, 16, (ctx) => drawShop(ctx, v, false));
      tex('shop' + v + 'L', 16, 16, (ctx) => drawShop(ctx, v, true));
    }
    tex('cafe0', 16, 16, (ctx) => drawShop(ctx, 0, false, true));
    tex('cafe0L', 16, 16, (ctx) => drawShop(ctx, 0, true, true));
    tex('factory0', 16, 16, drawFactory);
    tex('ironmine0', 16, 16, (ctx) => drawMine(ctx, 'iron'));
    tex('stonemine0', 16, 16, (ctx) => drawMine(ctx, 'stone'));
    tex('coal0', 16, 16, drawPower);
    tex('solar0', 16, 16, drawSolar);
    tex('fire0', 16, 16, (ctx) => drawFireStation(ctx, false));
    tex('fire0L', 16, 16, (ctx) => drawFireStation(ctx, true));
    tex('park0', 16, 16, drawPark);
    tex('rubble', 16, 16, (ctx) => drawRubble(ctx, BYC.rng(5)));
    tex('tree0', 16, 16, (ctx) => drawTree(ctx, 0));
    tex('tree1', 16, 16, (ctx) => drawTree(ctx, 1));
    for (let f = 0; f < 3; f++) tex('flame' + f, 16, 16, (ctx) => drawFire(ctx, f));
    P.cars.forEach((c, i) => tex('car' + i, 10, 5, (ctx) => drawCar(ctx, c)));
    tex('truck_iron', 12, 5, (ctx) => drawTruck(ctx, [P.iron[0], P.iron[1]], '#e8c547'));
    tex('truck_stone', 12, 5, (ctx) => drawTruck(ctx, [P.stone[0], P.stone[1]], '#e8c547'));
    tex('truck_goods', 12, 5, (ctx) => drawTruck(ctx, ['#4f7fb8', '#74a0d2'], '#efeadf'));
    tex('truck_import', 12, 5, (ctx) => drawTruck(ctx, ['#d9d4c9', '#efeadf'], '#7d6aa8'));
    tex('firetruck', 12, 5, drawFireTruck);
    tex('smoke', 6, 6, (ctx) => disc(ctx, 3, 3, 2, 'rgba(220,215,205,0.8)'));
    tex('dot', 3, 3, (ctx) => px(ctx, 0, 0, '#ffffff', 3, 3));
    tex('glow', 32, 32, (ctx) => {
      const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,230,160,0.95)'); g.addColorStop(0.35, 'rgba(255,214,120,0.45)'); g.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
    });
    ['pan', 'bulldoze', 'grid', 'car', 'undo', 'redo', 'coin', 'bolt', 'smile', 'sun', 'moon', 'report', 'mayor', 'light', 'sound', 'mute', 'fireicon', 'people']
      .forEach((k) => tex('icon_' + k, 16, 16, (ctx) => drawIcon(ctx, k)));
  };

  BYC.texURL = function (scene, key) { return scene.textures.get(key).getSourceImage().toDataURL(); };
})();
