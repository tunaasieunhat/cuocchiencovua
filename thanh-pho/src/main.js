// Build Your City — core scene: map, building, input, undo/redo, save/load, day/night
(function () {
  const BYC = window.BYC;
  const T = BYC.TILE, C = BYC.CFG, W = C.W, H = C.H;
  const EMPTY = 0, ROAD = 1, TREE = 2, WATER = 3, BLD = 4, RUBBLE = 5;
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W
  const ZMIN = 1, ZMAX = 8;
  const EDGE = { x: 0, y: 32 }; // highway link to the outside world
  BYC.TT = { EMPTY, ROAD, TREE, WATER, BLD, RUBBLE };
  BYC.DIRS = DIRS;
  BYC.EDGE = EDGE;

  class City extends Phaser.Scene {
    constructor() { super('city'); }

    create() {
      BYC.makeTextures(this);
      this.W = W; this.H = H;
      this.spr = new Array(W * H).fill(null);
      this.lampGlow = new Array(W * H).fill(null);
      this.rt = new Map(); // runtime visuals per building id
      this.cars = [];
      this.tool = 'pan';
      this.speed = 1;
      this.night = false;
      this.gridOn = true;
      this.undoStack = []; this.redoStack = [];
      this.selected = null; this.selectedBld = null;

      this.ground = this.add.image(0, 0, '__DEFAULT').setOrigin(0).setDepth(-10);
      this.gridGfx = this.add.graphics().setDepth(-5);
      this.markGfx = this.add.graphics().setDepth(40);
      this.dark = this.add.rectangle(-3000, -3000, W * T + 6000, H * T + 6000, 0x141838).setOrigin(0).setDepth(7000).setAlpha(0);
      this.lightGfx = this.add.graphics().setDepth(7150);
      this.pathGfx = this.add.graphics().setDepth(7400);
      this.cursorGfx = this.add.graphics().setDepth(7500);
      this.ghost = this.add.image(0, 0, 'house0').setOrigin(0).setAlpha(0.55).setDepth(7450).setVisible(false);

      const cam = this.cameras.main;
      cam.setBounds(-T * 6, -T * 6, (W + 12) * T, (H + 12) * T);
      cam.setZoom(Math.min(window.innerWidth, window.innerHeight) < 600 ? 2.5 : 3);

      this.setupInput();
      BYC.ui.bind(this);

      const auto = localStorage.getItem('byc_auto');
      if (!(auto && this.loadFrom(auto, true))) this.newGame();
      window.addEventListener('visibilitychange', () => { if (document.hidden) this.autosave(); });
      window.addEventListener('beforeunload', () => this.autosave());
      if (!localStorage.getItem('byc_tutorial_done')) BYC.ui.tutorial(this);
    }

    // ---------- state ----------
    freshState(seed) {
      return {
        v: 1, seed, grid: new Uint8Array(W * H), variant: new Uint8Array(W * H), rk: new Uint8Array(W * H), dep: new Uint8Array(W * H),
        bld: {}, nextId: 1, nameIdx: {}, money: C.startMoney, personal: C.startPersonal,
        minute: 8 * 60, taxes: { R: C.taxDefault, C: C.taxDefault, I: C.taxDefault },
        happy: 65, happyParts: [], demand: { R: 80, C: 20, I: 20 }, term: 1, electionsOff: false,
        lastVote: null, ledger: {}, jams: [], alerts: [], stats: { pop: 0, jobs: 0, workers: 0, powerUse: 0, powerCap: 0 },
      };
    }

    newGame(seed) {
      seed = seed || ((Math.random() * 1e9) | 0);
      this.s = this.freshState(seed);
      this.genMap(seed);
      this.afterLoad();
      const cam = this.cameras.main;
      cam.centerOn(14 * T, 32 * T);
      BYC.ui.toast('Thành phố mới! Hãy nối đường với đường cao tốc bên trái.', 'info');
    }

    genMap(seed) {
      const s = this.s, r = BYC.rng(seed);
      // lake
      const lx = 40 + ((r() * 14) | 0), ly = 8 + ((r() * 10) | 0), lr = 4 + r() * 3;
      const ph = r() * 6.28;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const a = Math.atan2(y - ly, x - lx), d = Math.hypot(x - lx, (y - ly) * 1.2);
        if (d < lr + Math.sin(a * 3 + ph) * 1.4 + Math.cos(a * 5) * 0.8) s.grid[y * W + x] = WATER;
      }
      // ore deposits: 3 iron + 3 stone clusters
      for (let k = 0; k < 6; k++) {
        const kind = k < 3 ? 1 : 2;
        let cx, cy, tries = 0;
        do { cx = 6 + ((r() * (W - 12)) | 0); cy = 6 + ((r() * (H - 12)) | 0); tries++; }
        while (tries < 50 && (Math.abs(cy - 32) < 4 || s.grid[cy * W + cx] === WATER));
        let x = cx, y = cy;
        for (let i = 0; i < 12; i++) {
          if (x > 0 && y > 0 && x < W - 1 && y < H - 1 && s.grid[y * W + x] !== WATER && Math.abs(y - 32) > 1) s.dep[y * W + x] = kind;
          const d = DIRS[(r() * 4) | 0]; x += d[0]; y += d[1];
        }
      }
      for (let x = 0; x <= 7; x++) s.grid[32 * W + x] = ROAD;
      for (let i = 0; i < W * H; i++) {
        const y = (i / W) | 0;
        if (s.grid[i] === EMPTY && !s.dep[i] && Math.abs(y - 32) > 1 && r() < 0.11) { s.grid[i] = TREE; s.variant[i] = r() < 0.5 ? 0 : 1; }
      }
    }

    afterLoad() {
      const s = this.s;
      this.grid = s.grid;
      this.byId = new Map();
      for (const k in s.bld) this.byId.set(s.bld[k].id, s.bld[k]);
      this.cars.slice().forEach((c) => this.removeCar(c));
      this.carId = 1;
      this.undoStack = []; this.redoStack = [];
      this.select(null); this.selectBld(null);
      this.rt.forEach((v) => this.destroyRuntime(v));
      this.rt.clear();
      this.drawGround();
      this.spr.forEach((sp, i) => { if (sp) sp.destroy(); this.spr[i] = null; });
      this.lampGlow.forEach((g, i) => { if (g) g.destroy(); this.lampGlow[i] = null; });
      this.night = this.darkness() > 0.28;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) this.refreshSprite(x, y);
      this.drawGrid();
      this.dirty = true;
      this.simInit();
      BYC.ui.refreshAll(this);
    }

    drawGround() {
      if (this.textures.exists('ground')) this.textures.remove('ground');
      const g = this.textures.createCanvas('ground', W * T, H * T), ctx = g.getContext();
      const r = BYC.rng(this.s.seed);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (this.grid[i] === WATER) {
          let e = 0;
          DIRS.forEach(([dx, dy], k) => { const n = this.get(x + dx, y + dy); if (n !== WATER && n !== -1) e |= 1 << k; });
          BYC.drawWaterTile(ctx, x * T, y * T, r, e);
        } else {
          BYC.drawGrassTile(ctx, x * T, y * T, r);
          if (this.s.dep[i]) BYC.drawDeposit(ctx, x * T, y * T, r, this.s.dep[i]);
        }
      }
      g.refresh();
      this.ground.setTexture('ground');
    }

    // ---------- tile helpers ----------
    idx(x, y) { return y * W + x; }
    inMap(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }
    get(x, y) { return this.inMap(x, y) ? this.grid[y * W + x] : -1; }
    isRoad(x, y) { return this.get(x, y) === ROAD; }
    roadKind(x, y) { return this.s.rk[y * W + x]; }
    bldAt(x, y) { return this.inMap(x, y) ? this.s.bld[y * W + x] || null : null; }
    roadMask(x, y) {
      let m = 0;
      DIRS.forEach(([dx, dy], i) => { if (this.isRoad(x + dx, y + dy)) m |= 1 << i; });
      return m;
    }
    roadDegree(x, y) { const m = this.roadMask(x, y); return (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1); }
    adjacentRoad(x, y) {
      for (const [dx, dy] of DIRS) if (this.isRoad(x + dx, y + dy)) return { x: x + dx, y: y + dy };
      return null;
    }
    hasLamp(x, y) { return (x * 7 + y * 13) % 5 === 0; }

    textureFor(x, y) {
      const i = this.idx(x, y), t = this.grid[i];
      if (t === ROAD) {
        const m = this.roadMask(x, y), k = this.s.rk[i];
        if (k === 1) return 'rb' + m;
        return (this.hasLamp(x, y) && k === 0 ? 'roadL' : 'road') + m;
      }
      if (t === TREE) return 'tree' + this.s.variant[i];
      if (t === RUBBLE) return 'rubble';
      if (t === BLD) {
        const b = this.s.bld[i], def = BYC.B[b.type];
        const key = def.tex + (def.variants ? this.s.variant[i] % def.variants : 0);
        return this.night && def.lit && (b.type !== 'house' || b.pop > 0) ? key + 'L' : key;
      }
      return null;
    }

    refreshSprite(x, y) {
      const i = this.idx(x, y), t = this.grid[i], key = this.textureFor(x, y);
      if (!key) { if (this.spr[i]) { this.spr[i].destroy(); this.spr[i] = null; } }
      else if (this.spr[i]) this.spr[i].setTexture(key);
      else this.spr[i] = this.add.image(x * T, y * T, key).setOrigin(0);
      if (this.spr[i]) this.spr[i].setDepth(t === ROAD ? 0 : t === RUBBLE ? 1 : 100 + y);
      // street lamp glow
      const wantGlow = t === ROAD && this.s.rk[i] === 0 && this.hasLamp(x, y);
      if (wantGlow) {
        const m = this.roadMask(x, y);
        const gx = x * T + (!(m & 8) ? 0.5 : 15.5), gy = y * T + (!(m & 1) ? 0.5 : 15.5);
        if (!this.lampGlow[i]) this.lampGlow[i] = this.add.image(gx, gy, 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(7100).setScale(1.3);
        this.lampGlow[i].setPosition(gx, gy).setVisible(this.night).setAlpha(0.75);
      } else if (this.lampGlow[i]) { this.lampGlow[i].destroy(); this.lampGlow[i] = null; }
    }

    // ---------- low-level state change (used by tools, undo and fires) ----------
    snapshot(i) {
      const b = this.s.bld[i];
      return { t: this.grid[i], v: this.s.variant[i], k: this.s.rk[i], b: b ? JSON.parse(JSON.stringify(b)) : null };
    }

    setState(i, st) {
      const x = i % W, y = (i / W) | 0;
      const wasRoad = this.grid[i] === ROAD, oldK = this.s.rk[i];
      const old = this.s.bld[i];
      if (old) {
        delete this.s.bld[i];
        this.byId.delete(old.id);
        const rt = this.rt.get(old.id);
        if (rt) { this.destroyRuntime(rt); this.rt.delete(old.id); }
        if (this.selectedBld === old) this.selectBld(null);
      }
      this.grid[i] = st.t; this.s.variant[i] = st.v; this.s.rk[i] = st.k || 0;
      if (st.b) {
        const rec = JSON.parse(JSON.stringify(st.b));
        this.s.bld[i] = rec; this.byId.set(rec.id, rec);
      }
      this.refreshSprite(x, y);
      for (const [dx, dy] of DIRS) if (this.isRoad(x + dx, y + dy)) this.refreshSprite(x + dx, y + dy);
      if (wasRoad || st.t === ROAD) {
        if (wasRoad !== (st.t === ROAD) || oldK !== (st.k || 0)) this.onRoadChanged(x, y);
      }
      this.dirty = true;
    }

    // ---------- actions with undo ----------
    beginAction() { this.action = { changes: [], cost: 0, personal: 0 }; }
    change(i, after) {
      if (!this.action) this.beginAction();
      const before = this.snapshot(i);
      this.setState(i, after);
      this.action.changes.push({ i, before, after: this.snapshot(i) });
    }
    commitAction() {
      const a = this.action;
      this.action = null;
      if (!a || !a.changes.length) return;
      this.undoStack.push(a);
      if (this.undoStack.length > 60) this.undoStack.shift();
      this.redoStack = [];
      BYC.ui.refreshUndo(this);
    }
    undo() {
      const a = this.undoStack.pop();
      if (!a) return BYC.sfx.error();
      for (let k = a.changes.length - 1; k >= 0; k--) this.setState(a.changes[k].i, a.changes[k].before);
      if (a.cost) { this.s.money += a.cost; this.book('build', a.cost, null, 'Hoàn tác xây dựng'); }
      if (a.personal) this.s.personal += a.personal;
      this.redoStack.push(a);
      BYC.sfx.page();
      BYC.ui.refreshUndo(this);
    }
    redo() {
      const a = this.redoStack.pop();
      if (!a) return BYC.sfx.error();
      if (a.cost > this.s.money || a.personal > this.s.personal) { this.redoStack.push(a); BYC.ui.toast('Không đủ tiền để làm lại', 'warn'); return BYC.sfx.error(); }
      for (const c of a.changes) this.setState(c.i, c.after);
      if (a.cost) { this.s.money -= a.cost; this.book('build', -a.cost, null, 'Xây dựng'); }
      if (a.personal) this.s.personal -= a.personal;
      this.undoStack.push(a);
      BYC.sfx.page();
      BYC.ui.refreshUndo(this);
    }

    newRecord(type, x, y) {
      const id = this.s.nextId++;
      const n = (this.s.nameIdx[type] = (this.s.nameIdx[type] || 0) + 1) - 1;
      return {
        id, type, x, y, name: type === 'house' ? `Nhà ở #${id}` : BYC.nameFor(type, n),
        pop: 0, st: { iron: 0, stone: 0, goods: type === 'shop' ? 3 : 0 }, inc: { iron: 0, stone: 0, goods: 0 },
        out: 0, fire: null, busy: false, powered: true, access: false, born: this.s.minute,
      };
    }

    // Can the current tool be used on (x,y)? Returns {ok, cost, reason}
    check(tool, x, y) {
      if (!this.inMap(x, y)) return { ok: false };
      const i = this.idx(x, y), t = this.grid[i];
      const free = t === EMPTY || t === TREE || t === RUBBLE;
      const clear = t === TREE ? C.treeClear : 0;
      if (tool === 'road') {
        if (t === ROAD) return { ok: false };
        if (!free) return { ok: false, reason: t === WATER ? 'Không thể xây trên nước' : 'Ô đã có công trình' };
        return { ok: true, cost: C.roadCost + clear };
      }
      if (BYC.B[tool]) {
        const def = BYC.B[tool];
        if (!free) return { ok: false, reason: t === WATER ? 'Không thể xây trên nước' : 'Ô đã có công trình' };
        if (def.deposit && this.s.dep[i] !== def.deposit) return { ok: false, reason: def.deposit === 1 ? 'Mỏ sắt phải đặt trên quặng sắt (đốm nâu đỏ)' : 'Mỏ đá phải đặt trên vùng đá (đốm xám)' };
        if (def.personal) {
          const owned = Object.values(this.s.bld).filter((b) => b.type === tool).length;
          if (owned >= 3) return { ok: false, reason: 'Thị trưởng chỉ được sở hữu tối đa 3 quán' };
          return { ok: true, cost: clear, personal: def.cost };
        }
        return { ok: true, cost: def.cost + clear };
      }
      if (BYC.SPECIAL[tool]) {
        const sp = BYC.SPECIAL[tool];
        if (t !== ROAD) return { ok: false, reason: 'Phải đặt trên đường' };
        if (this.s.rk[i] === sp.kind) return { ok: false };
        if (this.roadDegree(x, y) < 3) return { ok: false, reason: `${sp.name} chỉ đặt ở ngã 3 hoặc ngã 4` };
        return { ok: true, cost: sp.cost };
      }
      if (tool === 'bulldoze') {
        if (t === EMPTY || t === WATER) return { ok: false };
        if (t === ROAD && x === EDGE.x && y === EDGE.y) return { ok: false, reason: 'Không thể phá đường nối ra ngoại thành' };
        return { ok: true, cost: t === TREE ? C.treeClear : 0 };
      }
      return { ok: false };
    }

    applyTool(x, y, quiet) {
      const tool = this.tool;
      const res = this.check(tool, x, y);
      if (!res.ok) { if (res.reason && !quiet) { BYC.ui.toast(res.reason, 'warn'); BYC.sfx.error(); } return; }
      if (res.cost > this.s.money) { BYC.ui.toast('Ngân sách không đủ!', 'warn'); BYC.sfx.error(); return; }
      if (res.personal && res.personal > this.s.personal) { BYC.ui.toast('Tiền cá nhân của Thị trưởng không đủ', 'warn'); BYC.sfx.error(); return; }
      const i = this.idx(x, y), t = this.grid[i];
      if (tool === 'road') { this.change(i, { t: ROAD, v: 0, k: 0, b: null }); BYC.sfx.road(); }
      else if (BYC.B[tool]) {
        const v = (Math.random() * 8) | 0;
        this.change(i, { t: BLD, v, k: 0, b: this.newRecord(tool, x, y) });
        BYC.sfx.place();
      } else if (BYC.SPECIAL[tool]) {
        this.change(i, { t: ROAD, v: 0, k: BYC.SPECIAL[tool].kind, b: null });
        BYC.sfx.place();
      } else if (tool === 'bulldoze') {
        if (t === ROAD && this.s.rk[i]) this.change(i, { t: ROAD, v: 0, k: 0, b: null });
        else this.change(i, { t: EMPTY, v: 0, k: 0, b: null });
        BYC.sfx.bulldoze();
      }
      if (res.cost) { this.s.money -= res.cost; this.action.cost += res.cost; this.book('build', -res.cost, null, 'Xây dựng'); }
      if (res.personal) { this.s.personal -= res.personal; this.action.personal += res.personal; }
    }

    paintLine(a, b) {
      let { x, y } = a;
      this.applyTool(x, y, a.quiet);
      while (x !== b.x || y !== b.y) {
        if (Math.abs(b.x - x) >= Math.abs(b.y - y)) x += Math.sign(b.x - x);
        else y += Math.sign(b.y - y);
        this.applyTool(x, y, true);
      }
    }

    setTool(id) {
      this.tool = id;
      this.ghost.setVisible(false);
    }

    // ---------- grid ----------
    drawGrid() {
      const g = this.gridGfx, z = this.cameras.main.zoom;
      g.clear();
      if (!this.gridOn) return;
      g.lineStyle(1 / z, 0x1b1f3a, 0.22);
      for (let x = 0; x <= W; x++) g.lineBetween(x * T, 0, x * T, H * T);
      for (let y = 0; y <= H; y++) g.lineBetween(0, y * T, W * T, y * T);
    }
    toggleGrid() { this.gridOn = !this.gridOn; this.drawGrid(); return this.gridOn; }

    // ---------- input ----------
    setupInput() {
      const cam = this.cameras.main;
      this.input.addPointer(2);
      if (this.input.mouse) this.input.mouse.disableContextMenu();
      let mode = null, last = null, downAt = null, lastTile = null, pinch = null;
      const toTile = (p) => {
        const w = cam.getWorldPoint(p.x, p.y);
        return { x: Math.floor(w.x / T), y: Math.floor(w.y / T), wx: w.x, wy: w.y };
      };
      const touches = () => this.input.manager.pointers.filter((p) => p.isDown && p.wasTouch);

      this.input.on('pointerdown', (p) => {
        if (touches().length >= 2) {
          if (mode === 'paint') this.commitAction();
          mode = 'pinch'; pinch = null; return;
        }
        downAt = { x: p.x, y: p.y }; last = { x: p.x, y: p.y };
        mode = p.rightButtonDown() || p.middleButtonDown() || this.tool === 'pan' ? 'pan' : 'paint-pending';
        lastTile = toTile(p);
      });

      this.input.on('pointermove', (p) => {
        const t = toTile(p);
        this.hover = t;
        if (mode === 'pinch') {
          const [a, b] = touches();
          if (!a || !b) return;
          const d = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
          const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          if (pinch) {
            this.zoomAt(mid.x, mid.y, cam.zoom * (d / pinch.d));
            cam.scrollX -= (mid.x - pinch.mid.x) / cam.zoom;
            cam.scrollY -= (mid.y - pinch.mid.y) / cam.zoom;
          }
          pinch = { d, mid };
          return;
        }
        if (!p.isDown || !mode) return;
        if (mode === 'pan') {
          cam.scrollX -= (p.x - last.x) / cam.zoom;
          cam.scrollY -= (p.y - last.y) / cam.zoom;
          last = { x: p.x, y: p.y };
          return;
        }
        if (mode === 'paint-pending') {
          if (Phaser.Math.Distance.Between(p.x, p.y, downAt.x, downAt.y) < 6) return;
          mode = 'paint';
          this.beginAction();
          this.paintLine({ ...lastTile, quiet: true }, lastTile);
        }
        if (mode === 'paint' && (t.x !== lastTile.x || t.y !== lastTile.y)) {
          this.paintLine({ ...lastTile, quiet: true }, t);
          lastTile = t;
        }
      });

      const end = (p) => {
        if (mode === 'paint-pending') { this.beginAction(); this.applyTool(lastTile.x, lastTile.y, false); this.commitAction(); }
        else if (mode === 'paint') this.commitAction();
        else if (mode === 'pan' && downAt && Phaser.Math.Distance.Between(p.x, p.y, downAt.x, downAt.y) < 6) this.tapAt(toTile(p));
        if (mode === 'pinch' && touches().length > 0) return;
        mode = null; pinch = null;
      };
      this.input.on('pointerup', end);
      this.input.on('pointerupoutside', end);
      this.input.on('wheel', (p, o, dx, dy) => this.zoomAt(p.x, p.y, cam.zoom * Math.pow(1.0015, -dy)));
    }

    tapAt(t) {
      let best = null, bd = 64;
      for (const c of this.cars) {
        const d = (c.x - t.wx) ** 2 + (c.y - t.wy) ** 2;
        if (d < bd) { bd = d; best = c; }
      }
      if (best) { this.selectBld(null); this.select(best); BYC.sfx.click(); return; }
      this.select(null);
      const b = this.bldAt(t.x, t.y);
      this.selectBld(b);
      if (b) BYC.sfx.click();
    }

    selectBld(b) {
      this.selectedBld = b;
      BYC.ui.bldInfo(this, b);
    }

    zoomAt(sx, sy, z) {
      const cam = this.cameras.main;
      z = Phaser.Math.Clamp(z, ZMIN, ZMAX);
      const before = cam.getWorldPoint(sx, sy);
      cam.setZoom(z);
      cam.preRender();
      const after = cam.getWorldPoint(sx, sy);
      cam.scrollX += before.x - after.x;
      cam.scrollY += before.y - after.y;
      this.drawGrid();
    }
    zoomBy(f) { this.zoomAt(this.scale.width / 2, this.scale.height / 2, this.cameras.main.zoom * f); }
    focusTile(x, y) { this.cameras.main.pan(x * T + 8, y * T + 8, 400, 'Sine.easeInOut'); }

    // ---------- save / load ----------
    serialize() {
      const s = this.s;
      return JSON.stringify({
        ...s, grid: Array.from(s.grid), variant: Array.from(s.variant), rk: Array.from(s.rk), dep: Array.from(s.dep),
        bld: Object.values(s.bld), savedAt: Date.now(),
      });
    }
    loadFrom(str, silent) {
      try {
        const d = JSON.parse(str);
        if (!d || d.v !== 1 || d.grid.length !== W * H) throw new Error('bad save');
        const s = Object.assign(this.freshState(d.seed), d);
        ['grid', 'variant', 'rk', 'dep'].forEach((k) => (s[k] = Uint8Array.from(d[k])));
        s.bld = {};
        d.bld.forEach((b) => (s.bld[b.y * W + b.x] = b));
        this.s = s;
        this.afterLoad();
        const cam = this.cameras.main;
        cam.centerOn(W * T / 2, H * T / 2);
        if (!silent) BYC.ui.toast('Đã tải thành phố', 'info');
        return true;
      } catch (e) {
        if (!silent) BYC.ui.toast('Không tải được bản lưu', 'warn');
        return false;
      }
    }
    saveGame() {
      try {
        localStorage.setItem('byc_save', this.serialize());
        BYC.ui.toast('Đã lưu thành phố', 'info');
        BYC.sfx.coin();
      } catch (e) { BYC.ui.toast('Lưu thất bại (bộ nhớ trình duyệt đầy?)', 'warn'); }
    }
    loadGame() {
      const d = localStorage.getItem('byc_save');
      if (!d) { BYC.ui.toast('Chưa có bản lưu nào', 'warn'); return BYC.sfx.error(); }
      this.loadFrom(d);
    }
    autosave() { try { if (this.s) localStorage.setItem('byc_auto', this.serialize()); } catch (e) { /* ignore */ } }

    // ---------- day / night ----------
    darkness() {
      const m = this.s.minute % 1440;
      const ramp = (a, b, v) => Phaser.Math.Clamp((v - a) / (b - a), 0, 1);
      const MAX = 0.62;
      if (m >= 6 * 60 && m < 17 * 60) return 0;
      if (m >= 17 * 60 && m < 19.5 * 60) return ramp(17 * 60, 19.5 * 60, m) * MAX;
      if (m >= 4.5 * 60 && m < 6 * 60) return (1 - ramp(4.5 * 60, 6 * 60, m)) * MAX;
      return MAX;
    }
    updateDayNight() {
      const d = this.darkness();
      this.dark.setAlpha(d);
      const isNight = d > 0.28;
      if (isNight !== this.night) {
        this.night = isNight;
        this.lampGlow.forEach((g) => g && g.setVisible(isNight));
        for (const k in this.s.bld) { const b = this.s.bld[k]; this.refreshSprite(b.x, b.y); }
      }
    }

    // ---------- overlays ----------
    drawCursor() {
      const g = this.cursorGfx;
      g.clear();
      this.ghost.setVisible(false);
      const h = this.hover, z = this.cameras.main.zoom;
      const desktop = this.sys.game.device.os.desktop;
      if (this.tool === 'fire' || (this.selectedBld && this.selectedBld.type === 'fire')) {
        const f = this.tool === 'fire' ? h : this.selectedBld;
        if (f && this.inMap(f.x, f.y)) {
          g.lineStyle(2 / z, 0xe04f3f, 0.8); g.fillStyle(0xe04f3f, 0.08);
          g.fillCircle(f.x * T + 8, f.y * T + 8, C.fireRadius * T); g.strokeCircle(f.x * T + 8, f.y * T + 8, C.fireRadius * T);
        }
      }
      if (this.selectedBld) {
        g.lineStyle(2 / z * 1.5, 0xe8c547, 1);
        g.strokeRect(this.selectedBld.x * T, this.selectedBld.y * T, T, T);
      }
      if (!h || this.tool === 'pan' || !this.inMap(h.x, h.y) || !desktop) return;
      const res = this.check(this.tool, h.x, h.y);
      const def = BYC.B[this.tool];
      if (def && res.ok) this.ghost.setTexture(def.tex + '0').setPosition(h.x * T, h.y * T).setVisible(true);
      g.lineStyle(1.5 / z * 1.5, res.ok ? 0xf2d0a4 : 0xe04f3f, 1);
      g.strokeRect(h.x * T, h.y * T, T, T);
    }

    update(time, delta) {
      const real = Math.min(delta, 60) / 1000;
      const dt = real * this.speed;
      if (this.speed > 0) this.s.minute += dt * C.minutesPerSec;
      this.simUpdate(dt, real);
      this.trafficUpdate(dt, real);
      this.updateDayNight();
      this.drawTrafficOverlays(time);
      this.drawCursor();
      BYC.ui.tick(this);
    }
  }

  BYC.City = City;
  BYC.start = function () {
    BYC.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      backgroundColor: '#2b2333',
      pixelArt: true,
      scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
      input: { activePointers: 3 },
      scene: [City],
    });
  };
})();
