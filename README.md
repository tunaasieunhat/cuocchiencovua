# Cuộc chiến cờ vua

Cờ vua 3D (three.js) với quân cờ là nhân vật anime. Luật giữ nguyên, nhiệm vụ là bảo vệ quân Vua.

Mở `index.html` bằng trình duyệt là chơi được, không cần cài đặt hay mạng.

Trong repo còn game thứ hai: [Build Your City](thanh-pho/README.md), xây thành phố 2D, mở `thanh-pho/index.html`.

## Có gì

- Đấu với máy 4 cấp, hoặc 2 người chung máy. Đủ luật: nhập thành, bắt tốt qua đường, phong cấp, các kiểu hòa.
- Mỗi nhân vật có chiêu ăn quân riêng, đếm liên hoàn khi ăn liên tiếp, linh hồn quân bị ăn bay về khay.
- Vào trận có màn VS và quân đáp xuống bàn. Chiếu hết có hoạt cảnh kết liễu Vua. Đều bỏ qua được.
- Kết ván hiện chữ VICTORY hoặc LOSE kèm giọng đọc.
- Nhạc nền đổi theo tình huống: trang chủ, trong trận, Vua bị chiếu, kết liễu, thắng, thua. Tắt riêng được.
- Thắng máy nhận xu để mở 5 bộ nhân vật và 6 bàn cờ. Chơi 2 người không có xu.
- Tự lưu xu, đồ đã mở và ván đang chơi dở.

## Mã nguồn

| File | Việc |
| --- | --- |
| `src/engine.js`, `src/ai.js` | Luật cờ và máy chơi (chạy trong Web Worker) |
| `src/data.js` | Nhân vật, bộ quân, bàn cờ, giá, cấp độ, mức thưởng |
| `src/sculpt.js`, `faces.js`, `heroes.js`, `world.js` | Dựng nhân vật, khuôn mặt, bàn cờ và cảnh |
| `src/stage.js`, `actors.js` | Máy quay, hiệu ứng, chiêu ăn quân, hoạt cảnh kết liễu |
| `src/game.js`, `store.js`, `ui.js`, `audio.js` | Luồng ván đấu, lưu trữ, giao diện, âm thanh |
| `src/music.js`, `music/` | Nhạc nền: file, vòng lặp và độ to từng bài |

Muốn đổi giá hoặc mức thưởng thì sửa `src/data.js`.

Thư viện: three.js (MIT). Phông chữ: Dela Gothic One, Be Vietnam Pro (OFL). Giấy phép nằm trong `lib/` và `fonts/`.

Nhạc do chủ dự án cung cấp: The Royal Gambit, Before the Next Move, Seconds Before the Crown, Weight of Victory, Ascending the Ivory Gate, The Long Walk Back. Giọng đọc tạo bằng Kokoro-82M (Apache 2.0).
