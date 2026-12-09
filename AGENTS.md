# Repository Guidelines

## Mục tiêu
Xây dựng hai game web dùng camera, giao diện tiếng Việt. Repo trống; đây là kế hoạch triển khai.

## Phạm vi hai game
- **Né chướng ngại vật:** người chơi nghiêng người trái/phải để di chuyển nhân vật giữa ba làn. Chướng ngại vật tiến tới; sống sót tăng điểm, va chạm kết thúc lượt. Có đếm ngược, điểm và chơi lại.
- **Thử thách cử chỉ:** hiện yêu cầu ngẫu nhiên như mở bàn tay hoặc nắm tay. Giữ đúng cử chỉ trong thời gian quy định để ghi điểm; hết giờ kết thúc lượt. Ưu tiên cử chỉ tay cho bản đầu; nhận diện biểu cảm là mở rộng sau.

## Cấu trúc dự kiến
- `src/games/`: luật chơi và hiển thị từng game.
- `src/camera/`: quyền camera, nhận diện, hiệu chỉnh và ánh xạ điều khiển dùng chung.
- `src/ui/`: menu, hướng dẫn, điểm và thông báo lỗi.
- `public/`: hình ảnh, âm thanh, mô hình nhận diện.
- `tests/`: kiểm thử logic và luồng trình duyệt.

## Công nghệ và lệnh
Dùng TypeScript, Vite và Canvas 2D; chọn thư viện nhận diện khi triển khai. Tránh backend ở bản đầu.

Khi khởi tạo `package.json`, cung cấp:
- `npm install`: cài phụ thuộc.
- `npm run dev`: chạy cục bộ.
- `npm run build`: kiểm tra kiểu và tạo bản production.
- `npm test`: chạy Vitest.

Các lệnh cần cấu hình trước.

## Quy ước mã
Thụt lề hai khoảng trắng; dùng `camelCase` cho hàm/biến, `PascalCase` cho kiểu. Tách luật chơi khỏi nhận diện. Làm mượt tín hiệu, đặt ngưỡng tin cậy và chống ghi điểm lặp khi giữ cử chỉ.

## Camera và kiểm thử
Chỉ mở camera sau thao tác đồng ý; xử lý tại thiết bị, không lưu hoặc tải video lên. Dùng HTTPS hoặc localhost. Dừng camera khi thoát; tạm dừng khi mất dấu. Có hiệu chỉnh và điều khiển bàn phím dự phòng.

Đặt test `*.test.ts`; kiểm tra chuyển làn, va chạm, điểm, hẹn giờ và nhận diện bằng dữ liệu giả. Kiểm tra webcam thật: từ chối quyền, thiếu camera, ánh sáng yếu, ảnh phản chiếu và chơi lại.

## Commit và pull request
Chưa có lịch sử Git khả dụng. Dùng `feat:`, `fix:`, `docs:`. PR ghi thay đổi, cách kiểm thử, issue liên quan và ảnh/video nếu sửa giao diện.
