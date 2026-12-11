# Gesture Quest — Game 2

Game thử thách **15 cử chỉ tay và động tác mặt** bằng camera, giao diện tiếng Việt. Độc lập với `../game-1/`.

## Khởi động

Node.js 20.19+ hoặc 22.12+, npm:

```sh
cd game-2
npm install
npm run dev
```

Mở **http://localhost:5174**. Camera cần localhost hoặc HTTPS. Bản production: `npm run build`, sau đó `npm run preview` tại **http://localhost:4174** hoặc đưa `dist/` lên static hosting HTTPS.

## Cách chơi

1. Bấm **Bật camera** và cho phép trình duyệt sử dụng webcam. Không tự mở camera khi tải trang.
2. Nhìn thẳng, khép miệng, giữ mặt bình thường, mở cả hai mắt khoảng hai giây để hiệu chỉnh. Đưa mặt và một bàn tay vào khung hình; đủ sáng, không che mặt.
3. Bắt đầu lượt **60 giây**. Làm theo yêu cầu, giữ đúng **0,6 giây** để được **10 điểm**. Thả động tác vừa làm về trạng thái bình thường ít nhất 0,25 giây trước yêu cầu tiếp theo. Giữ nguyên động tác không cộng điểm lặp.
4. Thử thách xen kẽ tay và mặt, mỗi yêu cầu **8 giây**. Quá hạn sẽ ghi một lần bỏ lỡ và chuyển yêu cầu mới. Hết 60 giây hiện kết quả, có thể chơi lại.

| Nhóm | Động tác | Phím tập |
| --- | --- | --- |
| Tay | Mở bàn tay | 1 |
| Tay | Nắm bàn tay | 2 |
| Tay | Giơ ngón cái | 3 |
| Mặt | Cười bằng hai khóe miệng | 4 |
| Mặt | Há miệng vừa phải | 5 |
| Tay | Giơ chữ V (ngón trỏ + giữa) | 6 |
| Tay | Chỉ ngón trỏ lên | 7 |
| Tay | Ngón cái hướng xuống | 8 |
| Tay | Dấu I love you (cái + trỏ + út) | 9 |
| Mặt | Nhắm một mắt, mắt còn lại mở | 0 |
| Mặt | Nhướng mày | Q |
| Mặt | Chu môi | W |
| Mặt | Ngạc nhiên (nhướng mày + há miệng) | E |
| Mặt | Cau mày | R |
| Mặt | Mím môi | T |

**Tập bằng bàn phím** không cần camera: giữ phím hoặc giữ nút tương ứng, rồi thả. Điểm tập không lưu kỷ lục camera. **Esc / P** tạm dừng/tiếp tục; rời cửa sổ hoặc mất cả tay và mặt cũng tự tạm dừng. Khi quay lại, bấm **Tiếp tục**. Camera bị đứng hình sẽ xóa tín hiệu cũ, không tiếp tục tính điểm từ ảnh bị treo.

**Hiệu chỉnh lại mặt** dùng khi chưa bắt đầu hoặc đang tạm dừng. **Tắt camera** hoặc **Về màn hình đầu** dừng webcam. Kỷ lục camera lưu riêng trên thiết bị.

## AI và riêng tư

- MediaPipe **Gesture Recognizer** phân loại một bàn tay, ngưỡng tin cậy 70%.
- **Face Landmarker** lấy độ mở hàm, hai khóe cười, độ nhắm từng mắt, nhướng/cau mày, chu môi và mím môi; hiệu chỉnh theo mặt bình thường. Ngạc nhiên cần đồng thời nhướng mày và há miệng, được ưu tiên trước hai động tác riêng lẻ. Nhắm cả hai mắt không được tính là nhắm một mắt; chớp mắt ngắn không đủ thời gian giữ. Không chẩn đoán cảm xúc hay nhận dạng danh tính.
- Hai mô hình xử lý xen kẽ trên luồng video, thử GPU rồi CPU. Mô hình và WASM nằm trong `public/`, không cần API key, backend hoặc CDN.
- Không ghi hình, lưu ảnh hoặc gửi video lên mạng. Thiết bị yếu và ánh sáng kém có thể làm nhận diện chậm; có chế độ tập thay thế.

## Mã nguồn và kiểm thử

- `src/games/gesture.ts`: thời gian, thử thách, giữ/thả và điểm.
- `src/camera/`: camera, hai mô hình và hiệu chỉnh biểu cảm.
- `src/main.ts`, `src/ui/`, `src/style.css`: giao diện, bàn phím, nút chạm, khung nhận diện.
- `tests/*.test.ts`: Vitest; `tests/e2e/`: Playwright.

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Có thể dùng `CHROMIUM_PATH=/path/to/chromium npm run test:e2e`. Test dùng tín hiệu giả cho điểm/hiệu chỉnh và cả mô hình thật trên video trống; vẫn cần thử webcam thật với đủ sáng, thiếu sáng, kính, hai tay và ảnh phản chiếu.

Tài nguyên và giấy phép: [THIRD_PARTY.md](THIRD_PARTY.md). Khi cập nhật MediaPipe, sao chép lại WASM cùng phiên bản rồi kiểm tra cả hai mô hình.
