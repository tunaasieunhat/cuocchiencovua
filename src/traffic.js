// Traffic: vehicles on A* routes, right-hand lanes, traffic lights, roundabouts, jam log
(function () {
  const BYC = window.BYC;
  const T = BYC.TILE, C = BYC.CFG;
  const LIGHT = 2, RB = 1;
  const TAU = Math.PI * 2;

  Object.assign(BYC.City.prototype, {
    // ---------- lights: 12 s cycle, NS green 5s, yellow 1s, EW green 5s, yellow 1s ----------
    lightState(x, y) {
      const t = ((this.lightClock || 0) + ((x * 3 + y * 5) % 12)) % 12;
      if (t < 5) return { ns: 'g', ew: 'r' };
      if (t < 6) return { ns: 'y', ew: 'r' };
      if (t < 11) return { ns: 'r', ew: 'g' };
      return { ns: 'r', ew: 'y' };
    },

    findPath(a, b) {
      const W = this.W, H = this.H, rk = this.s.rk;
      return BYC.astar(W, H, (x, y) => this.isRoad(x, y), a.x, a.y, b.x, b.y,
        (x, y) => { const k = rk[y * W + x]; return k === LIGHT ? 1.6 : k === RB ? 1.3 : 1; });
    },

    // Waypoints along a tile path, offset to the right-hand lane; roundabouts get an arc
    buildWps(path) {
      const wps = [];
      for (let i = 0; i < path.length; i++) {
        const t = path[i], prev = path[i - 1], next = path[i + 1];
        const din = prev ? { x: t.x - prev.x, y: t.y - prev.y } : next ? { x: next.x - t.x, y: next.y - t.y } : { x: 1, y: 0 };
        const dout = next ? { x: next.x - t.x, y: next.y - t.y } : din;
        const cx = t.x * T + 8, cy = t.y * T + 8;
        if (prev && next && this.s.rk[t.y * this.W + t.x] === RB && !(din.x === -dout.x && din.y === -dout.y)) {
          const pin = { x: -din.x * 6 - din.y * 3, y: -din.y * 6 + din.x * 3 };
          const pout = { x: dout.x * 6 - dout.y * 3, y: dout.y * 6 + dout.x * 3 };
          const aIn = Math.atan2(pin.y, pin.x);
          let aOut = Math.atan2(pout.y, pout.x);
          while (aOut >= aIn) aOut -= TAU;
          wps.push({ x: cx + pin.x, y: cy + pin.y, ti: i });
          for (let a = aIn - 0.45; a > aOut + 0.2; a -= 0.45) wps.push({ x: cx + Math.cos(a) * 5.5, y: cy + Math.sin(a) * 5.5, ti: i });
          wps.push({ x: cx + pout.x, y: cy + pout.y, ti: i });
          continue;
        }
        let ox = -din.y * 3, oy = din.x * 3;
        if (din.x !== dout.x || din.y !== dout.y) {
          if (din.x === -dout.x && din.y === -dout.y) { ox = 0; oy = 0; }
          else { ox += -dout.y * 3; oy += dout.x * 3; }
        }
        wps.push({ x: cx + ox, y: cy + oy, ti: i });
      }
      return wps;
    },

    // opts: {kind, tex, speed, from:{x,y,name}, to:{x,y,name,id}, start, end, job}
    spawnVehicle(opts) {
      if (!opts.start || !opts.end) return null;
      const path = this.findPath(opts.start, opts.end);
      if (!path) return null;
      const wps = this.buildWps(path);
      if (this.cars.some((c) => Math.abs(c.x - wps[0].x) < 7 && Math.abs(c.y - wps[0].y) < 7) && opts.kind === 'car') return null;
      const car = Object.assign({ id: this.carId++, path, wps, wi: 0, wait: 0, ghost: 0, jam: false, x: wps[0].x, y: wps[0].y, born: this.s.minute }, opts);
      car.sprite = this.add.image(car.x, car.y, car.tex).setDepth(50);
      car.hl = this.add.image(car.x, car.y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(7100).setScale(0.45).setAlpha(0.6).setVisible(false);
      if (wps[1]) car.sprite.setRotation(Math.atan2(wps[1].y - car.y, wps[1].x - car.x));
      this.cars.push(car);
      return car;
    },

    removeCar(car, arrived) {
      const k = this.cars.indexOf(car);
      if (k < 0) return;
      this.cars.splice(k, 1);
      car.sprite.destroy(); car.hl.destroy();
      if (this.selected === car) this.select(null);
      if (this.onVehicleGone) this.onVehicleGone(car, !!arrived);
    },

    reroute(car) {
      const here = { x: Math.floor(car.x / T), y: Math.floor(car.y / T) };
      const start = this.isRoad(here.x, here.y) ? here : car.path[Math.min(car.wps[Math.min(car.wi, car.wps.length - 1)].ti, car.path.length - 1)];
      if (!this.isRoad(car.end.x, car.end.y)) {
        const tgt = car.to && this.bldAt(car.to.x, car.to.y);
        const alt = tgt ? this.adjacentRoad(tgt.x, tgt.y) : null;
        if (!alt) return false;
        car.end = alt;
      }
      if (!start || !this.isRoad(start.x, start.y)) return false;
      const path = this.findPath(start, car.end);
      if (!path) return false;
      car.path = path;
      car.wps = this.buildWps(path);
      car.wi = 0;
      while (car.wi < car.wps.length - 1 && car.wps[car.wi].ti === 0 && path.length > 1) car.wi++;
      return true;
    },

    onRoadChanged(x, y) {
      this.lightsDirty = true;
      for (const car of this.cars.slice()) {
        const from = car.wps[Math.min(car.wi, car.wps.length - 1)].ti;
        let hit = false;
        for (let i = Math.max(0, from - 1); i < car.path.length && !hit; i++) {
          const p = car.path[i];
          if (Math.abs(p.x - x) + Math.abs(p.y - y) <= 1) hit = true;
        }
        if (hit && !this.reroute(car)) this.removeCar(car);
      }
    },

    select(car) {
      this.selected = car;
      BYC.ui.carInfo(this, car);
    },

    // ---------- commuters ----------
    spawnCommuter() {
      const c = this.cc;
      if (!c || !c.homes.length || !c.dests.length) return;
      const h = c.homes[(Math.random() * c.homes.length) | 0];
      const d = c.dests[(Math.random() * c.dests.length) | 0];
      const hr = (this.s.minute / 60) % 24;
      const toWork = hr < 13; // mornings: home → work/shop, afternoons: back home
      const a = toWork ? h : d, b = toWork ? d : h;
      if (a === b) return;
      this.spawnVehicle({
        kind: 'car', tex: 'car' + ((Math.random() * BYC.PAL.cars.length) | 0), speed: 22 + Math.random() * 8,
        from: { x: a.x, y: a.y, name: a.name }, to: { x: b.x, y: b.y, name: b.name, id: b.id },
        start: this.adjacentRoad(a.x, a.y), end: this.adjacentRoad(b.x, b.y),
      });
    },

    trafficFactor() {
      const hr = (this.s.minute / 60) % 24;
      if (hr >= 6 && hr < 9) return 1;
      if (hr >= 16 && hr < 19) return 1;
      if (hr >= 9 && hr < 16) return 0.55;
      if (hr >= 19 && hr < 23) return 0.35;
      return 0.1;
    },

    blocked(car, hx, hy) {
      const reach = car.kind === 'car' ? 10 : 12;
      for (const o of this.cars) {
        if (o === car || o.yielding) continue;
        const dx = o.x - car.x, dy = o.y - car.y;
        if (dx * dx + dy * dy > reach * reach) continue;
        const ahead = dx * hx + dy * hy, side = Math.abs(dx * hy - dy * hx);
        if (ahead > 0 && ahead < reach && side < 3.2) return true;
      }
      return false;
    },

    reportJam(x, y) {
      const s = this.s, now = s.minute;
      const e = s.jams.find((j) => j.x === x && j.y === y && now - j.last < 60);
      if (e) { e.n++; e.last = now; }
      else {
        s.jams.unshift({ minute: now, last: now, x, y, n: 1 });
        if (s.jams.length > 60) s.jams.pop();
        BYC.ui.jamBadge(this);
      }
      this.jamMarks = this.jamMarks || new Map();
      this.jamMarks.set(x + ',' + y, 25);
    },

    trafficUpdate(dt, real) {
      if (dt <= 0) { this.cars.forEach((c) => c.hl.setVisible(this.night)); return; }
      this.lightClock = (this.lightClock || 0) + dt;
      // commuter spawning
      this.spawnT = (this.spawnT || 0) - dt;
      if (this.spawnT <= 0) {
        this.spawnT = 0.3;
        const pop = this.s.stats.pop;
        const target = Math.min(90, Math.floor(pop * 0.22 * this.trafficFactor()));
        const n = this.cars.reduce((a, c) => a + (c.kind === 'car'), 0);
        if (n < target) this.spawnCommuter();
      }
      if (this.jamMarks) for (const [k, v] of this.jamMarks) { if (v - dt <= 0) this.jamMarks.delete(k); else this.jamMarks.set(k, v - dt); }

      const n = Math.ceil(dt / 0.05);
      for (let k = 0; k < n; k++) this.moveCars(dt / n);
    },

    moveCars(dt) {
      const W = this.W;
      for (const car of this.cars.slice()) {
        if (car.wi >= car.wps.length) { this.removeCar(car, true); continue; }
        const wp = car.wps[car.wi], nt = car.path[wp.ti];
        if (!this.isRoad(nt.x, nt.y)) { if (!this.reroute(car)) this.removeCar(car); continue; }
        const dx = wp.x - car.x, dy = wp.y - car.y, d = Math.hypot(dx, dy);
        if (d < 0.6) { car.wi++; continue; }
        const hx = dx / d, hy = dy / d;
        const curX = Math.floor(car.x / T), curY = Math.floor(car.y / T);
        const entering = curX !== nt.x || curY !== nt.y;
        const k = this.s.rk[nt.y * W + nt.x];
        const dc = Math.hypot(nt.x * T + 8 - car.x, nt.y * T + 8 - car.y);
        let hold = false;
        car.yielding = false;
        car.ghost = Math.max(0, car.ghost - dt);
        if (entering && dc < 13.5 && dc > 9 && car.kind !== 'fire') {
          if (k === LIGHT && wp.ti > 0) {
            const pv = car.path[wp.ti - 1];
            const st = this.lightState(nt.x, nt.y);
            const sig = pv.x !== nt.x ? st.ew : st.ns;
            if (sig === 'r' || (sig === 'y' && dc > 11)) { hold = true; car.atLight = true; }
          } else if (k === RB) {
            for (const o of this.cars) {
              if (o === car) continue;
              if (Math.floor(o.x / T) === nt.x && Math.floor(o.y / T) === nt.y && Math.hypot(o.x - car.x, o.y - car.y) < 11) { hold = true; car.yielding = true; break; }
            }
          }
        }
        if (!hold && !car.ghost && car.kind !== 'fire' && this.blocked(car, hx, hy)) hold = true;
        if (hold && !car.ghost) {
          car.wait += dt;
          if (car.wait > 10 && !car.jam && !car.atLight) { car.jam = true; this.reportJam(curX, curY); }
          if (car.wait > 14) { car.ghost = 1.5; car.wait = 0; } // break rare deadlocks
          continue;
        }
        if (!hold) car.atLight = false;
        car.wait = 0; car.jam = false;
        const step = Math.min(d, car.speed * dt);
        car.x += hx * step; car.y += hy * step;
        car.sprite.setPosition(car.x, car.y).setRotation(Math.atan2(hy, hx));
        car.hl.setPosition(car.x + hx * 7, car.y + hy * 7).setVisible(this.night);
      }
    },

    // ---------- overlays ----------
    drawTrafficOverlays(time) {
      const W = this.W, H = this.H, z = this.cameras.main.zoom;
      if (this.lightsDirty || !this.tLights) {
        this.tLights = [];
        for (let i = 0; i < W * H; i++) if (this.grid[i] === 1 && this.s.rk[i] === LIGHT) this.tLights.push({ x: i % W, y: (i / W) | 0 });
        this.lightsDirty = false;
      }
      const g = this.lightGfx;
      g.clear();
      const col = { g: 0x5fd36a, y: 0xf2c14e, r: 0xe04f3f };
      for (const l of this.tLights) {
        const st = this.lightState(l.x, l.y), x = l.x * T, y = l.y * T;
        g.fillStyle(0x2a2433, 1);
        g.fillRect(x - 1, y - 1, 4, 4); g.fillRect(x + 13, y + 13, 4, 4); g.fillRect(x + 13, y - 1, 4, 4); g.fillRect(x - 1, y + 13, 4, 4);
        g.fillStyle(col[st.ns], 1); g.fillRect(x, y, 2, 2); g.fillRect(x + 14, y + 14, 2, 2);
        g.fillStyle(col[st.ew], 1); g.fillRect(x + 14, y, 2, 2); g.fillRect(x, y + 14, 2, 2);
      }
      // jam markers
      if (this.jamMarks) {
        const a = 0.45 + Math.sin(time / 160) * 0.35;
        g.lineStyle(2 / z * 1.5, 0xe04f3f, a);
        for (const k of this.jamMarks.keys()) { const [x, y] = k.split(',').map(Number); g.strokeRect(x * T + 1, y * T + 1, T - 2, T - 2); }
      }
      // selected route
      const p = this.pathGfx;
      p.clear();
      const car = this.selected;
      if (!car) return;
      p.lineStyle(3 / z, 0xe8c547, 0.95);
      p.beginPath(); p.moveTo(car.x, car.y);
      for (let i = car.wi; i < car.wps.length; i++) p.lineTo(car.wps[i].x, car.wps[i].y);
      p.strokePath();
      p.lineStyle(2 / z, 0xffffff, 1);
      p.strokeCircle(car.x, car.y, 6 + Math.sin(time / 150) * 1.5);
      if (car.to) {
        p.lineStyle(3 / z, 0xe8c547, 0.6 + Math.sin(time / 120) * 0.4);
        p.strokeRect(car.to.x * T, car.to.y * T, T, T);
      }
      BYC.ui.carInfo(this, car, true);
    },
  });
})();
