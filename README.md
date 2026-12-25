# Build Your City

Game xây dựng thành phố 2D pixel art, góc nhìn từ trên xuống. Viết bằng Phaser 3, chạy được trên máy tính và điện thoại.

**Chơi:** mở `index.html` trong trình duyệt, không cần cài đặt hay build. Muốn chạy qua web server thì dùng `npx serve .`.

**Game thứ hai trong repo:** [Cuộc chiến cờ vua](co-vua/README.md), cờ vua 3D với quân cờ là nhân vật anime. Mở `co-vua/index.html` để chơi.

## Tính năng
- **Bản đồ** 64×64: bật/tắt lưới, kéo để di chuyển, cuộn chuột hoặc chụm 2 ngón để zoom.
- **Công cụ:** Đường, Nhà ở, Cửa hàng, Công nghiệp (Nhà máy, Mỏ sắt, Mỏ đá), Dịch vụ (Nhà máy điện, Điện mặt trời, Trạm cứu hỏa, Công viên), Giao thông (Vòng xuyến, Đèn giao thông), Phá dỡ, Hoàn tác/Làm lại.
- **Thanh trên:** giờ trong game, tiền, số công trình, dân số, điện (MW), độ hài lòng, tốc độ (dừng/1x/2x/4x), Mới/Lưu/Tải (localStorage, có tự lưu).
- **Nhu cầu** Nhà ở/Cửa hàng/Công nghiệp hiển thị dạng thanh %.
- **Giao thông:** xe tìm đường bằng A*, chạy bên phải, có giờ cao điểm. Đèn giao thông theo chu kỳ, vòng xuyến có quy tắc nhường đường, nhật ký kẹt xe. Chạm vào xe để xem lộ trình.
- **Chuỗi cung ứng:** mỏ sắt và mỏ đá (đặt trên đốm quặng) → nhà máy → cửa hàng. Bán cho cửa hàng trong thành phố được thêm 20% so với xuất khẩu. Cửa hàng thiếu hàng sẽ nhập từ ngoại thành.
- **Điện và cháy:** điện tính theo MW. Hỏa hoạn có đồng hồ đếm ngược, xe cứu hỏa chạy theo đường bộ đến dập lửa.
- **Báo cáo thu nhập:** theo nguồn, theo từng cơ sở, chi phí xây dựng và bảo trì. Lọc theo Hôm nay, Hôm qua hoặc Tất cả.
- **Thị trưởng:** chỉnh thuế, xem độ hài lòng và các yếu tố ảnh hưởng, bầu cử mỗi 6 ngày. Có tiền cá nhân để mở quán cà phê riêng hoặc quyên góp cho thành phố.
- **Ngày và đêm:** ban đêm có đèn đường, đèn xe và cửa sổ sáng.
- **Khác:** hướng dẫn lần đầu, nút "?" giải thích cơ chế, âm thanh nhẹ (có nút tắt).

## Cấu trúc
| File | Nội dung |
|---|---|
| `src/textures.js` | Pixel art tạo bằng code (không dùng file ảnh) |
| `src/data.js` | Thông số công trình, công cụ, tên |
| `src/main.js` | Scene chính: bản đồ, thao tác, hoàn tác, lưu/tải, ngày đêm |
| `src/traffic.js` | Xe, A*, làn đường, đèn, vòng xuyến, kẹt xe |
| `src/sim.js` | Kinh tế, cung ứng, điện, cháy, nhu cầu, hài lòng, bầu cử |
| `src/ui.js` | Giao diện DOM, bảng, hướng dẫn, trợ giúp |
| `src/audio.js` | Âm thanh tạo bằng Web Audio |
| `lib/phaser.min.js` | Phaser 3.90 (MIT) |
