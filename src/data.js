// Game data: buildings, tools, names, constants
(function () {
  const BYC = window.BYC;

  BYC.CFG = {
    W: 64, H: 64,
    startMoney: 60000, startPersonal: 5000,
    minutesPerSec: 6,          // 1 real second at 1x = 6 game minutes (1 game hour = 10 s)
    termDays: 6,               // election every 6 days
    taxDefault: 9,
    roadCost: 10, treeClear: 5,
    roadUpkeepPerDay: 2,
    housePop: 4,
    resTax: 0.12,              // hourly tax per resident per 1% tax rate
    goodsPrice: 120,           // shop retail price per unit of goods
    factoryPrice: 60,          // factory export price per unit of goods
    localBonus: 1.2,           // local shops pay +20%
    orePrice: 20,
    fireDuration: 40,          // game-scaled seconds before a fire destroys the building
    fireRadius: 12,
  };

  // zone: R/C/I for demand; power: MW used; supply: MW produced; jobs: workers employed
  BYC.B = {
    house:     { name: 'Nhà ở', cost: 100, power: 0.5, zone: 'R', tex: 'house', variants: 8, lit: true },
    shop:      { name: 'Cửa hàng', cost: 250, power: 1, jobs: 4, zone: 'C', tex: 'shop', variants: 2, lit: true },
    factory:   { name: 'Nhà máy', cost: 800, power: 3, jobs: 8, zone: 'I', tex: 'factory', smoke: true },
    ironmine:  { name: 'Mỏ sắt', cost: 600, power: 2, jobs: 4, zone: 'I', tex: 'ironmine', deposit: 1 },
    stonemine: { name: 'Mỏ đá', cost: 500, power: 2, jobs: 4, zone: 'I', tex: 'stonemine', deposit: 2 },
    coal:      { name: 'Nhà máy điện', cost: 2000, supply: 40, jobs: 6, upkeep: 150, tex: 'coal', smoke: true },
    solar:     { name: 'Điện mặt trời', cost: 1200, supply: 12, upkeep: 40, tex: 'solar' },
    fire:      { name: 'Trạm cứu hỏa', cost: 1500, power: 1, jobs: 4, upkeep: 120, tex: 'fire', lit: true },
    park:      { name: 'Công viên', cost: 300, upkeep: 20, tex: 'park' },
    cafe:      { name: 'Quán cà phê Thị trưởng', cost: 3000, power: 1, jobs: 3, zone: 'C', tex: 'cafe', lit: true, personal: true },
  };

  BYC.ROADKIND = { NORMAL: 0, RB: 1, LIGHT: 2 };
  BYC.SPECIAL = {
    roundabout: { name: 'Vòng xuyến', cost: 150, kind: 1 },
    light: { name: 'Đèn giao thông', cost: 200, kind: 2 },
  };

  // Toolbar: single tools and groups (submenus)
  BYC.TOOLBAR = [
    { id: 'pan', label: 'Xem', icon: 'icon_pan', key: '1' },
    { id: 'road', label: 'Đường', icon: 'road10', key: '2' },
    { id: 'house', label: 'Nhà ở', icon: 'house0', key: '3' },
    { id: 'shop', label: 'Cửa hàng', icon: 'shop0', key: '4' },
    { id: 'grp-ind', label: 'Công nghiệp', icon: 'factory0', key: '5', items: ['factory', 'ironmine', 'stonemine'] },
    { id: 'grp-svc', label: 'Dịch vụ', icon: 'fire0', key: '6', items: ['coal', 'solar', 'fire', 'park'] },
    { id: 'grp-trf', label: 'Giao thông', icon: 'icon_light', key: '7', items: ['roundabout', 'light'] },
    { id: 'bulldoze', label: 'Phá dỡ', icon: 'icon_bulldoze', key: '8' },
    { id: 'undo', label: 'Hoàn tác', icon: 'icon_undo', action: true },
    { id: 'redo', label: 'Làm lại', icon: 'icon_redo', action: true },
  ];

  BYC.TOOLINFO = {
    pan: 'Kéo để di chuyển · cuộn/chụm 2 ngón để zoom · chạm xe hoặc công trình để xem chi tiết',
    road: 'Kéo để vẽ đường · 10$/ô',
    house: 'Nhà ở 100$ · cần sát đường và có điện',
    shop: 'Cửa hàng 250$ · bán hàng hóa cho dân',
    factory: 'Nhà máy 800$ · sắt + đá → hàng hóa',
    ironmine: 'Mỏ sắt 600$ · chỉ đặt trên vùng quặng sắt (đốm nâu đỏ)',
    stonemine: 'Mỏ đá 500$ · chỉ đặt trên vùng đá (đốm xám)',
    coal: 'Nhà máy điện 2000$ · +40 MW · 150$/ngày',
    solar: 'Điện mặt trời 1200$ · +12 MW · 40$/ngày',
    fire: 'Trạm cứu hỏa 1500$ · phủ bán kính 12 ô',
    park: 'Công viên 300$ · tăng hài lòng cho nhà gần đó',
    roundabout: 'Vòng xuyến 150$ · đặt trên ngã 3/ngã 4',
    light: 'Đèn giao thông 200$ · đặt trên ngã 3/ngã 4',
    bulldoze: 'Chạm hoặc kéo để phá dỡ (đèn/vòng xuyến sẽ trở về đường thường)',
    cafe: 'Doanh nghiệp riêng của Thị trưởng · trả bằng tiền cá nhân',
  };

  const NAMES = {
    shop: ['Tạp hóa Hoa', 'Siêu thị Mai', 'Cửa hàng Bình An', 'Tiệm Phúc Lộc', 'Chợ Mini Lan', 'Shop Hồng Đào', 'Bách hóa Xanh Lá', 'Tiệm Ông Tư'],
    factory: ['Nhà máy Thép Bắc', 'Xưởng Đúc Nam', 'Cơ khí Hòa Bình', 'Nhà máy Gạch Đỏ', 'Xưởng Tân Tiến'],
    ironmine: ['Mỏ sắt Núi Đỏ', 'Mỏ sắt Thạch Khê', 'Mỏ sắt Đồi Cao'],
    stonemine: ['Mỏ đá Hòn Xám', 'Mỏ đá Bãi Sỏi', 'Mỏ đá Ngũ Hành'],
    coal: ['Nhiệt điện Phả Lại', 'Nhiệt điện Sông Xanh'],
    solar: ['Điện mặt trời Nắng Vàng', 'Trang trại Pin Sáng'],
    fire: ['Trạm PCCC số 1', 'Trạm PCCC số 2', 'Trạm PCCC số 3'],
    park: ['Công viên Hoa Sữa', 'Vườn Bàng', 'Công viên Thống Nhất', 'Vườn Cây Xanh'],
    cafe: ['Cà phê Thị trưởng'],
  };
  BYC.nameFor = function (type, id) {
    const list = NAMES[type];
    if (!list) return `${BYC.B[type].name} #${id}`;
    const base = list[id % list.length];
    return id >= list.length ? `${base} ${Math.floor(id / list.length) + 1}` : base;
  };

  BYC.fmtMoney = function (n) {
    const s = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (n < 0 ? '-' : '') + s + '$';
  };
  BYC.fmtTime = function (min) {
    const h = Math.floor(min / 60) % 24, m = Math.floor(min % 60);
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  };
})();
