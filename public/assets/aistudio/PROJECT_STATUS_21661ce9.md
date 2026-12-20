# PROJECT_STATUS.md — QMap (Quy Nhơn AI Map)

Cập nhật lần cuối: 2026-12-20

## Tổng quan trạng thái các Phase

| Phase | Tên | Trạng thái | Ghi chú |
| :---: | :--- | :--- | :--- |
| 1 | Audit & Setup | IN PROGRESS | Đã đọc toàn bộ `QMAP_MASTER_PROMPT.md`, 5 ảnh `references/ui-reference-01..05.png`, và trích xuất `documents/tieu-luan.pdf` (thực tế là tệp Word `.docx` mang đuôi `.pdf`). Đang cài dependencies. |
| 2 | Core UI (Coastal Map Studio) | NOT TESTED | Chưa triển khai |
| 3 | Interactive Map (Leaflet + Clustering + GPS) | NOT TESTED | Chưa triển khai |
| 4 | Graph Algorithms (BFS, DFS, Dijkstra, A* + Tests) | NOT TESTED | Đã xác minh toán học đồ thị 6 đỉnh Hình 4.1 / Bảng 4.1 / Mục 4.5 |
| 5 | Visualization (Trace, Playback, Compare, Presentation) | NOT TESTED | Chưa triển khai |
| 6 | Knowledge & AI (Frames, IF–THEN, Local Chatbot, Multi-stop) | NOT TESTED | Chưa triển khai |
| 7 | Tourism Details (Right Drawer, Reviews, Video, Adapters) | NOT TESTED | Chưa triển khai |
| 8 | Responsive & Polish (Desktop, Tablet, Mobile Bottom Sheet) | NOT TESTED | Chưa triển khai |
| 9 | Testing (Vitest + Chrome DevTools MCP + Build) | NOT TESTED | Chưa triển khai |
| 10 | GitHub & Documentation (README, Workflows, Docs) | NOT TESTED | Chưa triển khai |

## Phát hiện quan trọng từ tài liệu tiểu luận
- `documents/tieu-luan.pdf` có chữ ký byte `50 4B 03 04` (định dạng ZIP / `.docx`), đã giải nén tạm vào thư mục scratch để đọc toàn bộ 296 dòng văn bản và 5 hình ảnh nhúng (`Hình 3.1`, `Hình 4.1`, `Hình 4.2`).
- Đồ thị 6 đỉnh (`S, A, B, C, D, E`), 8 cạnh vô hướng (Bảng 4.1), heuristic `h(S)=6.5, h(A)=5.8, h(B)=4.8, h(C)=4.2, h(D)=0.0, h(E)=6.0`.
- Đã kiểm tra tính admissible và consistent: **nhất quán hoàn toàn** (`S → C → D`, tổng chi phí `7.6 km`, khớp 4 bước chạy tay Mục 4.5).
