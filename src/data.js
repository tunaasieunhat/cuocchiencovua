/* Dữ liệu: vai trò quân, bộ nhân vật, bàn cờ, cấp độ, phần thưởng. */
window.HV = window.HV || {};
HV.KINDS = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
HV.ROLE = {
  pawn: { vn: 'Tốt', title: 'Kiếm sĩ tập sự', move: 'Tiến thẳng 1 ô, lần đầu có thể đi 2 ô. Ăn quân ở ô chéo phía trước. Đi tới cuối bàn thì được phong cấp.', skill: 'Nhất Kiếm Khai Thiên' },
  knight: { vn: 'Mã', title: 'Kỵ sĩ', move: 'Đi hình chữ L: 2 ô thẳng rồi 1 ô ngang. Là quân duy nhất nhảy qua đầu quân khác.', skill: 'Thiên Mã Giáng Lâm' },
  bishop: { vn: 'Tượng', title: 'Pháp sư', move: 'Đi chéo, bao nhiêu ô cũng được, không nhảy qua quân khác.', skill: 'Thánh Quang Trừng Phạt' },
  rook: { vn: 'Xe', title: 'Hộ vệ khiên', move: 'Đi ngang hoặc dọc, bao nhiêu ô cũng được. Cùng Vua thực hiện nhập thành.', skill: 'Thành Trì Sụp Đổ' },
  queen: { vn: 'Hậu', title: 'Nữ chiến thần', move: 'Đi ngang, dọc hoặc chéo, bao nhiêu ô cũng được. Mạnh nhất trên bàn.', skill: 'Vạn Tinh Lạc Hoa' },
  king: { vn: 'Vua', title: 'Quân chủ', move: 'Đi 1 ô theo mọi hướng. Bị chiếu mà không còn đường thoát là thua. Hãy bảo vệ Vua bằng mọi giá!', skill: 'Đế Vương Phán Quyết' },
};
/* Mỗi bộ có 2 phe: l = phe sáng (đi trước), d = phe tối */
HV.STYLES = [
  { id: 'royal', name: 'Vương Quốc', price: 0, note: 'Hoàng gia và kỵ sĩ',
    l: { skin: '#ffe3cf', main: '#f7f8ff', sub: '#3f8cf0', trim: '#ffc93c', dark: '#35508f', cape: '#2f6fe0', metal: '#dfe8f5', glow: '#7fe3ff', base: '#f4f6ff', rim: '#3f8cf0', hair: ['#ffd873', '#ffb7cf', '#cfe4ff', '#ffbf7a', '#fff0b8', '#8fd6f5'], eye: ['#2f7df0', '#e0559a', '#4f7bd0', '#27a36b', '#2f9be0', '#2f7df0'] },
    d: { skin: '#ffdcc6', main: '#3a3142', sub: '#d62f45', trim: '#ffb02e', dark: '#221c2b', cape: '#b01c37', metal: '#6b6478', glow: '#ff7a4d', base: '#352c3d', rim: '#e0384c', hair: ['#4a2436', '#7a1f3c', '#5a4a78', '#84322c', '#2c2436', '#a03a34'], eye: ['#e0384c', '#ff6a3d', '#b04be0', '#e8a020', '#e0384c', '#e8a020'] } },
  { id: 'xmas', name: 'Đêm Giáng Sinh', price: 800, fresh: 1, note: 'Phe Noel đấu phe Yêu tinh, ra đòn bằng kẹo gậy, cây thông và hộp quà',
    word: { pawn: 'NGỌT LỊM!', knight: 'LENG KENG!', bishop: 'CÂY THÔNG!', rook: 'BÙM QUÀ!', queen: 'LẤP LÁNH!', king: 'HO HO HO!' },
    skill: { pawn: 'Kẹo Gậy Khai Thiên', knight: 'Tuần Lộc Giáng Lâm', bishop: 'Rừng Thông Kỳ Diệu', rook: 'Hộp Quà Ngàn Cân', queen: 'Mưa Châu Giáng Sinh', king: 'Gậy Kẹo Đế Vương' },
    l: { skin: '#ffe3d2', main: '#fdfdff', sub: '#e0313f', trim: '#ffc93c', dark: '#7a3a34', cape: '#d42a3a', metal: '#f0f4fa', glow: '#ff6b78', base: '#ffffff', rim: '#e0313f', hair: ['#b0683c', '#e8b25a', '#dfeaf6', '#8a4a30', '#ffe2a0', '#f4f4fa'], eye: ['#3a8f5e', '#2f7df0', '#4f9be0', '#3a8f5e', '#2f9be0', '#2f7df0'] },
    d: { skin: '#ffdcc4', main: '#1f6e4a', sub: '#c9283a', trim: '#ffc23c', dark: '#3a2a24', cape: '#12402c', metal: '#5f8a72', glow: '#5fe08f', base: '#163c2a', rim: '#2fa866', hair: ['#d8622e', '#a83c22', '#3a5a48', '#7a2c1e', '#b8361f', '#5a3a28'], eye: ['#e8a020', '#e8a020', '#c9283a', '#e8a020', '#2fa866', '#e8a020'] } },
  { id: 'samurai', name: 'Chiến Quốc', price: 200, note: 'Tướng quân, võ sĩ và katana',
    l: { skin: '#ffe3cf', main: '#ffffff', sub: '#2ba7a0', trim: '#f2c14e', dark: '#2c5f6e', cape: '#1f8f95', metal: '#e8ecef', glow: '#9ff5e2', base: '#eef7f4', rim: '#2ba7a0', hair: ['#3b4a63', '#4c5a78', '#d8e4ee', '#5b6a8c', '#2f3b57', '#41546f'], eye: ['#1f8f95', '#1f8f95', '#4f7bd0', '#1f8f95', '#d85a8a', '#2f7df0'] },
    d: { skin: '#ffd9c0', main: '#a3202c', sub: '#2a2230', trim: '#e8a93a', dark: '#1f1822', cape: '#5a1420', metal: '#4a4250', glow: '#ff9a3d', base: '#3a1a22', rim: '#d63a3a', hair: ['#221a26', '#33202c', '#6d6472', '#4a2a22', '#1c1622', '#2c1c1c'], eye: ['#e8a93a', '#e0384c', '#e8a93a', '#ff6a3d', '#e0384c', '#e8a93a'] } },
  { id: 'magic', name: 'Học Viện Phép Thuật', price: 350, note: 'Mũ phù thủy, đũa phép và tai mèo',
    l: { skin: '#ffe6d6', main: '#fff6fb', sub: '#ff8fbe', trim: '#ffd35c', dark: '#a0567f', cape: '#ff9ec6', metal: '#fbe3ee', glow: '#ffe45c', base: '#fff0f7', rim: '#ff7fb4', hair: ['#ffc2dc', '#fff0c2', '#c9f2e4', '#ffd2a6', '#ffa9cf', '#ffe59a'], eye: ['#e0559a', '#27a3a3', '#27a36b', '#e08a30', '#c04bd0', '#e0559a'] },
    d: { skin: '#ffe0d2', main: '#2f3f5c', sub: '#23b5a8', trim: '#c9f27a', dark: '#1a2438', cape: '#1c2f4d', metal: '#5d7296', glow: '#8dffcf', base: '#25344f', rim: '#23b5a8', hair: ['#2a3a5e', '#1f6b70', '#4a5f8c', '#36506e', '#184f5c', '#22304c'], eye: ['#23b5a8', '#c9f27a', '#5fd0ff', '#23b5a8', '#8dffcf', '#c9f27a'] } },
  { id: 'cyber', name: 'Chiến Binh Neon', price: 500, note: 'Kính công nghệ và kiếm ánh sáng',
    l: { skin: '#ffe3d2', main: '#eef3f8', sub: '#c3d2e2', trim: '#19d3ff', dark: '#5a6c84', cape: '#a9c4dc', metal: '#dbe6f0', glow: '#19e0ff', base: '#e8f1f8', rim: '#19d3ff', hair: ['#e6f6ff', '#9fe8ff', '#ffffff', '#bfd6ee', '#7fdcff', '#d6ecff'], eye: ['#19b8f0', '#19b8f0', '#19b8f0', '#19b8f0', '#19b8f0', '#19b8f0'] },
    d: { skin: '#ffdccb', main: '#2b2a33', sub: '#45424f', trim: '#ff2e88', dark: '#1a1920', cape: '#3a2436', metal: '#55525f', glow: '#ff3d96', base: '#26242d', rim: '#ff2e88', hair: ['#ff5aa4', '#2d2a38', '#8a2c62', '#45323f', '#ff2e88', '#c02a6e'], eye: ['#ff2e88', '#ff2e88', '#ff2e88', '#ff2e88', '#ff2e88', '#ff2e88'] } },
  { id: 'divine', name: 'Thiên Thần & Ác Quỷ', price: 700, note: 'Hào quang, sừng và đôi cánh',
    l: { skin: '#ffeadb', main: '#ffffff', sub: '#ffe39a', trim: '#ffc21f', dark: '#c09a52', cape: '#fff3cf', metal: '#fff1c4', glow: '#fff08a', base: '#fffbea', rim: '#ffc21f', hair: ['#fff2bd', '#ffe08a', '#ffffff', '#ffe9c9', '#fff7dc', '#ffdf80'], eye: ['#3f9be8', '#3f9be8', '#e0a020', '#3f9be8', '#3f9be8', '#e0a020'] },
    d: { skin: '#dcc3dc', main: '#2a1f33', sub: '#7d2fbe', trim: '#e23a5e', dark: '#1a1220', cape: '#4b1d72', metal: '#4b3a5c', glow: '#ff4d6d', base: '#2a1b36', rim: '#a24be8', hair: ['#3a2450', '#8a2ac0', '#c9b6dc', '#562a6e', '#b03a86', '#241630'], eye: ['#ff4d6d', '#ff4d6d', '#ffb02e', '#ff4d6d', '#ff4d6d', '#ffb02e'] } },
];
HV.BOARDS = [
  { id: 'palace', name: 'Hoàng Cung', price: 0, note: 'Đá cẩm thạch giữa trời xanh', a: '#fbf6e9', b: '#5f9fe0', frame: '#f3e2b3', edge: '#c99b3f', ink: '#7a5a1c', sky: ['#1f7fe0', '#6cc0f7', '#e8f8ff'], under: '#dff3ff', floor: '#e9eef6', floor2: '#cfdcec', sun: '#fff3d6', sunI: 2.05, hemi: ['#dff1ff', '#c9b9a6', 1.1], mote: 'spark', moteC: ['#ffffff', '#fff0b0'], hl: '#ffd12e' },
  { id: 'xmas', name: 'Làng Giáng Sinh', price: 800, music: 'xmas', fresh: 1, note: 'Ông già Noel mang hộp quà tới mở màn mỗi trận', a: '#fff4e6', b: '#c9414c', frame: '#1f5a40', edge: '#ffc93c', ink: '#ffe9b8', sky: ['#0a1536', '#223f80', '#8aa9dc'], under: '#a9bfe6', floor: '#f4f9ff', floor2: '#d3e2f3', sun: '#fff0da', sunI: 1.95, hemi: ['#d3e0ff', '#8a7086', 1.2], mote: 'flake', moteC: ['#ffffff', '#e4f3ff'], hl: '#ffd12e', night: 1 },
  { id: 'sakura', name: 'Vườn Anh Đào', price: 150, note: 'Bàn gỗ dưới mưa hoa', a: '#ffe9d0', b: '#c0705c', frame: '#7d3f34', edge: '#5a2a24', ink: '#ffe0c4', sky: ['#f58fb4', '#ffc4d4', '#fff1e6'], under: '#ffe1e6', floor: '#a9d07c', floor2: '#94c068', sun: '#ffe6cf', sunI: 2.0, hemi: ['#ffeaf0', '#c79c86', 1.15], mote: 'petal', moteC: ['#ffb3cc', '#ffd6e4', '#ff94b8'], hl: '#5fd6a0' },
  { id: 'snow', name: 'Đỉnh Băng Tuyết', price: 250, note: 'Băng xanh và tuyết rơi', a: '#f7fcff', b: '#7fb4d6', frame: '#d6ecf8', edge: '#5f97bb', ink: '#2f6384', sky: ['#3d78b8', '#9cc9e6', '#f2fafe'], under: '#e8f4fb', floor: '#f8fcff', floor2: '#dcecf6', sun: '#fdf6ec', sunI: 1.9, hemi: ['#e8f6ff', '#a9c0d4', 1.2], mote: 'snow', moteC: ['#ffffff'], hl: '#ff9a3d' },
  { id: 'neon', name: 'Phố Neon', price: 400, note: 'Sân thượng thành phố đêm', a: '#3b4660', b: '#1b2133', frame: '#10141f', edge: '#19d3ff', ink: '#7fe9ff', sky: ['#080c1c', '#1c2450', '#c23a7c'], under: '#241a3c', floor: '#1a2030', floor2: '#222b40', sun: '#cfe0ff', sunI: 1.95, hemi: ['#a9c4ff', '#6a3a66', 1.25], mote: 'spark', moteC: ['#19e0ff', '#ff3d96'], hl: '#19e0ff', night: 1 },
  { id: 'volcano', name: 'Hỏa Diệm Sơn', price: 550, note: 'Đá núi lửa và dung nham', a: '#e2b48c', b: '#5a2f2b', frame: '#2e1c1e', edge: '#ff7a2e', ink: '#ffb070', sky: ['#2a0f16', '#8c2a20', '#ff9a4a'], under: '#ff6a24', floor: '#4a2e2e', floor2: '#3c2425', sun: '#ffd9b0', sunI: 2.0, hemi: ['#ffd0b0', '#a03a20', 1.15], mote: 'spark', moteC: ['#ff8a2e', '#ffd05c'], hl: '#ffe14d', night: 1 },
  { id: 'cosmos', name: 'Dải Ngân Hà', price: 800, note: 'Lơ lửng giữa các hành tinh', a: '#d9e6ff', b: '#4a5fae', frame: '#1a2350', edge: '#8fb4ff', ink: '#d6e4ff', sky: ['#050818', '#141c4a', '#3a4c9a'], under: '#0a0f2c', floor: '#28346c', floor2: '#202a5a', sun: '#f0f4ff', sunI: 1.95, hemi: ['#cfdcff', '#5a4a9a', 1.15], mote: 'spark', moteC: ['#ffffff', '#a9d0ff', '#ffd9f0'], hl: '#ffd12e', night: 1 },
];
HV.LEVELS = [
  { id: 'novice', name: 'Tập sự', note: 'Hay đi nhầm, hợp người mới', coins: 20, ai: { depth: 1, naive: 1, noise: 130, blunder: 0.2, time: 400 } },
  { id: 'easy', name: 'Dễ', note: 'Biết ăn quân, tính ngắn', coins: 40, ai: { depth: 2, noise: 60, time: 900 } },
  { id: 'mid', name: 'Vừa', note: 'Ít sai, biết phối hợp', coins: 60, ai: { depth: 3, noise: 14, time: 1500 } },
  { id: 'hard', name: 'Khó', note: 'Tính sâu, không nương tay', coins: 80, ai: { time: 1600 } },
];
HV.FIREBASE = 'https://cuocchiencovua-default-rtdb.asia-southeast1.firebasedatabase.app';          // địa chỉ Realtime Database cho đấu online
HV.ONLINE = { win: 80, draw: 20, min: 10 };          // xu khi đấu online, chỉ tính ván đã đi từ 10 nước trở lên (cộng cả hai bên)
HV.EMOTES = [['happy', 'Xin chào!'], ['angry', 'Xem chiêu đây!'], ['scare', 'Ối, nguy rồi!'], ['happy', 'Hay quá!'], ['hurt', 'Đau quá đi…'], ['normal', 'Nhanh lên nào!']];
HV.DRAW = 10;                                            // xu khi hòa AI (thắng AI: xem coins ở từng cấp)
HV.byId = (l, id) => l.find((x) => x.id === id) || l[0];
