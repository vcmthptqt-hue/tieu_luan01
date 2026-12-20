# QMap — Bản đồ du lịch thông minh Quy Nhơn

**QMap** (`Quy Nhơn AI Map`) là ứng dụng WebGIS & mô phỏng thuật toán AI tương tác dành cho thuyết trình học thuật và khám phá du lịch Quy Nhơn.

- **Tên thương hiệu**: `QMap` (`Quy Nhơn AI Map`)
- **Tên miền dự kiến**: `https://minhtayson.id`
- **Chữ ký tác giả**: `@it.48t`
- **Ngôn ngữ**: Tiếng Việt
- **Chế độ dữ liệu**: Mặc định **Demo Mode** (không cần API key), ghi nhãn rõ ràng dữ liệu minh họa.

## Tính năng chính

1. **Bản đồ tương tác WebGIS (Leaflet + OpenStreetMap)**:
   - Gom cụm điểm du lịch (clustering) theo mức zoom, bộ lọc danh mục & khu vực, tìm kiếm tiếng Việt không dấu.
   - Nút GPS ("Vị trí của tôi") có fallback demo minh bạch khi trình duyệt không cấp quyền.
   - Tự động chuyển sang nền **Chỉ đồ thị (SVG Offline Fallback)** khi không tải được tile OSM.
2. **Mô phỏng 4 thuật toán tìm đường**:
   - **BFS**, **DFS**, **Dijkstra**, **A\*** (Binary Min Heap thực tế, có hỗ trợ mở lại đỉnh khi heuristic không nhất quán).
   - 2 chế độ đồ thị: **Đồ thị học thuật 6 đỉnh** (`S, A, B, C, D, E` — gắn nhãn *Dữ liệu minh họa*) và **Đồ thị Quy Nhơn mở rộng** (16 đỉnh, 22 cạnh, có đoạn một chiều).
   - Điều khiển phát từng bước (`Play`, `Pause`, `Prev`, `Next`, `Reset`, `Replay`, `Seek`, tốc độ `0.25x–4x`), bảng trạng thái `OPEN / CLOSED`, `g/h/f/cha`, giả mã đồng bộ từng dòng và **Chế độ thuyết trình** (`F`).
   - So sánh hiệu năng 4 thuật toán (đo trung vị bằng `performance.now()`), biểu đồ cột Recharts, xuất CSV và chồng tuyến lên bản đồ.
3. **Biểu diễn tri thức & Trợ lý AI cục bộ**:
   - **Frame (Khung tri thức)** cho 20 địa điểm Quy Nhơn (`Slot | Filler | Kế thừa | Nguồn dữ liệu`).
   - **Hệ luật IF–THEN** (10 luật suy diễn minh bạch) đồng bộ với tab **Luật IF–THEN**.
   - **Chatbot rule-based tiếng Việt không dấu**: trả về Explainable Cards, cảnh báo thiếu dữ liệu và nút **Vẽ lên bản đồ**.
   - **Lập lịch trình nhiều điểm**: ma trận đường đi A\* giữa các cặp điểm, hoán vị tối ưu chính xác (≤ 5 điểm) và Nearest Neighbor (> 5 điểm).
4. **Chi tiết địa điểm & Trải nghiệm di động**:
   - Ngăn chi tiết bên phải 4 tab (Tổng quan & Frame, AI Phân tích, Đánh giá, Video Shorts/TikTok) — không tự bịa video ID.
   - Đóng/mở ngăn chi tiết hoặc lọc POI **không** làm mất trace thuật toán.
   - Giao diện responsive Desktop / Tablet / Mobile Bottom Sheet.

## Cài đặt & chạy cục bộ

```bash
npm install
npm run dev
```

Các lệnh kiểm tra khác:

```bash
# Kiểm tra kiểu TypeScript
npm run lint

# Chạy unit tests (thuật toán & suy diễn tri thức)
npx --yes tsx --test tests/algorithms.test.ts tests/knowledge.test.ts

# Build bản production
npm run build
```

## Phím tắt hữu ích

| Phím | Chức năng |
| :---: | :--- |
| `Space` | Phát / Tạm dừng mô phỏng |
| `←` / `→` | Bước trước / Bước tiếp |
| `R` | Đặt lại mô phỏng |
| `F` | Bật / Tắt chế độ thuyết trình |
| `C` | Chạy so sánh 4 thuật toán |
| `1` – `4` | Chọn nhanh BFS / DFS / Dijkstra / A\* |
| `Escape` | Đóng Drawer hoặc thoát chế độ thuyết trình |

## Tài liệu chi tiết

- [`docs/ALGORITHMS.md`](docs/ALGORITHMS.md): Mô tả thuật toán, hàm heuristic, cấu trúc dữ liệu và ví dụ trace.
- [`docs/DATA-SOURCES.md`](docs/DATA-SOURCES.md): Nguồn dữ liệu, giới hạn Demo Mode và quy tắc minh bạch.
- [`docs/PRESENTATION.md`](docs/PRESENTATION.md): Kịch bản thuyết trình 10 phút với QMap.
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md): Hướng dẫn triển khai GitHub Pages, Vercel và trỏ tên miền `minhtayson.id`.
- [`PROJECT_STATUS.md`](PROJECT_STATUS.md): Nhật ký tiến độ từng phase.

---

Phát triển cho đồ án QMap · **`@it.48t`**
