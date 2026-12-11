# Hai game điều khiển bằng camera

Hai game độc lập, giao diện tiếng Việt, AI chạy trên thiết bị:

- [`game-1/`](game-1/): **Neon Dodge** — xoay đầu sang trái/phải để đổi làn, ngẩng đầu để nhảy.
- [`game-2/`](game-2/): **Gesture Quest** — thử thách 15 động tác tay và mặt trong 60 giây.

## Chạy cục bộ

Yêu cầu Node.js 20.19+ hoặc 22.12+ và npm. Mỗi thư mục có phụ thuộc, lệnh và bản build riêng.

```sh
cd game-1             # Hoặc cd game-2
npm install
npm run dev
```

Mở **http://localhost:5173** cho game 1, **http://localhost:5174** cho game 2. Không mở trực tiếp `index.html`. Camera cần localhost hoặc HTTPS; HTTP qua địa chỉ LAN thường không cấp quyền camera.

## Game 1 — Neon Dodge

Lần đầu có bài tập tương tác ba động tác: sang trái, sang phải, nhảy lên, có thể bỏ qua và mở lại bằng **Tập chơi lại**. Camera hiệu chỉnh đầu nhìn thẳng khoảng hai giây. Mỗi lần xoay mặt trái/phải chuyển một làn; nhìn về trước giữ nguyên làn. Muốn chuyển tiếp cùng hướng, nhìn về trước rồi xoay lại. Ngẩng nhẹ để nhảy.

Khối cam: đổi làn. Rào vàng: nhảy qua. Sống sót tăng điểm; va chạm kết thúc lượt. Bàn phím **← → / A D**, **↑ / Space** để nhảy; có nút chạm. **Esc / P** tạm dừng hoặc tiếp tục.

## Game 2 — Gesture Quest

Bấm **Bật camera**, cấp quyền và giữ mặt bình thường khoảng hai giây để hiệu chỉnh. Đưa mặt cùng một bàn tay vào khung hình rồi bắt đầu. Thử thách xen kẽ tay và mặt: giữ đúng **0,6 giây** được **10 điểm**, thả động tác vừa làm để nhận yêu cầu mới. Mỗi yêu cầu có **8 giây**, mỗi lượt **60 giây**. Có 7 cử chỉ tay (mở, nắm, ngón cái lên/xuống, chữ V, chỉ lên, I love you) và 8 động tác mặt (cười, há miệng, nhắm một mắt, nhướng mày, chu môi, ngạc nhiên, cau mày, mím môi).

Có hướng dẫn trực tiếp và khung nhận diện phản chiếu như gương. Mất cả tay và mặt sẽ tạm dừng. **Tập bằng bàn phím** dùng phím **1–9, 0, Q, W, E, R, T** hoặc giữ các nút chạm; điểm tập không lưu vào kỷ lục camera. Xem chi tiết tại [`game-2/README.md`](game-2/README.md).

## Build và kiểm thử

Chạy trong thư mục game tương ứng:

```sh
npm test                        # Vitest: luật chơi và diễn giải tín hiệu
npm run build                   # Kiểm tra TypeScript, tạo dist/
npm run preview                 # Game 1: 4173; game 2: 4174
npx playwright install chromium  # Chuẩn bị trình duyệt kiểm thử lần đầu
npm run test:e2e                 # Luồng chơi, camera, responsive
```

Có Chromium sẵn: `CHROMIUM_PATH=/path/to/chromium npm run test:e2e`.

Đưa nội dung `dist/` của từng game lên static hosting HTTPS. Giữ nguyên `models/`, `wasm/`, `fonts/`. Đường dẫn tương đối hỗ trợ hosting dưới thư mục con.

## AI và dữ liệu

Cả hai game dùng MediaPipe, không cần API key hoặc backend. Game 1 lấy hướng đầu từ Face Landmarker. Game 2 dùng Gesture Recognizer cho tay, Face Landmarker cho độ mở miệng, hai khóe cười, mắt, lông mày và môi; đây là nhận diện động tác, không suy luận cảm xúc.

Mô hình, WebAssembly và font được phục vụ cùng game; AI tải khi bật camera. Không lưu hình, không tải video lên mạng, không có analytics. Tắt camera hoặc về màn hình đầu sẽ dừng webcam. Kỷ lục chỉ lưu bằng `localStorage` trên thiết bị. AI thử GPU, dùng CPU nếu khởi tạo GPU thất bại.

Nguồn và giấy phép: [`game-1/THIRD_PARTY.md`](game-1/THIRD_PARTY.md), [`game-2/THIRD_PARTY.md`](game-2/THIRD_PARTY.md). Kiểm thử tự động không thay thế kiểm tra độ nhạy, ánh sáng và hiệu năng bằng webcam thật.
