// Build Your City — preview: roads, houses, cars with A* routing
(function () {
  const BYC = window.BYC;
  const T = BYC.TILE;
  const W = 48, H = 48;
  const EMPTY = 0, ROAD = 1, HOUSE = 2, TREE = 3;
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W
  const ZMIN = 1, ZMAX = 8;

  class CityScene extends Phaser.Scene {
    constructor() { super('city'); }

    create() {
      BYC.makeTextures(this);
      this.grid = new Uint8Array(W * H);
      this.variant = new Uint8Array(W * H);
      this.sprites = new Array(W * H).fill(null);
      this.cars = [];
      this.carId = 1;
      this.spawnTimer = 0;
      this.tool = 'pan';
      this.selected = null;

      // Ground: bake grass into one canvas texture
      const g = this.textures.createCanvas('ground', W * T, H * T);
      const r = BYC.rng(7);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) BYC.drawGrassTile(g.getContext(), x * T, y * T, r);
      g.refresh();
      this.add.image(0, 0, 'ground').setOrigin(0).setDepth(-10);

      this.gridGfx = this.add.graphics().setDepth(-5);
      this.gridOn = true;
      this.pathGfx = this.add.graphics().setDepth(6000);
      this.cursorGfx = this.add.graphics().setDepth(6500);

      this.buildStarterTown();

      const cam = this.cameras.main;
      cam.setBounds(-T * 4, -T * 4, (W + 8) * T, (H + 8) * T);
      cam.setZoom(this.isMobile() ? 2.5 : 3);
      cam.centerOn(24 * T, 24 * T);
      this.drawGrid();

      this.setupInput();
      BYC.ui.bind(this);
    }

    isMobile() { return Math.min(window.innerWidth, window.innerHeight) < 600; }

    // ---------- map ----------
    idx(x, y) { return y * W + x; }
    inMap(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }
    get(x, y) { return this.inMap(x, y) ? this.grid[this.idx(x, y)] : -1; }
    isRoad(x, y) { return this.get(x, y) === ROAD; }

    roadMask(x, y) {
      let m = 0;
      DIRS.forEach(([dx, dy], i) => { if (this.isRoad(x + dx, y + dy)) m |= 1 << i; });
      return m;
    }

    setTile(x, y, type) {
      if (!this.inMap(x, y)) return false;
      const i = this.idx(x, y);
      if (this.grid[i] === type) return false;
      if (this.sprites[i]) { this.sprites[i].destroy(); this.sprites[i] = null; }
      this.grid[i] = type;
      if (type === HOUSE) this.variant[i] = (Math.random() * 8) | 0;
      if (type === TREE) this.variant[i] = Math.random() < 0.5 ? 0 : 1;
      this.refreshSprite(x, y);
      for (const [dx, dy] of DIRS) if (this.isRoad(x + dx, y + dy)) this.refreshSprite(x + dx, y + dy);
      if (type !== ROAD) this.onRoadRemoved(x, y);
      return true;
    }

    refreshSprite(x, y) {
      const i = this.idx(x, y), t = this.grid[i];
      let key = null;
      if (t === ROAD) key = 'road' + this.roadMask(x, y);
      else if (t === HOUSE) key = 'house' + this.variant[i];
      else if (t === TREE) key = 'tree' + this.variant[i];
      if (!key) return;
      if (this.sprites[i]) this.sprites[i].setTexture(key);
      else this.sprites[i] = this.add.image(x * T, y * T, key).setOrigin(0).setDepth(t === ROAD ? 0 : 100 + y);
    }

    buildStarterTown() {
      const rows = [16, 23, 30], cols = [12, 20, 28, 36];
      rows.forEach((ry) => { for (let x = 12; x <= 36; x++) this.setTile(x, ry, ROAD); });
      cols.forEach((cx) => { for (let y = 16; y <= 30; y++) this.setTile(cx, y, ROAD); });
      const r = BYC.rng(42);
      for (let y = 15; y <= 31; y++)
        for (let x = 11; x <= 37; x++)
          if (this.get(x, y) === EMPTY && this.adjacentRoad(x, y) && r() < 0.55) this.setTile(x, y, HOUSE);
      for (let i = 0; i < 260; i++) {
        const x = (r() * W) | 0, y = (r() * H) | 0;
        if (this.get(x, y) === EMPTY && (x < 10 || x > 38 || y < 14 || y > 32 || r() < 0.15)) this.setTile(x, y, TREE);
      }
    }

    adjacentRoad(x, y) {
      for (const [dx, dy] of DIRS) if (this.isRoad(x + dx, y + dy)) return { x: x + dx, y: y + dy };
      return null;
    }

    houses() {
      const out = [];
      for (let i = 0; i < W * H; i++) if (this.grid[i] === HOUSE) out.push({ x: i % W, y: (i / W) | 0 });
      return out;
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

    // ---------- tools ----------
    applyTool(tx, ty) {
      const cur = this.get(tx, ty);
      if (cur < 0) return;
      if (this.tool === 'road') { if (cur !== HOUSE) this.setTile(tx, ty, ROAD); }
      else if (this.tool === 'house') { if (cur === EMPTY || cur === TREE) this.setTile(tx, ty, HOUSE); }
      else if (this.tool === 'bulldoze') { if (cur !== EMPTY) this.setTile(tx, ty, EMPTY); }
      BYC.ui.stats(this);
    }

    paintLine(a, b) {
      // walk tile by tile (4-connected) so dragged roads are always continuous
      let { x, y } = a;
      this.applyTool(x, y);
      while (x !== b.x || y !== b.y) {
        if (Math.abs(b.x - x) >= Math.abs(b.y - y)) x += Math.sign(b.x - x);
        else y += Math.sign(b.y - y);
        this.applyTool(x, y);
      }
    }

    // ---------- input: drag pan, wheel/pinch zoom, paint ----------
    setupInput() {
      const cam = this.cameras.main;
      this.input.addPointer(2);
      this.input.mouse && this.input.mouse.disableContextMenu();
      let mode = null, last = null, downAt = null, lastTile = null, pinch = null;

      const toTile = (p) => {
        const w = cam.getWorldPoint(p.x, p.y);
        return { x: Math.floor(w.x / T), y: Math.floor(w.y / T), wx: w.x, wy: w.y };
      };
      const activeTouches = () => this.input.manager.pointers.filter((p) => p.isDown && p.wasTouch);

      this.input.on('pointerdown', (p) => {
        if (activeTouches().length >= 2) { mode = 'pinch'; pinch = null; return; }
        downAt = { x: p.x, y: p.y };
        last = { x: p.x, y: p.y };
        if (p.rightButtonDown() || p.middleButtonDown() || this.tool === 'pan') mode = 'pan';
        else mode = 'paint-pending';
        lastTile = toTile(p);
      });

      this.input.on('pointermove', (p) => {
        const t = toTile(p);
        this.hover = t;
        if (mode === 'pinch') {
          const [a, b] = activeTouches();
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
          this.paintLine(lastTile, lastTile);
        }
        if (mode === 'paint' && (t.x !== lastTile.x || t.y !== lastTile.y)) {
          this.paintLine(lastTile, t);
          lastTile = t;
        }
      });

      const end = (p) => {
        if (mode === 'paint-pending') this.paintLine(lastTile, lastTile);
        if (mode === 'pan' && downAt && Phaser.Math.Distance.Between(p.x, p.y, downAt.x, downAt.y) < 6) {
          const w = cam.getWorldPoint(p.x, p.y);
          this.selectCarAt(w.x, w.y);
        }
        if (mode === 'pinch' && activeTouches().length > 0) return;
        mode = null; pinch = null;
      };
      this.input.on('pointerup', end);
      this.input.on('pointerupoutside', end);

      this.input.on('wheel', (p, objs, dx, dy) => {
        this.zoomAt(p.x, p.y, cam.zoom * Math.pow(1.0015, -dy));
      });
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

    // ---------- cars ----------
    spawnCar() {
      const hs = this.houses().filter((h) => this.adjacentRoad(h.x, h.y));
      if (hs.length < 2) return;
      const a = hs[(Math.random() * hs.length) | 0];
      let b = hs[(Math.random() * hs.length) | 0];
      if (a === b) return;
      const s = this.adjacentRoad(a.x, a.y), e = this.adjacentRoad(b.x, b.y);
      const path = BYC.astar(W, H, (x, y) => this.isRoad(x, y), s.x, s.y, e.x, e.y);
      if (!path || path.length < 3) return;
      // don't spawn on top of another car
      if (this.cars.some((c) => Math.abs(c.x - (s.x * T + 8)) < 8 && Math.abs(c.y - (s.y * T + 8)) < 8)) return;
      const color = (Math.random() * BYC.PAL.cars.length) | 0;
      const car = { id: this.carId++, from: a, to: b, path, i: 0, speed: 22 + Math.random() * 8, wait: 0, ghost: 0, dist: 0 };
      const p0 = this.waypoint(car, 0);
      car.x = p0.x; car.y = p0.y;
      car.sprite = this.add.image(car.x, car.y, 'car' + color).setDepth(5000);
      this.cars.push(car);
    }

    // Right-hand traffic: offset waypoint from tile centre toward the right of travel
    waypoint(car, i) {
      const P = car.path, t = P[i];
      const prev = P[i - 1] || null, next = P[i + 1] || null;
      const din = prev ? { x: t.x - prev.x, y: t.y - prev.y } : { x: next.x - t.x, y: next.y - t.y };
      const dout = next ? { x: next.x - t.x, y: next.y - t.y } : din;
      let ox = -din.y * 3, oy = din.x * 3;
      if (din.x !== dout.x || din.y !== dout.y) {
        if (din.x === -dout.x && din.y === -dout.y) { ox = 0; oy = 0; } // U-turn
        else { ox += -dout.y * 3; oy += dout.x * 3; }
      }
      return { x: t.x * T + 8 + ox, y: t.y * T + 8 + oy };
    }

    reroute(car) {
      const cur = car.path[Math.max(0, car.i - 1)];
      const e = this.adjacentRoad(car.to.x, car.to.y);
      if (!this.isRoad(cur.x, cur.y) || !e) return false;
      const path = BYC.astar(W, H, (x, y) => this.isRoad(x, y), cur.x, cur.y, e.x, e.y);
      if (!path) return false;
      car.path = path; car.i = Math.min(1, path.length - 1);
      return true;
    }

    onRoadRemoved(x, y) {
      for (const car of this.cars.slice()) {
        const here = car.path[Math.max(0, car.i - 1)];
        if (here.x === x && here.y === y) this.removeCar(car);
      }
    }

    removeCar(car) {
      car.sprite.destroy();
      this.cars.splice(this.cars.indexOf(car), 1);
      if (this.selected === car) this.select(null);
    }

    blocked(car, hx, hy) {
      for (const o of this.cars) {
        if (o === car) continue;
        const dx = o.x - car.x, dy = o.y - car.y;
        if (dx * dx + dy * dy > 100) continue;
        const ahead = dx * hx + dy * hy, side = Math.abs(dx * hy - dy * hx);
        if (ahead > 0 && ahead < 10 && side < 3) return true;
      }
      return false;
    }

    updateCars(dt) {
      for (const car of this.cars.slice()) {
        if (car.i >= car.path.length) { this.removeCar(car); continue; }
        const nt = car.path[car.i];
        if (!this.isRoad(nt.x, nt.y) && !this.reroute(car)) { this.removeCar(car); continue; }
        const wp = this.waypoint(car, car.i);
        const dx = wp.x - car.x, dy = wp.y - car.y, d = Math.hypot(dx, dy);
        if (d < 0.5) { car.i++; continue; }
        const hx = dx / d, hy = dy / d;
        car.ghost = Math.max(0, car.ghost - dt);
        if (!car.ghost && this.blocked(car, hx, hy)) {
          car.wait += dt;
          if (car.wait > 4) { car.ghost = 1.2; car.wait = 0; } // anti-deadlock
          continue;
        }
        car.wait = 0;
        const step = Math.min(d, car.speed * dt);
        car.x += hx * step; car.y += hy * step;
        car.dist += step;
        car.sprite.setPosition(car.x, car.y).setRotation(Math.atan2(hy, hx));
      }
    }

    selectCarAt(wx, wy) {
      let best = null, bd = 64;
      for (const c of this.cars) {
        const d = (c.x - wx) ** 2 + (c.y - wy) ** 2;
        if (d < bd) { bd = d; best = c; }
      }
      this.select(best);
    }

    select(car) {
      if (this.selected) this.selected.sprite.clearTint();
      this.selected = car;
      BYC.ui.carInfo(car, this);
    }

    drawSelection(time) {
      const g = this.pathGfx;
      g.clear();
      const car = this.selected;
      if (!car) return;
      const z = this.cameras.main.zoom;
      g.lineStyle(2 / z * 1.5, 0xe8c547, 0.95);
      g.beginPath();
      g.moveTo(car.x, car.y);
      for (let i = car.i; i < car.path.length; i++) { const p = this.waypoint(car, i); g.lineTo(p.x, p.y); }
      g.strokePath();
      const pulse = 5 + Math.sin(time / 150) * 1.5;
      g.lineStyle(1.5 / z * 1.5, 0xffffff, 1);
      g.strokeCircle(car.x, car.y, pulse);
      const dest = car.to;
      g.lineStyle(2 / z * 1.5, 0xe8c547, 0.6 + Math.sin(time / 120) * 0.4);
      g.strokeRect(dest.x * T, dest.y * T, T, T);
      BYC.ui.carInfo(car, this);
    }

    drawCursor() {
      const g = this.cursorGfx;
      g.clear();
      const h = this.hover;
      if (!h || this.tool === 'pan' || !this.inMap(h.x, h.y) || !this.sys.game.device.os.desktop) return;
      const cur = this.get(h.x, h.y);
      const ok = this.tool === 'road' ? cur !== HOUSE : this.tool === 'house' ? cur === EMPTY || cur === TREE : cur !== EMPTY;
      g.lineStyle(1.5 / this.cameras.main.zoom * 1.5, ok ? 0xf2d0a4 : 0xe04f3f, 1);
      g.strokeRect(h.x * T, h.y * T, T, T);
    }

    update(time, delta) {
      const dt = Math.min(delta, 50) / 1000;
      this.spawnTimer -= dt;
      const max = Math.min(70, Math.floor(this.houses().length * 0.5) + 2);
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 0.35;
        if (this.cars.length < max) this.spawnCar();
      }
      this.updateCars(dt);
      this.drawSelection(time);
      this.drawCursor();
      BYC.ui.stats(this);
    }
  }

  BYC.start = function () {
    BYC.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      backgroundColor: '#2b2333',
      pixelArt: true,
      roundPixels: false,
      scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
      input: { activePointers: 3 },
      scene: [CityScene],
    });
  };
  BYC.TILES = { EMPTY, ROAD, HOUSE, TREE };
})();
