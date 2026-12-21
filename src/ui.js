// DOM UI: top bar, toolbar, car info panel
(function () {
  const BYC = window.BYC;
  const $ = (id) => document.getElementById(id);

  const TOOLS = [
    { id: 'pan', label: 'Xem', icon: 'icon_pan', key: '1' },
    { id: 'road', label: 'Đường', icon: 'road10', key: '2' },
    { id: 'house', label: 'Nhà ở', icon: 'house0', key: '3' },
    { id: 'bulldoze', label: 'Phá dỡ', icon: 'icon_bulldoze', key: '4' },
  ];

  const HINTS = {
    pan: 'Kéo để di chuyển · cuộn/chụm 2 ngón để zoom · chạm vào xe để xem lộ trình',
    road: 'Kéo để vẽ đường liên tục',
    house: 'Chạm hoặc kéo để đặt nhà, nhà cần sát đường thì xe mới chạy',
    bulldoze: 'Chạm hoặc kéo để phá dỡ',
  };

  let lastStats = 0;

  BYC.ui = {
    bind(scene) {
      const bar = $('toolbar');
      bar.innerHTML = '';
      TOOLS.forEach((t) => {
        const b = document.createElement('button');
        b.className = 'tool';
        b.dataset.tool = t.id;
        b.title = `${t.label} (${t.key})`;
        b.innerHTML = `<img src="${BYC.texURL(scene, t.icon)}" alt=""><span>${t.label}</span>`;
        b.onclick = () => this.setTool(scene, t.id);
        bar.appendChild(b);
      });
      $('ic-house').src = BYC.texURL(scene, 'house2');
      $('ic-car').src = BYC.texURL(scene, 'icon_car');
      $('ic-grid').src = BYC.texURL(scene, 'icon_grid');
      $('btn-grid').onclick = () => $('btn-grid').classList.toggle('on', scene.toggleGrid());
      $('btn-zin').onclick = () => scene.zoomBy(1.25);
      $('btn-zout').onclick = () => scene.zoomBy(0.8);
      $('car-close').onclick = () => scene.select(null);
      window.addEventListener('keydown', (e) => {
        const t = TOOLS.find((x) => x.key === e.key);
        if (t) this.setTool(scene, t.id);
        if (e.key === 'g' || e.key === 'G') $('btn-grid').click();
        if (e.key === 'Escape') scene.select(null);
      });
      this.setTool(scene, 'pan');
      this.stats(scene, true);
    },

    setTool(scene, id) {
      scene.tool = id;
      document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('active', b.dataset.tool === id));
      $('hint').textContent = HINTS[id];
    },

    stats(scene, force) {
      const now = performance.now();
      if (!force && now - lastStats < 250) return;
      lastStats = now;
      $('st-house').textContent = scene.houses().length;
      $('st-car').textContent = scene.cars.length;
    },

    carInfo(car, scene) {
      const box = $('carinfo');
      if (!car) { box.hidden = true; return; }
      box.hidden = false;
      const left = Math.max(0, car.path.length - car.i);
      $('car-title').textContent = `Xe #${car.id}`;
      $('car-route').textContent = `Nhà (${car.from.x},${car.from.y}) → Nhà (${car.to.x},${car.to.y})`;
      $('car-meta').textContent = `Lộ trình A*: ${car.path.length} ô · còn ${left} ô` + (car.wait > 0.3 ? ' · đang chờ' : '');
    },
  };
})();
