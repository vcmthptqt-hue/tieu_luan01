# Thuật toán tìm đường & kiểm chứng học thuật — QMap

Tài liệu tóm tắt cách QMap triển khai 4 thuật toán tìm đường trong `src/algorithms/`.

## 1. Đồ thị học thuật 6 đỉnh (`src/data/essay-graph.demo.json`)

> **Lưu ý minh bạch**: Tệp gốc `documents/tieu-luan.pdf` không có mặt trong container này, vì vậy đồ thị được tái tạo từ bản tóm tắt đính kèm và gắn nhãn **"Dữ liệu minh họa"**.

- **Đỉnh**: `S, A, B, C, D, E` (mặc định `S` → `D`).
- **Cạnh vô hướng (8 cạnh)**:
  `S–A: 1.2 km`, `S–C: 3.1 km`, `S–E: 2.2 km`, `A–B: 2.2 km`, `A–C: 2.6 km`, `C–D: 4.5 km`, `B–D: 5.0 km`, `E–B: 3.5 km`.
- **Heuristic `h(u)` (km)**:
  `h(S)=6.5`, `h(A)=5.8`, `h(B)=4.8`, `h(C)=4.2`, `h(D)=0.0`, `h(E)=6.0` (chấp nhận được và nhất quán — đã kiểm chứng bằng unit test).

## 2. So sánh hành vi 4 thuật toán

| Thuật toán | Cấu trúc dữ liệu | Đảm bảo tối ưu chi phí | Kết quả trên `S → D` |
| :--- | :--- | :--- | :--- |
| **BFS** | Queue (FIFO) | Chỉ theo số cạnh | `S → C → D` (2 cạnh, 7.6 km) |
| **DFS** | Stack (LIFO) | Không | `S → A → B → D` (8.4 km) |
| **Dijkstra** | Binary Min Heap (`g(u)`) | Có (cạnh ≥ 0) | `S → C → D` (7.6 km) |
| **A\*** | Binary Min Heap (`f=g+h`) | Có nếu `h` admissible | `S → C → D` (7.6 km, 4 lần mở rộng) |

## 3. Chi tiết kỹ thuật nổi bật

- **Binary Min Heap (`priorityQueue.ts`)**: Có tie-breaking ổn định (`f`, sau đó `g`, sau đó thứ tự chèn `seq`, cuối cùng tên đỉnh) để kết quả luôn tất định.
- **Mở lại đỉnh (Node Reopening)**: A\* trong `astar.ts` xử lý cả heuristic nhất quán lẫn không nhất quán bằng cách mở lại đỉnh trong `CLOSED` khi tìm được `g` mới tốt hơn (`REOPEN_NODE`).
- **Kiểm tra Heuristic (`heuristic.ts`)**: Tự động đánh giá tính *admissible* (`h(u) ≤ h*(u)`) và *consistent* (`h(u) ≤ w(u,v) + h(v)`).
- **Benchmark (`benchmark.ts`)**: Đo thời gian chạy **trung vị** trên nhiều lần lặp bằng `performance.now()` (tách khỏi UI rendering) để so sánh khách quan.
