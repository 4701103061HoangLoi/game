# Neon Dodge

Arcade cho thanh thiếu niên theo lựa chọn người dùng. Màn hình game là trung tâm, không có trang quảng cáo. Bảng điều khiển camera đứng bên phải, xuống dưới trên điện thoại.

Thế giới thị giác: đường đua điện tử về đêm, nền mực tím đậm, vạch đường xanh ngọc, chướng ngại vật cam san hô. Chữ tiêu đề Chakra Petch, nội dung Be Vietnam Pro, font tự lưu. Điểm số tabular. Các khối giao diện phẳng; đường viền mảnh, góc 12px, nút chính xanh ngọc. Trạng thái không chỉ dựa vào màu.

Canvas 2D vẽ phối cảnh ba làn, đường chân trời và nhân vật robot hai chân, giày tách riêng, không có thanh ngang dưới chân. Một lớp phủ trực tiếp trên đường chạy chứa hướng dẫn, đếm ngược, tạm dừng hoặc kết quả. Bàn phím, chạm và camera đều phải có cách thao tác rõ ràng; trạng thái nhận diện và hiệu chỉnh luôn hiển thị ngoài vùng chơi.

Camera chỉ dùng cử chỉ đầu: mỗi lần xoay mặt trái/phải chuyển một làn, đầu về vị trí nghỉ giữ nguyên làn, ngẩng để nhảy, cúi đầu để chui. Hướng dẫn và khung hiệu chỉnh minh họa khuôn mặt; người chơi có thể ngồi.

Hướng dẫn lần đầu dùng một bảng ngắn phía trên đường chạy, mỗi lần một động tác. Nhân vật và các nút thật vẫn nhìn thấy, không dùng hộp thoại che toàn bộ màn hình. Tiến độ bốn bước, nút bỏ qua và liên kết tập lại luôn rõ ràng. Lượt tập không tạo vật cản hoặc ghi điểm.

## Gesture Quest — Game 2

Giữ phong cách arcade và bộ font của game 1, đổi khu vực trung tâm thành khung camera lớn bên trái, thử thách và tiến độ giữ bên phải. Xanh ngọc biểu thị tay; cam nhạt biểu thị mặt, luôn đi cùng chữ và biểu tượng SVG. Video và khung nhận diện phản chiếu cùng chiều, tính đúng khoảng đệm khi tỷ lệ camera khác khung xem.

Mỗi lần chỉ một yêu cầu, tên động tác lớn, biểu tượng nét rõ và chỉ dẫn ngắn. Thời gian 60 giây và điểm nằm đầu bảng; thông báo phải thả động tác sau khi được điểm. Hiệu chỉnh hiện dưới camera; chế độ tập hiển thị riêng phím và nút giữ. Trên điện thoại xếp camera trước, thử thách sau; không thu nhỏ nút thành biểu tượng khó hiểu. Camera chỉ bật sau thao tác chủ động, trạng thái đang tải, hiệu chỉnh, lỗi, tạm dừng và hết giờ đều có lời giải thích.
