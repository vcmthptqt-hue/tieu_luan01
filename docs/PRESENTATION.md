# Kịch bản thuyết trình 10 phút với QMap

1. **Mở đầu (1 phút)**: Giới thiệu mục tiêu QMap — kết hợp WebGIS Quy Nhơn với mô phỏng thuật toán AI (`BFS`, `DFS`, `Dijkstra`, `A*`) và suy diễn tri thức (`Frame`, `IF–THEN`).
2. **Đồ thị học thuật 6 đỉnh (2.5 phút)**:
   - Bật **Chế độ thuyết trình** (`F`).
   - Đang ở `A*`, nhấn **Bước tiếp** (`→`) qua từng bước từ `S` → `A` (`f=7.0`) → `C` → `D` (`7.6 km`).
   - Chỉ bảng `OPEN / CLOSED`, `g/h/f/cha` và dòng giả mã đồng bộ ở thanh Inspector bên dưới.
3. **So sánh 4 thuật toán (2 phút)**:
   - Nhấn `C` (hoặc nút **So sánh 4 thuật toán**).
   - So sánh `DFS` (`S → A → B → D`, 8.4 km, không tối ưu) với `Dijkstra` và `A*` (`S → C → D`, 7.6 km), nhấn bật **Chồng tuyến** và xuất CSV nếu cần.
4. **Quy Nhơn mở rộng & Chatbot AI cục bộ (3 phút)**:
   - Chuyển sang **Quy Nhơn mở rộng**.
   - Mở tab **Chatbot**, nhấn một câu hỏi gợi ý (ví dụ: *"Lịch trình 1 ngày biển + ăn uống ngân sách 500k"*).
   - Cho thấy **Explainable Card** tự mở tab **Luật IF–THEN**, nhấn **Vẽ lên bản đồ** để xem lộ trình đa điểm A\*.
   - Nhấn một địa điểm để mở Right Drawer (4 tab: Tổng quan & **Khung tri thức Frame**, AI Phân tích, Đánh giá, Video) — nhấn mạnh việc mở Drawer không làm reset trace thuật toán.
5. **Tổng kết & Minh bạch (1.5 phút)**: Nêu rõ QMap đang ở Demo Mode, kiến trúc sẵn sàng cắm OSMnx / API phía server và triển khai trên `minhtayson.id`.
