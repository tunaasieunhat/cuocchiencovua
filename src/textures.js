// Build Your City — procedural pixel-art textures (16px tiles, warm classic palette)
(function () {
  const BYC = (window.BYC = window.BYC || {});

  BYC.TILE = 16;
  BYC.PAL = {
    grass: '#5a9e4b', grassDark: '#4c8a40', grassLight: '#6fb35a', grassFlower: '#f2e27a',
    road: '#5b5560', roadDark: '#4d4852', roadLight: '#68626d', line: '#e8c547',
    walk: '#9b9488', walkDark: '#7f786d',
    wall: '#f2d0a4', wallShade: '#d9b183', door: '#6b4a2b',
    win: '#3b6aa0', winHi: '#8fc1e8',
    roofs: [['#c8553d', '#e07a5c', '#933b2b'], ['#d9824a', '#eea36a', '#a65e30'],
            ['#7d6aa8', '#9d8bc6', '#584a7c'], ['#4f7fb8', '#74a0d2', '#375b87']],
    tree: '#3f7d3a', treeHi: '#6fb35a', treeDark: '#2f5e2c', trunk: '#6b4a2b',
    shadow: 'rgba(20,16,30,0.28)',
    cars: ['#e04f3f', '#3f7fd9', '#f2c14e', '#efeadf', '#5fb36a', '#a067c4'],
  };

  // Deterministic RNG so textures look the same every load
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

  function px(ctx, x, y, col, w, h) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w || 1, h || 1);
  }

  BYC.drawGrassTile = function (ctx, ox, oy, r) {
    const P = BYC.PAL;
    px(ctx, ox, oy, P.grass, 16, 16);
    for (let i = 0; i < 10; i++) px(ctx, ox + ((r() * 16) | 0), oy + ((r() * 16) | 0), P.grassDark);
    for (let i = 0; i < 5; i++) px(ctx, ox + ((r() * 16) | 0), oy + ((r() * 16) | 0), P.grassLight);
    if (r() < 0.06) px(ctx, ox + 2 + ((r() * 12) | 0), oy + 2 + ((r() * 12) | 0), P.grassFlower);
  };

  // N=1 E=2 S=4 W=8
  function drawRoad(ctx, mask, r) {
    const P = BYC.PAL;
    px(ctx, 0, 0, P.walk, 16, 16);
    for (let i = 0; i < 6; i++) px(ctx, (r() * 16) | 0, (r() * 16) | 0, P.walkDark);
    px(ctx, 2, 2, P.road, 12, 12);
    if (mask & 1) px(ctx, 2, 0, P.road, 12, 2);
    if (mask & 4) px(ctx, 2, 14, P.road, 12, 2);
    if (mask & 2) px(ctx, 14, 2, P.road, 2, 12);
    if (mask & 8) px(ctx, 0, 2, P.road, 2, 12);
    // curb edges (darker line where asphalt meets sidewalk)
    ctx.fillStyle = P.walkDark;
    if (!(mask & 1)) ctx.fillRect(2, 1, 12, 1);
    if (!(mask & 4)) ctx.fillRect(2, 14, 12, 1);
    if (!(mask & 8)) ctx.fillRect(1, 2, 1, 12);
    if (!(mask & 2)) ctx.fillRect(14, 2, 1, 12);
    // asphalt texture
    for (let i = 0; i < 8; i++) px(ctx, 3 + ((r() * 10) | 0), 3 + ((r() * 10) | 0), r() < 0.5 ? P.roadDark : P.roadLight);
    const ns = (mask & 5) !== 0, ew = (mask & 10) !== 0;
    const count = [1, 2, 4, 8].filter((b) => mask & b).length;
    if (count <= 2 && ns && !ew) { px(ctx, 7, 1, P.line, 2, 4); px(ctx, 7, 9, P.line, 2, 4); }
    else if (count <= 2 && ew && !ns) { px(ctx, 1, 7, P.line, 4, 2); px(ctx, 9, 7, P.line, 4, 2); }
    else if (count >= 3) {
      // zebra crossings on connected arms
      ctx.fillStyle = '#e9e4d8';
      for (let k = 3; k < 13; k += 3) {
        if (mask & 1) ctx.fillRect(k, 0, 2, 2);
        if (mask & 4) ctx.fillRect(k, 14, 2, 2);
        if (mask & 8) ctx.fillRect(0, k, 2, 2);
        if (mask & 2) ctx.fillRect(14, k, 2, 2);
      }
    }
  }

  function drawHouse(ctx, v, lit) {
    const P = BYC.PAL, roof = P.roofs[v % 4];
    px(ctx, 3, 13, P.shadow, 13, 3);
    px(ctx, 14, 5, P.shadow, 2, 9);
    // walls
    px(ctx, 2, 8, P.wall, 12, 6);
    px(ctx, 12, 8, P.wallShade, 2, 6);
    px(ctx, 2, 13, P.wallShade, 12, 1);
    // roof
    px(ctx, 1, 2, roof[0], 14, 7);
    px(ctx, 1, 2, roof[1], 14, 1);
    px(ctx, 1, 5, roof[1], 14, 1);
    px(ctx, 1, 8, roof[2], 14, 1);
    px(ctx, 14, 2, roof[2], 1, 7);
    if (v >= 4) { px(ctx, 10, 0, '#7b6d63', 2, 3); px(ctx, 10, 0, '#9a8b80', 2, 1); }
    // windows + door
    const w = lit ? '#ffd76a' : P.win, wh = lit ? '#fff3b0' : P.winHi;
    px(ctx, 3, 10, w, 2, 2); px(ctx, 3, 10, wh);
    px(ctx, 10, 10, w, 2, 2); px(ctx, 10, 10, wh);
    px(ctx, 7, 10, P.door, 2, 4);
    px(ctx, 8, 12, '#e8c547');
  }

  function drawTree(ctx, v) {
    const P = BYC.PAL;
    px(ctx, 4, 12, P.shadow, 10, 3);
    px(ctx, 7, 10, P.trunk, 2, 4);
    const cx = 8, cy = 7, rad = v ? 5 : 4;
    for (let y = -rad; y <= rad; y++)
      for (let x = -rad; x <= rad; x++) {
        const d = x * x + y * y;
        if (d > rad * rad + 1) continue;
        let c = P.tree;
        if (x + y > rad - 1) c = P.treeDark;
        else if (x + y < -rad + 2) c = P.treeHi;
        px(ctx, cx + x, cy + y, c);
      }
    px(ctx, cx - 2, cy - 2, '#8fcf6e');
  }

  function drawCar(ctx, col) {
    // 10x6, facing east
    px(ctx, 1, 1, 'rgba(20,16,30,0.35)', 9, 5);
    px(ctx, 0, 0, '#2a2433', 10, 5);
    px(ctx, 1, 1, col, 8, 3);
    px(ctx, 6, 1, '#2a3340', 2, 3);
    px(ctx, 2, 1, '#2a3340', 1, 3);
    px(ctx, 3, 1, 'rgba(255,255,255,0.25)', 3, 1);
    px(ctx, 9, 1, '#fff3b0'); px(ctx, 9, 3, '#fff3b0');
    px(ctx, 0, 1, '#ff4a3d'); px(ctx, 0, 3, '#ff4a3d');
  }

  function drawIcon(ctx, kind) {
    const P = BYC.PAL;
    if (kind === 'pan') {
      const c = '#f2d0a4';
      px(ctx, 7, 2, c, 2, 12); px(ctx, 2, 7, c, 12, 2);
      px(ctx, 6, 3, c, 4, 1); px(ctx, 5, 4, c, 6, 1);
      px(ctx, 6, 12, c, 4, 1); px(ctx, 5, 11, c, 6, 1);
      px(ctx, 3, 6, c, 1, 4); px(ctx, 4, 5, c, 1, 6);
      px(ctx, 12, 6, c, 1, 4); px(ctx, 11, 5, c, 1, 6);
    } else if (kind === 'bulldoze') {
      px(ctx, 2, 6, '#e8c547', 9, 5); px(ctx, 3, 3, '#e8c547', 5, 3);
      px(ctx, 4, 4, '#8fc1e8', 3, 2);
      px(ctx, 11, 5, '#9b9488', 3, 8); px(ctx, 10, 11, '#9b9488', 5, 2);
      px(ctx, 1, 11, '#2a2433', 10, 3); px(ctx, 2, 12, '#5b5560', 8, 1);
    } else if (kind === 'grid') {
      ctx.fillStyle = '#f2d0a4';
      for (let i = 1; i < 16; i += 5) { ctx.fillRect(i, 1, 1, 14); ctx.fillRect(1, i, 14, 1); }
    } else if (kind === 'car') {
      ctx.translate(3, 5);
      drawCar(ctx, P.cars[0]);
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
      return c;
    }
    for (let m = 0; m < 16; m++) tex('road' + m, 16, 16, (ctx) => drawRoad(ctx, m, BYC.rng(100 + m)));
    for (let v = 0; v < 8; v++) {
      tex('house' + v, 16, 16, (ctx) => drawHouse(ctx, v, false));
      tex('houseLit' + v, 16, 16, (ctx) => drawHouse(ctx, v, true));
    }
    tex('tree0', 16, 16, (ctx) => drawTree(ctx, 0));
    tex('tree1', 16, 16, (ctx) => drawTree(ctx, 1));
    BYC.PAL.cars.forEach((c, i) => tex('car' + i, 10, 5, (ctx) => drawCar(ctx, c)));
    ['pan', 'bulldoze', 'grid', 'car'].forEach((k) => tex('icon_' + k, 16, 16, (ctx) => drawIcon(ctx, k)));
  };

  // Data URL of a texture, for DOM toolbar icons
  BYC.texURL = function (scene, key) {
    return scene.textures.get(key).getSourceImage().toDataURL();
  };
})();
