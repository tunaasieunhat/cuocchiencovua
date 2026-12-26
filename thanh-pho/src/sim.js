// Simulation: economy, supply chain, power, demand, happiness, fires, elections, ledger
(function () {
  const BYC = window.BYC;
  const T = BYC.TILE, C = BYC.CFG;
  const { ROAD, BLD, RUBBLE } = BYC.TT;

  BYC.CATS = {
    taxR: 'Thuế nhà ở', taxC: 'Thuế thương mại', taxI: 'Thuế công nghiệp',
    grant: 'Trợ cấp & quyên góp', build: 'Chi phí xây dựng', upkeep: 'Bảo trì',
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  Object.assign(BYC.City.prototype, {
    simInit() {
      this.lastHour = Math.floor(this.s.minute / 60);
      this.lastDay = this.day();
      this.recalc();
      this.computeDemand();
    },
    day() { return Math.floor(this.s.minute / 1440) + 1; },
    blds() { return Object.values(this.s.bld); },

    // ---------- ledger ----------
    book(cat, amount, rec, label) {
      if (!amount) return;
      const d = this.day(), L = this.s.ledger;
      const e = (L[d] = L[d] || { cat: {}, fac: {} });
      e.cat[cat] = (e.cat[cat] || 0) + amount;
      if (rec) {
        const f = (e.fac[rec.id] = e.fac[rec.id] || { n: rec.name, t: rec.type, a: 0 });
        f.a += amount;
      }
    },
    earn(cat, amount, rec) { this.s.money += amount; this.book(cat, amount, rec); },

    // ---------- derived data: access, power, lists ----------
    recalc() {
      const s = this.s, W = this.W, H = this.H;
      // roads connected to the outside highway
      const conn = new Uint8Array(W * H);
      const q = [BYC.EDGE];
      if (this.isRoad(BYC.EDGE.x, BYC.EDGE.y)) conn[BYC.EDGE.y * W + BYC.EDGE.x] = 1; else q.length = 0;
      while (q.length) {
        const p = q.pop();
        for (const [dx, dy] of BYC.DIRS) {
          const x = p.x + dx, y = p.y + dy;
          if (this.isRoad(x, y) && !conn[y * W + x]) { conn[y * W + x] = 1; q.push({ x, y }); }
        }
      }
      this.conn = conn;
      let cap = 0, use = 0, pop = 0, jobs = 0, roads = 0;
      const list = this.blds().sort((a, b) => a.id - b.id);
      for (let i = 0; i < W * H; i++) if (this.grid[i] === ROAD) roads++;
      for (const b of list) {
        const r = this.adjacentRoad(b.x, b.y);
        b.access = !!r;
        b.road = r;
        b.outside = !!(r && conn[r.y * W + r.x]);
        const def = BYC.B[b.type];
        if (def.supply && !b.fire) cap += def.supply;
      }
      const prio = (b) => (b.type === 'house' ? 1 : 0);
      for (const b of list.slice().sort((p, q) => prio(p) - prio(q) || p.id - q.id)) {
        const def = BYC.B[b.type];
        if (!def.power) { b.powered = true; continue; }
        b.powered = use + def.power <= cap + 1e-6;
        use += def.power;
        if (b.type === 'house') pop += b.pop;
        else if (b.access && def.jobs) jobs += def.jobs;
      }
      for (const b of list) if (!BYC.B[b.type].power && BYC.B[b.type].jobs && b.access) jobs += BYC.B[b.type].jobs;
      s.stats = { pop, jobs, workers: Math.round(pop * 0.6), powerUse: use, powerCap: cap, roads, count: list.length };
      this.cc = {
        homes: list.filter((b) => b.type === 'house' && b.access && b.pop > 0),
        dests: list.filter((b) => b.type !== 'house' && b.access && b.type !== 'solar'),
        list,
      };
      this.dirty = false;
    },

    eff(b) {
      if (!b.access || !b.powered || b.fire) return 0;
      const st = this.s.stats;
      const emp = st.jobs ? Math.min(1, st.workers / st.jobs) : 0;
      const z = BYC.B[b.type].zone;
      const dmd = z ? this.s.demand[z] : 50;
      return emp * (0.6 + 0.4 * dmd / 100);
    },

    // ---------- per-frame ----------
    simUpdate(dt, real) {
      if (this.dirty) this.recalc();
      const hour = Math.floor(this.s.minute / 60);
      while (this.lastHour < hour) { this.lastHour++; this.hourTick(); }
      const d = this.day();
      if (d !== this.lastDay) { this.lastDay = d; this.dayTick(); }
      this.updateFires(dt);
      this.updateFx(real);
    },

    hourTick() {
      const s = this.s;
      this.recalc();
      const list = this.cc.list, st = s.stats;
      const tax = s.taxes;
      const shops = list.filter((b) => (b.type === 'shop' || b.type === 'cafe') && b.access);
      const perShop = shops.length ? st.pop / shops.length : 0;

      for (const b of list) {
        const e = this.eff(b);
        switch (b.type) {
          case 'house': {
            const before = b.pop;
            if (!b.access) b.pop = Math.max(0, b.pop - 1);
            else if (!b.powered) { if (Math.random() < 0.3) b.pop = Math.max(0, b.pop - 1); }
            else if (b.pop < C.housePop && Math.random() < (s.demand.R - 30) / 70) b.pop++;
            else if (s.demand.R < 20 && Math.random() < 0.15) b.pop = Math.max(0, b.pop - 1);
            if ((before === 0) !== (b.pop === 0)) { this.refreshSprite(b.x, b.y); this.dirty = true; }
            if (b.pop) this.earn('taxR', b.pop * C.resTax * tax.R, b);
            break;
          }
          case 'shop': {
            const sold = Math.min(Math.floor(b.st.goods), Math.round(3 * e), Math.floor(perShop / 5) + (perShop > 0 ? 1 : 0));
            if (sold > 0) {
              b.st.goods -= sold;
              this.earn('taxC', sold * C.goodsPrice * tax.C / 100, b);
            }
            if (b.st.goods + b.inc.goods < 1 && b.outside && !b.importing && s.minute - (b.lastImport || -1e9) > 360 && this.truckCount() < 30) { b.lastImport = s.minute; this.dispatchImport(b); }
            break;
          }
          case 'cafe': {
            const cups = Math.min(4 * e, perShop / 5);
            const rev = cups * 50;
            if (rev > 0) {
              this.earn('taxC', rev * tax.C / 100, b);
              s.personal += rev * (1 - tax.C / 100) * 0.6;
              b.profitToday = (b.profitToday || 0) + rev * (1 - tax.C / 100) * 0.6;
            }
            break;
          }
          case 'ironmine': case 'stonemine':
            b.st[b.type === 'ironmine' ? 'iron' : 'stone'] = Math.min(16, (b.st[b.type === 'ironmine' ? 'iron' : 'stone'] || 0) + e * 2);
            break;
          case 'factory': {
            const batch = e > 0 ? Math.min(Math.floor(b.st.iron), Math.floor(b.st.stone), 2) : 0;
            if (batch > 0) {
              b.st.iron -= batch; b.st.stone -= batch;
              b.st.goods = Math.min(16, b.st.goods + batch * 2 * Math.max(e, 0.4));
            }
            break;
          }
        }
      }
      for (const b of list) {
        if (b.out > 0 || !b.access) continue;
        if (b.type === 'ironmine' && b.st.iron >= 4) this.dispatchOre(b, 'iron');
        if (b.type === 'stonemine' && b.st.stone >= 4) this.dispatchOre(b, 'stone');
        if (b.type === 'factory' && b.st.goods >= 4) this.dispatchGoods(b);
      }

      // upkeep
      let up = (st.roads * C.roadUpkeepPerDay) / 24;
      for (const b of list) up += (BYC.B[b.type].upkeep || 0) / 24;
      if (up) { s.money -= up; this.book('upkeep', -up); }

      this.maybeIgnite();
      this.computeDemand();
      this.computeHappiness();
      if (st.powerUse > st.powerCap && this.lastPowerWarn !== this.day()) {
        this.lastPowerWarn = this.day();
        BYC.ui.toast(`Thiếu điện! Cần ${st.powerUse.toFixed(1)} MW, chỉ có ${st.powerCap} MW`, 'warn');
      }
      if (s.money < 0 && this.lastDebtWarn !== this.day()) {
        this.lastDebtWarn = this.day();
        BYC.ui.toast('Ngân sách đang âm, không thể xây thêm!', 'warn');
      }
      this.dirty = true;
    },

    dayTick() {
      const s = this.s, d = this.day();
      // keep 30 days of ledger
      for (const k in s.ledger) if (+k < d - 30) delete s.ledger[k];
      this.blds().forEach((b) => (b.profitToday = 0));
      this.burnedToday = 0;
      if (!s.electionsOff && (d - 1) % C.termDays === 0 && d > 1) this.holdElection();
      else if (!s.electionsOff && d % C.termDays === 0) BYC.ui.toast('Bầu cử sẽ diễn ra vào đầu ngày mai. Hãy giữ dân hài lòng!', 'info');
      this.autosave();
    },

    // ---------- supply chain ----------
    truckCount() { return this.cars.reduce((a, c) => a + (c.kind === 'truck'), 0); },

    truck(src, dst, res, qty, price, tex) {
      if (this.truckCount() >= 40) return false;
      const end = dst ? dst.road : BYC.EDGE;
      const car = this.spawnVehicle({
        kind: 'truck', tex, speed: 18,
        from: { x: src.x, y: src.y, name: src.name },
        to: dst ? { x: dst.x, y: dst.y, name: dst.name, id: dst.id } : { x: BYC.EDGE.x, y: BYC.EDGE.y, name: 'Xuất khẩu (ngoại thành)' },
        start: src.road, end,
        job: { type: 'deliver', res, qty, src: src.id, dst: dst ? dst.id : null, price },
      });
      if (!car) return false;
      src.st[res] -= qty; src.out++;
      if (dst) dst.inc[res] += qty;
      return true;
    },

    dispatchOre(b, res) {
      const facs = this.cc.list.filter((f) => f.type === 'factory' && f.access && f.st[res] + f.inc[res] < 10)
        .sort((p, q) => dist(p, b) - dist(q, b)).slice(0, 3);
      for (const f of facs) if (this.truck(b, f, res, 4, C.orePrice, 'truck_' + res)) return;
      if (b.outside) this.truck(b, null, res, 4, C.orePrice, 'truck_' + res);
    },

    dispatchGoods(b) {
      const shops = this.cc.list.filter((f) => f.type === 'shop' && f.access && f.st.goods + f.inc.goods < 6)
        .sort((p, q) => (p.st.goods + p.inc.goods) - (q.st.goods + q.inc.goods) || dist(p, b) - dist(q, b)).slice(0, 3);
      for (const f of shops) if (this.truck(b, f, 'goods', 4, C.factoryPrice * C.localBonus, 'truck_goods')) return;
      if (b.outside) this.truck(b, null, 'goods', 4, C.factoryPrice, 'truck_goods');
    },

    dispatchImport(shop) {
      const car = this.spawnVehicle({
        kind: 'truck', tex: 'truck_import', speed: 18,
        from: { x: BYC.EDGE.x, y: BYC.EDGE.y, name: 'Nhập khẩu (ngoại thành)' },
        to: { x: shop.x, y: shop.y, name: shop.name, id: shop.id },
        start: BYC.EDGE, end: shop.road,
        job: { type: 'import', qty: 4, dst: shop.id },
      });
      if (car) { shop.inc.goods += 4; shop.importing = true; }
    },

    onVehicleGone(car, arrived) {
      const j = car.job;
      if (!j) return;
      if (j.type === 'deliver') {
        const src = this.byId.get(j.src), dst = j.dst ? this.byId.get(j.dst) : null;
        if (src) src.out = Math.max(0, src.out - 1);
        if (dst) dst.inc[j.res] = Math.max(0, dst.inc[j.res] - j.qty);
        if (arrived && (j.dst === null || dst)) {
          if (dst) dst.st[j.res] += j.qty;
          const revenue = j.qty * j.price;
          if (src) {
            src.sales = (src.sales || 0) + revenue;
            this.earn('taxI', revenue * this.s.taxes.I / 100, src);
          }
        } else if (!arrived && src) src.st[j.res] += j.qty;
      } else if (j.type === 'import') {
        const dst = this.byId.get(j.dst);
        if (dst) { dst.inc.goods = Math.max(0, dst.inc.goods - j.qty); dst.importing = false; if (arrived) dst.st.goods += j.qty; }
      } else if (j.type === 'fire') {
        const st = this.byId.get(j.st), tgt = this.byId.get(j.dst);
        if (st) st.busy = false;
        if (tgt && tgt.fire) {
          if (arrived) {
            tgt.fire = null;
            this.dirty = true;
            BYC.ui.toast(`Đã dập tắt đám cháy tại ${tgt.name}`, 'good');
            BYC.sfx.coin();
          } else tgt.fire.truck = false;
        }
      }
    },

    // ---------- fires ----------
    covered(b) {
      return this.cc.list.some((f) => f.type === 'fire' && f.access && dist(f, b) <= C.fireRadius);
    },
    maybeIgnite() {
      if (this.s.minute < 1440 + 8 * 60) return; // grace period on day 1
      for (const b of this.cc.list) {
        if (b.fire || b.type === 'park' || b.type === 'solar') continue;
        const base = b.type === 'factory' || b.type === 'coal' ? 0.0025 : b.type === 'house' && !b.pop ? 0.0002 : 0.0008;
        if (Math.random() < base * (this.covered(b) ? 0.35 : 1)) this.ignite(b);
      }
    },
    ignite(b) {
      b.fire = { left: C.fireDuration, truck: false, retry: 0 };
      this.dirty = true;
      BYC.sfx.alarm();
      const covered = this.covered(b);
      BYC.ui.toast(`🔥 Cháy tại ${b.name}!` + (covered ? ' Xe cứu hỏa đang tới.' : ' Không có trạm cứu hỏa gần đó!'), 'fire', { x: b.x, y: b.y });
    },
    updateFires(dt) {
      if (dt <= 0) return;
      for (const b of this.cc.list) {
        if (!b.fire) continue;
        b.fire.left -= dt;
        if (!b.fire.truck && (b.fire.retry -= dt) <= 0) {
          b.fire.retry = 2;
          const stations = this.cc.list.filter((f) => f.type === 'fire' && f.access && !f.busy && !f.fire && dist(f, b) <= C.fireRadius)
            .sort((p, q) => dist(p, b) - dist(q, b));
          for (const f of stations) {
            const end = this.adjacentRoad(b.x, b.y);
            const car = end && this.spawnVehicle({
              kind: 'fire', tex: 'firetruck', speed: 38,
              from: { x: f.x, y: f.y, name: f.name }, to: { x: b.x, y: b.y, name: b.name, id: b.id },
              start: f.road, end, job: { type: 'fire', st: f.id, dst: b.id },
            });
            if (car) { f.busy = true; b.fire.truck = true; break; }
          }
        }
        if (b.fire && b.fire.left <= 0) this.burnDown(b);
      }
    },
    burnDown(b) {
      const i = b.y * this.W + b.x;
      BYC.ui.toast(`${b.name} đã cháy rụi!`, 'warn', { x: b.x, y: b.y });
      BYC.sfx.bulldoze();
      this.burnedToday = (this.burnedToday || 0) + 1;
      // clear undo history: the map changed outside the player's actions
      this.undoStack = []; this.redoStack = []; BYC.ui.refreshUndo(this);
      this.setState(i, { t: RUBBLE, v: 0, k: 0, b: null });
    },

    // ---------- visual effects: flames, countdown, smoke ----------
    destroyRuntime(rt) { ['flame', 'label', 'glow'].forEach((k) => rt[k] && rt[k].destroy()); },
    updateFx(real) {
      this.fxT = (this.fxT || 0) + real;
      const frame = Math.floor(this.fxT * 8) % 3;
      for (const b of this.cc.list) {
        let rt = this.rt.get(b.id);
        if (b.fire) {
          if (!rt) { rt = {}; this.rt.set(b.id, rt); }
          if (!rt.flame) {
            rt.flame = this.add.image(b.x * T, b.y * T - 2, 'flame0').setOrigin(0).setDepth(7200);
            rt.glow = this.add.image(b.x * T + 8, b.y * T + 8, 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(7190).setTint(0xff8040).setScale(1.4);
            rt.label = this.add.text(b.x * T + 8, b.y * T - 4, '', {
              fontFamily: 'Trebuchet MS, sans-serif', fontSize: '7px', fontStyle: 'bold', color: '#fff3b0', backgroundColor: '#c8553d', padding: { x: 2, y: 1 },
            }).setOrigin(0.5, 1).setDepth(7300).setResolution(8);
          }
          rt.flame.setTexture('flame' + frame);
          rt.glow.setAlpha(0.6 + Math.sin(this.fxT * 12) * 0.2);
          rt.label.setText('🔥 ' + Math.max(0, Math.ceil(b.fire.left)) + 's');
        } else if (rt && rt.flame) { this.destroyRuntime(rt); this.rt.delete(b.id); rt = null; }
        // chimney smoke
        if (BYC.B[b.type].smoke && this.speed > 0 && b.powered && b.access) {
          b._smoke = (b._smoke || Math.random()) - real * this.speed;
          if (b._smoke <= 0) {
            b._smoke = 1.4;
            const p = this.add.image(b.x * T + 13, b.y * T, 'smoke').setDepth(6000).setAlpha(0.8);
            this.tweens.add({ targets: p, y: p.y - 12, x: p.x + 4, alpha: 0, scale: 2.2, duration: 2200 / this.speed, onComplete: () => p.destroy() });
          }
        }
      }
    },

    // ---------- demand & happiness ----------
    computeDemand() {
      const s = this.s, st = s.stats, L = this.cc ? this.cc.list : [];
      const n = (t) => L.filter((b) => b.type === t).length;
      const shops = n('shop') + n('cafe'), facs = n('factory'), mines = n('ironmine') + n('stonemine');
      let R = st.pop === 0 ? 80 : 50 + clamp((st.jobs - st.workers) * 1.5, -35, 35) + (s.happy - 50) * 0.4 - (s.taxes.R - 9) * 3;
      if (st.powerCap === 0) R = Math.min(R, 40);
      let Cd = st.pop === 0 ? 10 : 50 + (st.pop / 18 - shops) * 10 - (s.taxes.C - 9) * 3;
      let I = (shops === 0 && facs === 0) ? 25 : 50 + (n('shop') * 0.4 - facs) * 15 + (facs * 2 - mines) * 6 + (st.workers - st.jobs) * 0.3 - (s.taxes.I - 9) * 3;
      s.demand = { R: clamp(Math.round(R), 0, 100), C: clamp(Math.round(Cd), 0, 100), I: clamp(Math.round(I), 0, 100) };
    },

    computeHappiness() {
      const s = this.s, st = s.stats, L = this.cc.list;
      const houses = L.filter((b) => b.type === 'house' && b.pop > 0);
      const near = (types, r) => {
        const fs = L.filter((b) => types.includes(b.type) && b.access);
        if (!houses.length) return 0;
        return houses.filter((h) => fs.some((f) => dist(f, h) <= r)).length / houses.length;
      };
      const parts = [];
      const add = (label, v) => parts.push({ label, v: Math.round(v) });
      const avgTax = (s.taxes.R + s.taxes.C + s.taxes.I) / 3;
      add('Thuế suất', -(avgTax - 9) * 2.5);
      if (st.powerUse > 0) add('Điện', st.powerCap < st.powerUse ? -25 * (1 - st.powerCap / st.powerUse) : 5);
      if (st.pop > 0) {
        const u = Math.max(0, (st.workers - st.jobs) / st.workers);
        add('Việc làm', u < 0.05 ? 6 : -u * 30);
        add('Cứu hỏa', near(['fire'], C.fireRadius) * 12 - 6);
        add('Công viên', near(['park'], 6) * 10);
        add('Mua sắm', near(['shop', 'cafe'], 10) * 8 - 3);
        add('Ô nhiễm', -near(['factory', 'coal', 'ironmine', 'stonemine'], 3) * 10);
      }
      const recentJams = s.jams.filter((j) => s.minute - j.last < 1440).length;
      if (recentJams) add('Kẹt xe', -Math.min(12, recentJams * 1.5));
      const fires = L.filter((b) => b.fire).length + (this.burnedToday || 0);
      if (fires) add('Hỏa hoạn', -4 * fires);
      const cafes = L.filter((b) => b.type === 'cafe').length;
      if (cafes) add('Dư luận về DN Thị trưởng', -2 * cafes);
      if (this.donateBoost) { add('Quyên góp', this.donateBoost); this.donateBoost = Math.max(0, this.donateBoost - 0.5); }
      const target = clamp(55 + parts.reduce((a, p) => a + p.v, 0), 0, 100);
      s.happy += (target - s.happy) * 0.25;
      s.happyParts = parts;
      s.happyTarget = Math.round(target);
    },

    // ---------- mayor ----------
    setTax(k, v) { this.s.taxes[k] = clamp(Math.round(v), 0, 20); this.computeDemand(); },
    donate(amount) {
      if (this.s.personal < amount) { BYC.ui.toast('Không đủ tiền cá nhân', 'warn'); return BYC.sfx.error(); }
      this.s.personal -= amount;
      this.earn('grant', amount, null);
      this.donateBoost = Math.min(10, (this.donateBoost || 0) + 3);
      BYC.ui.toast(`Thị trưởng quyên góp ${BYC.fmtMoney(amount)} cho ngân sách`, 'good');
      BYC.sfx.coin();
    },

    holdElection() {
      const s = this.s;
      const contested = s.stats.pop >= 20;
      const vote = contested ? clamp(Math.round(s.happy + (Math.random() * 12 - 6)), 0, 100) : 100;
      const win = vote >= 50;
      s.lastVote = { day: this.day(), vote, win };
      if (win) {
        s.term++;
        const grant = 2000 * s.term;
        this.earn('grant', grant, null);
        BYC.sfx.win();
        BYC.ui.election(this, { win, vote, grant, contested });
      } else {
        BYC.sfx.lose();
        this.speed = 0;
        BYC.ui.election(this, { win, vote });
      }
    },
  });
})();
