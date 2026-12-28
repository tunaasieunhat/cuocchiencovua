# Cuộc chiến cờ vua

Cờ vua 3D (three.js) với quân cờ là nhân vật anime. Luật giữ nguyên, nhiệm vụ là bảo vệ quân Vua.

Mở `index.html` bằng trình duyệt là chơi được, không cần cài đặt hay mạng. Riêng đấu online cần có mạng.

Trong repo còn game thứ hai: [Build Your City](thanh-pho/README.md), xây thành phố 2D, mở `thanh-pho/index.html`.

## Có gì

- Đấu với AI 4 cấp, đấu online, hoặc 2 người chung máy. Đủ luật: nhập thành, bắt tốt qua đường, phong cấp, các kiểu hòa.
- Mỗi nhân vật có chiêu ăn quân riêng, đếm liên hoàn khi ăn liên tiếp, linh hồn quân bị ăn bay về khay.
- Vào trận có màn VS và quân đáp xuống bàn. Chiếu hết có hoạt cảnh kết liễu Vua. Đều bỏ qua được.
- Kết ván hiện chữ VICTORY hoặc LOSE kèm giọng đọc.
- Nhạc nền đổi theo tình huống: trang chủ, trong trận, Vua bị chiếu, kết liễu, thắng, thua. Tắt riêng được.
- Thắng AI nhận 20, 40, 60, 80 xu theo cấp, thắng online 80 xu, để mở 6 bộ nhân vật và 7 bàn cờ. Chơi chung máy không có xu.
- Chủ đề Giáng sinh: bàn Làng Giáng Sinh (ông già Noel cưỡi tuần lộc thả hộp quà, hộp nổ ra quân cờ) và bộ Đêm Giáng Sinh (6 chiêu ăn quân, 6 đòn kết liễu riêng).
- Đấu online: tạo phòng rồi gửi link hoặc mã 5 ký tự, hoặc tìm đối thủ ngẫu nhiên. Mỗi nước 90 giây, có xin hòa, biểu cảm, đấu lại, rớt mạng thì tự nối lại trong 60 giây.
- Đặt tên người chơi ở trang chủ, tên hiện trong trận và khi đấu online.
- Tự lưu xu, đồ đã mở và ván đang chơi dở.

## Mã nguồn

| File | Việc |
| --- | --- |
| `src/engine.js`, `src/ai.js` | Luật cờ và máy chơi (chạy trong Web Worker) |
| `src/data.js` | Nhân vật, bộ quân, bàn cờ, giá, cấp độ, mức thưởng |
| `src/sculpt.js`, `faces.js`, `heroes.js`, `world.js` | Dựng nhân vật, khuôn mặt, bàn cờ và cảnh |
| `src/stage.js`, `actors.js` | Máy quay, hiệu ứng, chiêu ăn quân, hoạt cảnh kết liễu |
| `src/xmas.js` | Màn mở trận của ông già Noel và chiêu của bộ Giáng sinh |
| `src/game.js`, `store.js`, `ui.js`, `audio.js` | Luồng ván đấu, lưu trữ, giao diện, âm thanh |
| `src/net.js` | Đấu online: phòng, tìm trận, đồng bộ nước đi, đồng hồ, nối lại |
| `src/music.js`, `music/` | Nhạc nền: file, vòng lặp và độ to từng bài |

Muốn đổi giá hoặc mức thưởng thì sửa `src/data.js`.

Đấu online chuyển tin qua Firebase Realtime Database của chủ dự án, chỉ dùng HTTPS nên không phụ thuộc hai mạng có nối thẳng được với nhau hay không. Cách cài: tạo Realtime Database trong Firebase, dán nội dung `firebase-rules.json` vào tab Rules, rồi điền địa chỉ của nó vào `HV.FIREBASE` trong `src/data.js`. Địa chỉ này không phải mật khẩu, quyền đọc ghi do luật quyết định. Gói miễn phí cho 100 kết nối cùng lúc.

Thư viện: three.js (MIT). Phông chữ: Dela Gothic One, Be Vietnam Pro (OFL). Giấy phép nằm trong `lib/` và `fonts/`.

Nhạc do chủ dự án cung cấp: The Royal Gambit, Before the Next Move, Seconds Before the Crown, Weight of Victory, Ascending the Ivory Gate, The Long Walk Back. Riêng bàn Làng Giáng Sinh: Pawn's Winter Gambit, Blizzard Gambit, Snow on the Hearth. Giọng đọc tạo bằng Kokoro-82M (Apache 2.0).
