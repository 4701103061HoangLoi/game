# Hai game điều khiển bằng camera

- [`game-1/`](game-1/): **Neon Dodge**, game né chướng ngại vật chỉ bằng cử chỉ đầu, đã triển khai.
- [`game-2/`](game-2/): thư mục riêng dành cho game thử thách cử chỉ, chưa triển khai.

## Chạy game 1

Yêu cầu Node.js 20.19+ hoặc 22.12+ và npm.

```sh
cd game-1
npm install
npm run dev
```

Mở **http://localhost:5173** trên máy đang chạy game. Không mở trực tiếp `index.html`. Khi dùng camera trên thiết bị khác hoặc đưa lên hosting, cần HTTPS; địa chỉ HTTP trong mạng LAN thường không được cấp camera.

## Cách chơi

Lần chơi đầu, sau khi chọn điều khiển bằng camera hoặc bàn phím, game hướng dẫn bốn động tác: sang trái, sang phải, nhảy và giữ cúi. Bài tập dùng các nút và cử chỉ thật, không có vật cản hay tính điểm. Có thể **Bỏ qua hướng dẫn** để vào lượt chơi ngay.

Hoàn thành hoặc bỏ qua sẽ được ghi nhớ trên thiết bị. Muốn luyện lại, chọn **Tập chơi lại** ở màn hình bắt đầu hoặc sau khi kết thúc lượt. Nếu trình duyệt chặn lưu dữ liệu hoặc bạn xóa dữ liệu trang web, hướng dẫn có thể hiện lại khi mở trang lần sau.

1. Nhấn **Bật camera để chơi**, đồng ý quyền camera và chờ AI khởi động.
2. Có thể ngồi chơi. Đưa mặt vào giữa khung hình, nhìn thẳng vào camera và giữ đầu yên khoảng hai giây để hiệu chỉnh.
3. Nhấn **Bắt đầu bằng camera**. Mỗi lần xoay mặt trái/phải chuyển một làn theo hướng đó. Nhìn về phía trước giữ nguyên làn hiện tại, không tự về giữa. Muốn chuyển thêm một làn cùng hướng, đưa mặt về phía trước rồi xoay lại; giữ nguyên hướng xoay không chuyển liên tục. Từ làn ngoài, xoay một lần theo hướng ngược lại để sang làn giữa. Ngẩng đầu nhẹ để nhảy; cúi đầu và giữ để chui dưới vật cản. Đưa đầu về hướng nhìn thẳng trước khi ngẩng để nhảy lần tiếp theo. Camera hiển thị như gương; luôn giữ mặt trong khung hình. Dịch người hoặc đầu trong khung hình mà không đổi góc sẽ không điều khiển game.
4. **Khối cao màu cam:** đổi làn. **Rào thấp màu vàng:** nhảy qua. **Thanh trên cao màu hồng:** cúi chui dưới. Đổi làn cũng tránh được cả ba loại. Điểm tăng theo thời gian sống sót, tốc độ tăng mỗi 15 giây. Va chạm kết thúc lượt.

Không có camera: chọn **Chơi bằng bàn phím**, dùng **← → / A D** đổi làn, **↑ / Space** để nhảy, giữ **↓ / S** để cúi; thả phím để đứng lại. Trên điện thoại dùng nút trái/phải, **Nhảy** và giữ nút **Giữ để cúi**. Không nhảy liên tiếp khi còn trên không hoặc khi đang cúi.

**Esc / P** để tạm dừng hoặc tiếp tục. Khi camera mất dấu, game dừng và chỉ tiếp tục khi bạn nhấn nút. **Đo lại** dùng khi tạm dừng; **Về màn hình bắt đầu** cũng tắt camera.

Chỉ cần cử động đầu nhẹ trong phạm vi thoải mái, không cần đứng lên hoặc nhảy bằng cơ thể. Kỷ lục lưu bằng `localStorage` trên thiết bị; không có tài khoản hoặc bảng xếp hạng online.

## Build và kiểm thử

Chạy các lệnh trong `game-1/`:

```sh
npm test                # Vitest: luật chơi và ánh xạ góc đầu
npm run build          # Kiểm tra TypeScript và tạo dist/
npm run preview        # Xem bản build tại localhost:4173
npx playwright install chromium  # Cài trình duyệt kiểm thử lần đầu
npm run test:e2e        # Luồng chơi, camera lỗi, hủy camera, responsive
```

Có thể dùng Chromium sẵn có: `CHROMIUM_PATH=/path/to/chromium npm run test:e2e`.

Đưa nội dung `game-1/dist/` lên static hosting có HTTPS. Giữ nguyên các thư mục `models/`, `wasm/`, `fonts/`; Vite đã cấu hình đường dẫn tương đối để hỗ trợ hosting dưới thư mục con.

## AI và dữ liệu

Game dùng [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js) để lấy ma trận hướng khuôn mặt. Góc xoay trái/phải (yaw) điều khiển làn, góc cúi/ngẩng (pitch) điều khiển cúi/nhảy; không dùng vai hoặc vị trí cơ thể. Có lọc rung, hiệu chỉnh hướng nhìn thẳng và ngưỡng vào/ra riêng. Mô hình, WebAssembly và font được phục vụ cùng game; video được xử lý cục bộ, không ghi hình, không gửi frame lên máy chủ. Không cần API key.

Mô hình khuôn mặt khoảng 3,6 MB; hai bản WASM (SIMD và dự phòng) khoảng 21 MB. AI chỉ tải khi bật camera. Thử GPU trước, dùng CPU nếu khởi tạo GPU thất bại. Nhận diện có thể chậm trên điện thoại yếu hoặc không ổn định khi thiếu ánh sáng; dùng bàn phím khi cần.

Nguồn tài nguyên và giấy phép xem [`game-1/THIRD_PARTY.md`](game-1/THIRD_PARTY.md). Kiểm thử tự động không thay thế việc kiểm tra độ nhạy và ánh sáng bằng webcam thật.
