// DOM UI: top bar, toolbar, panels, toasts, modals, tutorial
(function () {
  const BYC = window.BYC;
  const C = BYC.CFG;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = BYC.fmtMoney;

  let scene = null, lastTick = 0, panel = null, reportFilter = 'today', openGroup = null, seenJams = 0;
  const ALL_TOOLS = {};
  BYC.TOOLBAR.forEach((t) => (t.items ? t.items.forEach((i) => (ALL_TOOLS[i] = t.id)) : (ALL_TOOLS[t.id] = t.id)));

  function toolName(id) { return (BYC.B[id] || BYC.SPECIAL[id] || {}).name || (BYC.TOOLBAR.find((t) => t.id === id) || {}).label || id; }
  function toolIcon(id) {
    if (BYC.B[id]) return BYC.B[id].tex + '0';
    if (id === 'roundabout') return 'rb15';
    if (id === 'light') return 'icon_light';
    return (BYC.TOOLBAR.find((t) => t.id === id) || {}).icon;
  }
  function toolCost(id) {
    if (BYC.B[id]) return BYC.B[id].cost;
    if (BYC.SPECIAL[id]) return BYC.SPECIAL[id].cost;
    return id === 'road' ? C.roadCost : null;
  }
  const icon = (key) => `<img class="px" src="${BYC.texURL(scene, key)}" alt="">`;

  const ui = (BYC.ui = {
    bind(s) {
      scene = s;
      $$('[data-icon]').forEach((img) => (img.src = BYC.texURL(s, img.dataset.icon)));
      this.buildToolbar();
      $$('#speed button').forEach((b) => (b.onclick = () => { scene.speed = +b.dataset.speed; BYC.sfx.click(); this.refreshSpeed(); }));
      $('#b-new').onclick = () => this.confirm('Bắt đầu thành phố mới?', 'Thành phố hiện tại sẽ mất nếu bạn chưa Lưu.', 'Chơi mới', () => scene.newGame());
      $('#b-save').onclick = () => {
        if (localStorage.getItem('byc_save')) this.confirm('Ghi đè bản lưu?', 'Bản lưu cũ sẽ bị thay thế.', 'Lưu', () => scene.saveGame());
        else scene.saveGame();
      };
      $('#b-load').onclick = () => this.confirm('Tải bản lưu?', 'Tiến trình chưa lưu của thành phố hiện tại sẽ mất.', 'Tải', () => scene.loadGame());
      $('#b-grid').onclick = () => { $('#b-grid').classList.toggle('on', scene.toggleGrid()); BYC.sfx.click(); };
      $('#b-sound').onclick = () => this.refreshSound(BYC.sfx.toggle());
      $('#b-help').onclick = () => this.help();
      $('#b-report').onclick = () => this.openPanel('report');
      $('#b-mayor').onclick = () => this.openPanel('mayor');
      $('#b-jams').onclick = () => this.openPanel('jams');
      $('#panel .x').onclick = () => this.closePanel();
      $('#info .x').onclick = () => { scene.select(null); scene.selectBld(null); };
      $('#btn-zin').onclick = () => scene.zoomBy(1.25);
      $('#btn-zout').onclick = () => scene.zoomBy(0.8);
      document.addEventListener('pointerdown', (e) => {
        if (openGroup && !e.target.closest('#submenu') && !e.target.closest('.tool.group')) this.closeSub();
      });
      window.addEventListener('keydown', (e) => this.key(e));
      this.refreshSound(BYC.sfx.muted);
      this.setTool('pan');
    },

    key(e) {
      if (e.target.tagName === 'INPUT') return;
      const k = e.key;
      if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); return e.shiftKey ? scene.redo() : scene.undo(); }
      if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'y') { e.preventDefault(); return scene.redo(); }
      const t = BYC.TOOLBAR.find((x) => x.key === k);
      if (t) return t.items ? this.toggleSub(t) : this.setTool(t.id);
      if (k === 'g' || k === 'G') $('#b-grid').click();
      if (k === ' ') { e.preventDefault(); scene.speed = scene.speed ? 0 : 1; this.refreshSpeed(); }
      if (k === 'Escape') { this.closeSub(); this.closePanel(); this.closeModal(); scene.select(null); scene.selectBld(null); this.setTool('pan'); }
      if (k === '?' || k === 'h' || k === 'H') this.help();
    },

    // ---------- toolbar ----------
    buildToolbar() {
      const bar = $('#toolbar');
      bar.innerHTML = '';
      BYC.TOOLBAR.forEach((t) => {
        const b = document.createElement('button');
        b.className = 'tool' + (t.items ? ' group' : '') + (t.action ? ' action' : '');
        b.dataset.tool = t.id;
        b.title = t.label + (t.key ? ` (${t.key})` : '');
        b.innerHTML = `${icon(t.icon)}<span>${t.label}</span>`;
        b.onclick = () => {
          BYC.sfx.click();
          if (t.action) return t.id === 'undo' ? scene.undo() : scene.redo();
          if (t.items) return this.toggleSub(t);
          this.setTool(t.id);
        };
        bar.appendChild(b);
      });
      this.refreshUndo(scene);
    },
    toggleSub(t) {
      if (openGroup === t.id) return this.closeSub();
      openGroup = t.id;
      const sub = $('#submenu');
      sub.innerHTML = t.items.map((id) =>
        `<button class="subitem${scene.tool === id ? ' active' : ''}" data-id="${id}">${icon(toolIcon(id))}<span><b>${toolName(id)}</b><small>${money(toolCost(id))}</small></span></button>`).join('');
      sub.hidden = false;
      $$('#submenu .subitem').forEach((b) => (b.onclick = () => { BYC.sfx.click(); this.setTool(b.dataset.id); this.closeSub(); }));
      $$('.tool.group').forEach((b) => b.classList.toggle('open', b.dataset.tool === t.id));
    },
    closeSub() { openGroup = null; $('#submenu').hidden = true; $$('.tool.group').forEach((b) => b.classList.remove('open')); },
    setTool(id) {
      scene.setTool(id);
      const grp = ALL_TOOLS[id] || id;
      $$('.tool').forEach((b) => b.classList.toggle('active', b.dataset.tool === grp));
      BYC.TOOLBAR.filter((t) => t.items).forEach((t) => {
        const b = $(`.tool[data-tool="${t.id}"]`);
        const sel = t.items.includes(id) ? id : null;
        b.querySelector('img').src = BYC.texURL(scene, sel ? toolIcon(sel) : t.icon);
        b.querySelector('span').textContent = sel ? toolName(sel).replace('Nhà máy điện', 'NM điện') : t.label;
      });
      $('#hint').textContent = BYC.TOOLINFO[id] || '';
      document.body.classList.toggle('building', id !== 'pan');
    },
    refreshUndo(s) {
      const u = $('.tool[data-tool="undo"]'), r = $('.tool[data-tool="redo"]');
      if (u) u.disabled = !s.undoStack.length;
      if (r) r.disabled = !s.redoStack.length;
    },
    refreshSpeed() { $$('#speed button').forEach((b) => b.classList.toggle('on', +b.dataset.speed === scene.speed)); },
    refreshSound(m) { $('#b-sound img').src = BYC.texURL(scene, m ? 'icon_mute' : 'icon_sound'); },
    refreshAll(s) { this.refreshUndo(s); this.refreshSpeed(); this.jamBadge(s); this.tick(s, true); if (panel) this.renderPanel(); },

    // ---------- 4 Hz refresh ----------
    tick(s, force) {
      const now = performance.now();
      if (!force && now - lastTick < 250) return;
      lastTick = now;
      const st = s.s.stats, d = s.day(), night = s.night;
      $('#v-time').textContent = `Ngày ${d} · ${BYC.fmtTime(s.s.minute)}`;
      $('#ic-time').src = BYC.texURL(s, night ? 'icon_moon' : 'icon_sun');
      $('#v-money').textContent = money(s.s.money);
      $('#v-money').classList.toggle('neg', s.s.money < 0);
      $('#v-count').textContent = st.count || 0;
      $('#v-pop').textContent = st.pop || 0;
      $('#v-power').textContent = `${(+st.powerUse || 0).toFixed(1).replace('.0', '')}/${st.powerCap || 0} MW`;
      $('#s-power').classList.toggle('bad', st.powerUse > st.powerCap);
      $('#v-happy').textContent = Math.round(s.s.happy) + '%';
      ['R', 'C', 'I'].forEach((z) => {
        const v = s.s.demand[z];
        $(`#d-${z} i`).style.width = v + '%';
        $(`#d-${z} b`).textContent = v + '%';
      });
      if (s.selected) this.carInfo(s, s.selected, true);
      else if (s.selectedBld) this.bldInfo(s, s.selectedBld);
      if (panel && (!this._pt || now - this._pt > 1000)) { this._pt = now; this.renderPanel(true); }
    },

    jamBadge(s) {
      const n = s.s.jams.length - seenJams;
      const b = $('#b-jams .badge');
      b.textContent = n > 9 ? '9+' : n;
      b.hidden = n <= 0;
    },

    // ---------- info card (car / building) ----------
    carInfo(s, car) {
      const box = $('#info');
      if (!car) { if (!s.selectedBld) box.hidden = true; return; }
      box.hidden = false;
      const left = Math.max(0, car.path.length - (car.wps[Math.min(car.wi, car.wps.length - 1)] || { ti: 0 }).ti);
      const kinds = { car: 'Xe con', truck: 'Xe tải', fire: 'Xe cứu hỏa' };
      let cargo = '';
      if (car.job && car.job.type === 'deliver') cargo = `Chở ${car.job.qty} ${{ iron: 'quặng sắt', stone: 'đá', goods: 'hàng hóa' }[car.job.res]} · ${money(car.job.qty * car.job.price)}${car.job.dst && car.job.res === 'goods' ? ' (giá nội địa +20%)' : ''}`;
      if (car.job && car.job.type === 'import') cargo = `Hàng nhập khẩu · ${car.job.qty} đơn vị`;
      if (car.job && car.job.type === 'fire') cargo = 'Đang đi chữa cháy!';
      const status = car.atLight ? 'Đang dừng đèn đỏ' : car.jam ? 'Đang kẹt xe' : car.wait > 0.5 ? 'Đang chờ' : 'Đang chạy';
      $('#info-title').textContent = `${kinds[car.kind]} #${car.id}`;
      $('#info-body').innerHTML =
        `<div class="route"><span>${esc(car.from.name)}</span><span class="arrow">→</span><span>${esc(car.to.name)}</span></div>` +
        (cargo ? `<div>${esc(cargo)}</div>` : '') +
        `<div class="muted">Lộ trình A*: ${car.path.length} ô · còn ${left} ô · ${status}</div>`;
    },

    bldInfo(s, b) {
      const box = $('#info');
      if (!b) { if (!s.selected) box.hidden = true; return; }
      if (!s.byId.has(b.id)) { s.selectBld(null); return; }
      box.hidden = false;
      const def = BYC.B[b.type], rows = [];
      const flag = (ok, yes, no) => `<span class="${ok ? 'ok' : 'bad'}">${ok ? yes : no}</span>`;
      rows.push(`<div class="tags">${flag(b.access, 'Có đường', 'Không có đường')} ${def.power ? flag(b.powered, `Có điện · ${def.power} MW`, 'Mất điện') : ''} ${b.access ? flag(b.outside, 'Nối ngoại thành', 'Chưa nối ngoại thành') : ''}</div>`);
      if (b.fire) rows.push(`<div class="bad">🔥 Đang cháy! Còn ${Math.ceil(b.fire.left)}s · ${b.fire.truck ? 'xe cứu hỏa đang tới' : 'chưa có xe cứu hỏa'}</div>`);
      const e = Math.round(s.eff(b) * 100);
      switch (b.type) {
        case 'house': rows.push(`Cư dân: <b>${b.pop}/${C.housePop}</b> · Thuế/giờ: ${money(b.pop * C.resTax * s.s.taxes.R)}`); break;
        case 'shop': rows.push(`Hàng hóa: <b>${Math.floor(b.st.goods)}</b> (đang tới: ${b.inc.goods}) · Hiệu suất ${e}%`); break;
        case 'cafe': rows.push(`Lãi hôm nay cho Thị trưởng: <b>${money(b.profitToday || 0)}</b> · Hiệu suất ${e}%`); break;
        case 'factory': rows.push(`Kho: sắt ${b.st.iron.toFixed(0)} · đá ${b.st.stone.toFixed(0)} · hàng ${Math.floor(b.st.goods)}`, `Hiệu suất ${e}% · Doanh thu: ${money(b.sales || 0)}`); break;
        case 'ironmine': case 'stonemine': { const r = b.type === 'ironmine' ? 'iron' : 'stone'; rows.push(`Kho quặng: <b>${Math.floor(b.st[r])}</b>/12 · Hiệu suất ${e}% · Doanh thu: ${money(b.sales || 0)}`); break; }
        case 'coal': case 'solar': rows.push(`Phát điện: <b>${def.supply} MW</b> · Bảo trì ${money(def.upkeep)}/ngày`); break;
        case 'fire': rows.push(`Bán kính phục vụ ${C.fireRadius} ô · ${b.busy ? 'Xe đang làm nhiệm vụ' : 'Sẵn sàng'}`); break;
        case 'park': rows.push('Tăng hài lòng cho nhà trong bán kính 6 ô'); break;
      }
      if (b.type !== 'park' && b.type !== 'solar' && b.type !== 'coal') rows.push(`<span class="muted">${s.covered(b) ? 'Trong vùng phủ cứu hỏa' : 'Ngoài vùng phủ cứu hỏa'}</span>`);
      $('#info-title').textContent = b.name;
      $('#info-body').innerHTML = rows.map((r) => `<div>${r}</div>`).join('');
    },

    // ---------- side panel ----------
    openPanel(kind) {
      BYC.sfx.page();
      if (panel === kind) return this.closePanel();
      panel = kind;
      $$('.side-btns button').forEach((b) => b.classList.toggle('on', b.id === 'b-' + kind));
      $('#panel').hidden = false;
      if (kind === 'jams') { seenJams = scene.s.jams.length; this.jamBadge(scene); }
      this.renderPanel();
    },
    closePanel() { panel = null; $('#panel').hidden = true; $$('.side-btns button').forEach((b) => b.classList.remove('on')); },
    renderPanel(live) {
      if (!panel) return;
      const body = $('#panel-body');
      if (live && body.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
      const st = body.scrollTop;
      if (panel === 'report') { $('#panel-title').textContent = 'Báo cáo thu nhập'; body.innerHTML = this.reportHTML(); }
      if (panel === 'mayor') { $('#panel-title').textContent = 'Văn phòng Thị trưởng'; body.innerHTML = this.mayorHTML(); this.bindMayor(); }
      if (panel === 'jams') { $('#panel-title').textContent = 'Nhật ký kẹt xe'; body.innerHTML = this.jamsHTML(); this.bindJams(); }
      body.scrollTop = st;
      $$('#panel [data-filter]').forEach((b) => (b.onclick = () => { reportFilter = b.dataset.filter; BYC.sfx.click(); this.renderPanel(); }));
    },

    reportHTML() {
      const s = scene.s, d = scene.day();
      const days = reportFilter === 'today' ? [d] : reportFilter === 'yesterday' ? [d - 1] : Object.keys(s.ledger).map(Number);
      const cat = {}, fac = {};
      days.forEach((k) => {
        const e = s.ledger[k];
        if (!e) return;
        for (const c in e.cat) cat[c] = (cat[c] || 0) + e.cat[c];
        for (const id in e.fac) { const f = e.fac[id]; (fac[id] = fac[id] || { n: f.n, t: f.t, a: 0 }).a += f.a; }
      });
      const inc = Object.entries(cat).filter(([, v]) => v > 0), exp = Object.entries(cat).filter(([, v]) => v < 0);
      const sum = (a) => a.reduce((x, [, v]) => x + v, 0);
      const ti = sum(inc), te = sum(exp);
      const row = (label, v, extra) => `<div class="row"><span>${extra || ''}${esc(label)}</span><b class="${v < 0 ? 'neg' : 'pos'}">${v < 0 ? '' : '+'}${money(v)}</b></div>`;
      const facs = Object.values(fac).sort((a, b) => b.a - a.a);
      const typeIcon = (t) => icon(BYC.B[t] ? BYC.B[t].tex + '0' : 'house0');
      const hasYesterday = !!s.ledger[d - 1];
      return `
        <div class="tabs">
          <button data-filter="today" class="${reportFilter === 'today' ? 'on' : ''}">Hôm nay</button>
          <button data-filter="yesterday" class="${reportFilter === 'yesterday' ? 'on' : ''}">Hôm qua</button>
          <button data-filter="all" class="${reportFilter === 'all' ? 'on' : ''}">Tất cả</button>
        </div>
        <div class="kpis">
          <div><small>Thu</small><b class="pos">${money(ti)}</b></div>
          <div><small>Chi</small><b class="neg">${money(te)}</b></div>
          <div><small>Lãi/Lỗ</small><b class="${ti + te < 0 ? 'neg' : 'pos'}">${money(ti + te)}</b></div>
        </div>
        ${reportFilter === 'yesterday' && !hasYesterday ? '<p class="muted">Chưa có dữ liệu hôm qua.</p>' : ''}
        <h4>Nguồn thu</h4>${inc.length ? inc.sort((a, b) => b[1] - a[1]).map(([k, v]) => row(BYC.CATS[k], v)).join('') : '<p class="muted">Chưa có nguồn thu.</p>'}
        <h4>Chi phí</h4>${exp.length ? exp.sort((a, b) => a[1] - b[1]).map(([k, v]) => row(BYC.CATS[k], v)).join('') : '<p class="muted">Chưa có chi phí.</p>'}
        <h4>Theo cơ sở <small class="muted">(thuế thu được)</small></h4>
        ${facs.length ? facs.slice(0, 40).map((f) => row(f.n, f.a, typeIcon(f.t))).join('') : '<p class="muted">Chưa có cơ sở nào tạo thu nhập.</p>'}
        ${facs.length > 40 ? `<p class="muted">… và ${facs.length - 40} cơ sở khác</p>` : ''}`;
    },

    mayorHTML() {
      const s = scene.s, d = scene.day();
      const nextElection = s.electionsOff ? null : Math.ceil(d / C.termDays) * C.termDays + 1;
      const minsLeft = nextElection ? (nextElection - 1) * 1440 - s.minute : 0;
      const h = Math.round(s.happy);
      const mood = h >= 70 ? 'Rất hài lòng' : h >= 50 ? 'Hài lòng' : h >= 35 ? 'Bất mãn' : 'Phẫn nộ';
      const cafes = scene.blds().filter((b) => b.type === 'cafe');
      const slider = (k, label) => `
        <label class="slider"><span>${label}</span><input type="range" min="0" max="20" step="1" value="${s.taxes[k]}" data-tax="${k}"><b id="tax-${k}">${s.taxes[k]}%</b></label>`;
      return `
        <div class="kpis">
          <div><small>Hài lòng</small><b class="${h < 50 ? 'neg' : 'pos'}">${h}%</b><small>${mood}</small></div>
          <div><small>Nhiệm kỳ</small><b>${s.term}</b><small>${s.electionsOff ? 'Chế độ tự do' : `Bầu cử sau ${Math.floor(minsLeft / 1440)}n ${Math.floor((minsLeft % 1440) / 60)}g`}</small></div>
          <div><small>Thăm dò</small><b class="${h < 50 ? 'neg' : 'pos'}">${s.stats.pop < 20 ? '—' : h + '%'}</b><small>${s.stats.pop < 20 ? 'Chưa đủ dân' : h >= 50 ? 'Sẽ thắng' : 'Nguy cơ thua'}</small></div>
        </div>
        <div class="meter"><i style="width:${h}%"></i><span style="left:50%"></span></div>
        <h4>Điều gì ảnh hưởng đến dân? <small class="muted">(mục tiêu ${s.happyTarget ?? h}%)</small></h4>
        ${(s.happyParts || []).map((p) => `<div class="row"><span>${esc(p.label)}</span><b class="${p.v < 0 ? 'neg' : 'pos'}">${p.v > 0 ? '+' : ''}${p.v}</b></div>`).join('') || '<p class="muted">Xây nhà và chờ dân đến.</p>'}
        <h4>Thuế suất</h4>
        ${slider('R', 'Nhà ở')}${slider('C', 'Thương mại')}${slider('I', 'Công nghiệp')}
        <p class="muted">Thuế cao giúp tăng thu nhưng giảm nhu cầu và độ hài lòng. Mặc định 9%.</p>
        ${s.lastVote ? `<p>Bầu cử gần nhất (ngày ${s.lastVote.day}): <b class="${s.lastVote.win ? 'pos' : 'neg'}">${s.lastVote.vote}% ủng hộ</b></p>` : ''}
        <h4>Tài sản riêng của Thị trưởng</h4>
        <div class="row"><span>Tiền cá nhân</span><b>${money(s.personal)}</b></div>
        ${cafes.map((c) => `<div class="row"><span>${icon('cafe0')}${esc(c.name)}</span><b class="pos">+${money(c.profitToday || 0)} hôm nay</b></div>`).join('')}
        <div class="btnrow col">
          <button class="btn" id="m-biz" ${cafes.length >= 3 ? 'disabled' : ''}>Mở doanh nghiệp riêng · ${money(BYC.B.cafe.cost)}</button>
          <button class="btn ghost" id="m-donate">Quyên góp 1.000$ cho thành phố</button>
        </div>
        <p class="muted">Quán cà phê riêng sinh lãi vào túi Thị trưởng, nhưng dư luận sẽ giảm hài lòng một chút.</p>`;
    },
    bindMayor() {
      $$('#panel [data-tax]').forEach((inp) => {
        inp.oninput = () => { scene.setTax(inp.dataset.tax, +inp.value); $('#tax-' + inp.dataset.tax).textContent = inp.value + '%'; };
        inp.onchange = () => { BYC.sfx.click(); this.renderPanel(); };
      });
      const biz = $('#m-biz');
      if (biz) biz.onclick = () => { this.closePanel(); this.setTool('cafe'); this.toast('Chọn ô cạnh đường để mở quán cà phê của bạn', 'info'); };
      $('#m-donate').onclick = () => { scene.donate(1000); this.renderPanel(); };
    },

    jamsHTML() {
      const s = scene.s;
      if (!s.jams.length) return '<p class="muted">Chưa có vụ kẹt xe nào. Kẹt xe được ghi lại khi một xe phải đứng chờ quá lâu (không tính chờ đèn đỏ).</p>';
      const near = (j) => {
        let best = null, bd = 9;
        scene.blds().forEach((b) => { const d = Math.abs(b.x - j.x) + Math.abs(b.y - j.y); if (d < bd) { bd = d; best = b; } });
        return best ? `gần ${best.name}` : `ô (${j.x}, ${j.y})`;
      };
      return `<p class="muted">Chạm vào một dòng để đến vị trí. Mẹo: dùng vòng xuyến/đèn giao thông và mở thêm đường song song.</p>` +
        s.jams.map((j, i) => `<button class="jam" data-j="${i}"><span class="t">Ngày ${Math.floor(j.minute / 1440) + 1} · ${BYC.fmtTime(j.minute)}</span><span>Kẹt xe ${esc(near(j))}</span><b>${j.n} xe</b></button>`).join('') +
        '<div class="btnrow"><button class="btn ghost" id="j-clear">Xóa nhật ký</button></div>';
    },
    bindJams() {
      $$('#panel .jam').forEach((b) => (b.onclick = () => { const j = scene.s.jams[+b.dataset.j]; scene.focusTile(j.x, j.y); scene.jamMarks = scene.jamMarks || new Map(); scene.jamMarks.set(j.x + ',' + j.y, 8); }));
      const c = $('#j-clear');
      if (c) c.onclick = () => { scene.s.jams = []; seenJams = 0; this.jamBadge(scene); this.renderPanel(); };
    },

    // ---------- toasts ----------
    toast(msg, type, focus) {
      const box = $('#toasts');
      if (!box) return;
      const el = document.createElement('div');
      el.className = 'toast ' + (type || 'info');
      el.innerHTML = `<span>${esc(msg)}</span>` + (focus ? '<button>Xem</button>' : '');
      if (focus) el.querySelector('button').onclick = () => { scene.focusTile(focus.x, focus.y); const b = scene.bldAt(focus.x, focus.y); if (b) scene.selectBld(b); el.remove(); };
      box.prepend(el);
      while (box.children.length > 4) box.lastChild.remove();
      setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, type === 'fire' ? 7000 : 3800);
    },

    // ---------- modals ----------
    modal(html, onBind) {
      $('#modal').hidden = false;
      $('#modal .card').innerHTML = html;
      $('#modal .card').scrollTop = 0;
      if (onBind) onBind($('#modal .card'));
    },
    closeModal() { $('#modal').hidden = true; },
    confirm(title, text, ok, fn) {
      this.modal(`<h3>${esc(title)}</h3><p>${esc(text)}</p><div class="btnrow"><button class="btn ghost" data-a="no">Hủy</button><button class="btn" data-a="ok">${esc(ok)}</button></div>`, (c) => {
        c.querySelector('[data-a=no]').onclick = () => this.closeModal();
        c.querySelector('[data-a=ok]').onclick = () => { this.closeModal(); fn(); };
      });
    },

    election(s, r) {
      if (r.win) {
        this.modal(`<div class="big">🎉</div><h3>Tái đắc cử!</h3>
          <p>${r.contested ? `Bạn nhận được <b class="pos">${r.vote}%</b> phiếu ủng hộ.` : 'Thành phố còn nhỏ, chưa có đối thủ, bạn tiếp tục tại vị.'}</p>
          <p>Trợ cấp nhiệm kỳ mới: <b class="pos">+${money(r.grant)}</b>. Bắt đầu nhiệm kỳ ${s.s.term}.</p>
          <div class="btnrow"><button class="btn" data-a="ok">Tiếp tục</button></div>`, (c) => (c.querySelector('[data-a=ok]').onclick = () => this.closeModal()));
      } else {
        this.modal(`<div class="big">🗳️</div><h3>Bạn đã thất cử</h3>
          <p>Chỉ <b class="neg">${r.vote}%</b> dân ủng hộ. Hãy xem bảng Thị trưởng để biết vì sao dân không hài lòng.</p>
          <div class="btnrow col">
            <button class="btn" data-a="new">Chơi mới</button>
            <button class="btn ghost" data-a="load">Tải bản lưu</button>
            <button class="btn ghost" data-a="free">Tiếp tục ở chế độ tự do (không bầu cử)</button>
          </div>`, (c) => {
          c.querySelector('[data-a=new]').onclick = () => { this.closeModal(); s.newGame(); s.speed = 1; this.refreshSpeed(); };
          c.querySelector('[data-a=load]').onclick = () => { this.closeModal(); s.loadGame(); s.speed = 1; this.refreshSpeed(); };
          c.querySelector('[data-a=free]').onclick = () => { this.closeModal(); s.s.electionsOff = true; s.speed = 1; this.refreshSpeed(); };
        });
      }
      this.refreshSpeed();
    },

    help() {
      BYC.sfx.page();
      const sec = (t, body) => `<details><summary>${t}</summary><div>${body}</div></details>`;
      this.modal(`<h3>Cách chơi Build Your City</h3>
        ${sec('🏗️ Xây dựng cơ bản', `<p>Chọn công cụ ở thanh dưới, chạm hoặc kéo trên bản đồ để xây. Mọi công trình phải <b>sát đường</b> mới hoạt động. Đường cao tốc ở mép trái là lối ra <b>ngoại thành</b> để xuất nhập khẩu.</p><p>Hoàn tác/Làm lại hoàn lại hoặc trừ lại tiền xây dựng. Kéo bản đồ bằng công cụ <b>Xem</b> (hoặc chuột phải), zoom bằng con lăn hoặc chụm 2 ngón.</p>`)}
        ${sec('📊 Nhu cầu Nhà ở / Cửa hàng / Công nghiệp', `<p><b>Nhà ở</b> tăng khi có nhiều việc làm, dân hài lòng và thuế thấp. Nhu cầu cao thì nhà đầy người nhanh (tối đa 4 người/nhà).</p><p><b>Cửa hàng</b> tăng khi dân số đông so với số cửa hàng (khoảng 18 dân/cửa hàng).</p><p><b>Công nghiệp</b> tăng khi cửa hàng cần hàng và nhà máy cần nguyên liệu. Nhu cầu cũng ảnh hưởng hiệu suất cơ sở.</p>`)}
        ${sec('⛏️ Tài nguyên và chuỗi cung ứng', `<p><b>Mỏ sắt</b> chỉ đặt trên đốm quặng nâu đỏ, <b>Mỏ đá</b> trên đốm xám. Mỏ khai thác rồi xe tải chở 4 đơn vị đến <b>Nhà máy</b> gần nhất (nếu không có thì xuất khẩu).</p><p>Nhà máy dùng 1 sắt + 1 đá để làm hàng hóa, rồi chở đến <b>Cửa hàng</b>. Bán cho cửa hàng trong thành phố được trả <b>thêm 20%</b> so với xuất khẩu. Cửa hàng thiếu hàng sẽ nhập từ ngoại thành.</p><p>Thành phố thu <b>thuế công nghiệp</b> trên mỗi chuyến hàng và <b>thuế thương mại</b> khi cửa hàng bán cho dân.</p>`)}
        ${sec('⚡ Điện', `<p>Mỗi công trình tiêu thụ điện (nhà 0,5 MW, cửa hàng 1, mỏ 2, nhà máy 3). Nhà máy điện cho 40 MW, điện mặt trời 12 MW. Nếu thiếu điện, <b>nhà ở bị cắt điện trước</b> (dân sẽ dọn đi), sau đó đến các cơ sở xây sau cùng.</p>`)}
        ${sec('🔥 Cháy và cứu hỏa', `<p>Thỉnh thoảng công trình bốc cháy (nhà máy dễ cháy hơn). Đồng hồ đếm ngược hiện trên công trình. Trạm cứu hỏa trong bán kính 12 ô sẽ gửi xe theo đường bộ đến dập lửa. Hết giờ thì công trình cháy rụi. Vùng có trạm cứu hỏa cũng ít cháy hơn.</p>`)}
        ${sec('🚦 Giao thông', `<p>Xe tìm đường bằng thuật toán <b>A*</b> và chạy bên phải. Giờ cao điểm 6–9h và 16–19h đông xe nhất. <b>Đèn giao thông</b> và <b>Vòng xuyến</b> đặt ở ngã 3/ngã 4. Xe vào vòng xuyến phải nhường xe đang trong vòng.</p><p>Xe đứng chờ quá lâu sẽ được ghi vào <b>Nhật ký kẹt xe</b>, và kẹt xe làm giảm độ hài lòng. Chạm vào xe để xem lộ trình.</p>`)}
        ${sec('💰 Thu nhập', `<p>Báo cáo thu nhập liệt kê nguồn thu theo loại và <b>theo từng cơ sở</b>, chi phí xây dựng và bảo trì. Lọc theo Hôm nay, Hôm qua hoặc Tất cả (30 ngày gần nhất).</p>`)}
        ${sec('🏛️ Thị trưởng và bầu cử', `<p>Mỗi nhiệm kỳ ${C.termDays} ngày có một cuộc bầu cử. Tỉ lệ ủng hộ xấp xỉ độ hài lòng (±6%). Cần ít nhất 50% để tái đắc cử và nhận trợ cấp. Độ hài lòng phụ thuộc vào thuế, điện, việc làm, cứu hỏa, công viên, cửa hàng gần nhà, ô nhiễm, kẹt xe và hỏa hoạn.</p><p>Thị trưởng có <b>tiền cá nhân</b> riêng: có thể mở tối đa 3 quán cà phê (lãi vào túi riêng) hoặc quyên góp cho thành phố để lấy lòng dân.</p>`)}
        ${sec('🌙 Ngày và đêm', `<p>1 giờ trong game bằng 10 giây ở tốc độ 1x. Ban đêm đèn đường, đèn xe và cửa sổ sáng lên, ít xe chạy hơn.</p>`)}
        ${sec('⌨️ Phím tắt', `<p>1–8: công cụ · Space: dừng/chạy · Ctrl+Z / Ctrl+Y: hoàn tác/làm lại · G: lưới · H: trợ giúp · Esc: hủy</p>`)}
        <div class="btnrow"><button class="btn ghost" data-a="tut">Xem lại hướng dẫn</button><button class="btn" data-a="ok">Đã hiểu</button></div>`, (c) => {
        c.querySelector('[data-a=ok]').onclick = () => this.closeModal();
        c.querySelector('[data-a=tut]').onclick = () => { this.closeModal(); this.tutorial(scene); };
      });
    },

    // ---------- first-run tutorial ----------
    tutorial(s) {
      const steps = [
        { t: 'Chào Thị trưởng!', b: 'Bạn vừa nhậm chức ở một vùng đất trống. Hãy xây thành phố và giữ dân hài lòng để tái đắc cử sau mỗi nhiệm kỳ 6 ngày.' },
        { sel: '[data-tool=road]', t: 'Làm đường', b: 'Chọn Đường rồi kéo trên bản đồ. Nhớ nối với đường cao tốc ở mép trái, đó là lối ra ngoại thành để xuất nhập hàng.' },
        { sel: '[data-tool=house]', t: 'Xây nhà ở', b: 'Đặt nhà sát đường. Dân chỉ dọn đến khi nhà có điện và thanh nhu cầu Nhà ở cao.' },
        { sel: '[data-tool=grp-svc]', t: 'Điện và dịch vụ', b: 'Trong Dịch vụ có Nhà máy điện (theo dõi MW ở thanh trên), Trạm cứu hỏa và Công viên.' },
        { sel: '[data-tool=grp-ind]', t: 'Chuỗi cung ứng', b: 'Mỏ sắt và Mỏ đá (đặt trên đốm quặng) → Nhà máy → Cửa hàng. Bán cho cửa hàng trong thành phố được trả thêm 20%.' },
        { sel: '#demand', t: 'Nhu cầu', b: 'Ba thanh này cho biết dân đang cần thêm Nhà ở, Cửa hàng hay Công nghiệp.' },
        { sel: '#b-mayor', t: 'Văn phòng Thị trưởng', b: 'Chỉnh thuế, xem điều gì làm dân vui/buồn, đếm ngược đến bầu cử, và mở doanh nghiệp riêng.' },
        { sel: '#speed', t: 'Thời gian', b: 'Dừng hoặc tua nhanh 2x/4x. Xe chạy theo giờ cao điểm, và ban đêm đèn đường sẽ sáng.' },
        { sel: '#b-help', t: 'Cần trợ giúp?', b: 'Bấm "?" bất cứ lúc nào để xem giải thích chi tiết các cơ chế. Chúc may mắn!' },
      ];
      let i = 0;
      const box = $('#tut');
      const finish = () => { box.hidden = true; $$('.tut-hl').forEach((e) => e.classList.remove('tut-hl')); localStorage.setItem('byc_tutorial_done', '1'); };
      const show = () => {
        $$('.tut-hl').forEach((e) => e.classList.remove('tut-hl'));
        const st = steps[i];
        if (st.sel && $(st.sel)) $(st.sel).classList.add('tut-hl');
        box.hidden = false;
        box.innerHTML = `<div class="step">${i + 1}/${steps.length}</div><h3>${esc(st.t)}</h3><p>${esc(st.b)}</p>
          <div class="btnrow"><button class="btn ghost" data-a="skip">Bỏ qua</button><button class="btn" data-a="next">${i === steps.length - 1 ? 'Bắt đầu chơi' : 'Tiếp →'}</button></div>`;
        box.querySelector('[data-a=skip]').onclick = finish;
        box.querySelector('[data-a=next]').onclick = () => { BYC.sfx.page(); i++; if (i >= steps.length) finish(); else show(); };
      };
      show();
    },
  });
})();
