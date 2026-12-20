# PROJECT_STATUS.md — QMap (Quy Nhơn AI Map)

Cập nhật lần cuối: 2026-12-20

## Tổng quan trạng thái các Phase

| Phase | Tên | Trạng thái | Ghi chú |
| :---: | :--- | :--- | :--- |
| 1 | Audit & Setup | DONE | Đã đọc đầy đủ tài liệu đặc tả đính kèm tại `public/assets/aistudio/`. Lưu ý: thư mục `references/` và tệp gốc `documents/tieu-luan.pdf` không có mặt trong container này. |
| 2 | Core UI (Coastal Map Studio) | DONE | Hoàn thiện TopBar, CategoryFilterBar, AlgorithmToolbar, Sidebar 3 tab, Footer `@it.48t`, font `Be Vietnam Pro` + `JetBrains Mono`. |
| 3 | Interactive Map (Leaflet + Clustering + GPS) | DONE | Leaflet + OSM, zoom-aware clustering, GPS có demo fallback minh bạch, tự fallback sang `GraphOnlyCanvas` khi OSM lỗi nhiều lần. |
| 4 | Graph Algorithms (BFS, DFS, Dijkstra, A* + Tests) | DONE | Binary Min Heap, hỗ trợ mở lại đỉnh khi heuristic không nhất quán, kiểm tra admissibility/consistency, 15/15 unit test đạt. |
| 5 | Visualization (Trace, Playback, Compare, Presentation) | DONE | Playback đầy đủ, bảng `OPEN/CLOSED`, `g/h/f/cha`, giả mã đồng bộ, Recharts benchmark + CSV + chồng tuyến, Presentation Mode (`F`) + phím tắt. |
| 6 | Knowledge & AI (Frames, IF–THEN, Local Chatbot, Multi-stop) | DONE | 20 địa điểm Frame, 10 luật IF–THEN (gom gọn cảnh báo thời tiết `R09`), chatbot tiếng Việt không dấu với Explainable Card, lịch trình đa điểm A\*. |
| 7 | Tourism Details (Right Drawer, Reviews, Video, Adapters) | DONE | Right Drawer 4 tab (Tổng quan & Frame, AI Phân tích, Đánh giá, Video Shorts/TikTok trỏ link tìm kiếm thật — không bịa ID). Mở Drawer không reset trace. |
| 8 | Responsive & Polish (Desktop, Tablet, Mobile Bottom Sheet) | DONE | Đã kiểm chứng responsive `1440×900` và `390×844` (không tràn ngang, không che nút điều khiển, không chồng nhãn đỉnh). |
| 9 | Testing (Unit Tests + Playwright Browser Checks + Build) | DONE | `tsc --noEmit` đạt, `vite build` đạt, 15/15 unit test đạt, đã kiểm chứng 2 vòng trên headless Chromium (`playwright-cli`) với 0 lỗi console. |
| 10 | GitHub & Documentation (README, Workflows, Docs) | DONE | Hoàn thiện `README.md`, `.env.example`, `.github/workflows/deploy.yml`, `scripts/prepare-graph.py`, `docs/ALGORITHMS.md`, `docs/DATA-SOURCES.md`, `docs/PRESENTATION.md`, `docs/DEPLOYMENT.md`. |

## Ghi chú minh bạch dữ liệu
- Đồ thị học thuật 6 đỉnh (`src/data/essay-graph.demo.json`) và mạng lưới Quy Nhơn 16 nút (`public/data/quynhon-graph.json`) được gắn nhãn **"Dữ liệu minh họa"** do tệp `documents/tieu-luan.pdf` gốc không có trong workspace.
- Ảnh tham chiếu gốc (`references/`) không có trong workspace; giao diện được thiết kế theo đặc tả hệ màu **Coastal Map Studio** trong `QMAP_MASTER_PROMPT.md`.
- Thời tiết Quy Nhơn lấy trực tiếp từ **Open-Meteo API** miễn phí (không cần key). Giá cả, giờ mở cửa và nhận xét mẫu đang ở **Demo Mode** và có liên kết mở Google Maps / YouTube / TikTok thật để xác minh.
