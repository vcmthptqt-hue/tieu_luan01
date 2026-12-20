# Nguồn dữ liệu & Giới hạn minh bạch — QMap

| Thành phần | Tệp | Trạng thái | Ghi chú |
| :--- | :--- | :---: | :--- |
| Đồ thị học thuật 6 đỉnh | `src/data/essay-graph.demo.json` | `demo` | Tái tạo theo tóm tắt (`S,A,B,C,D,E`, `S→C→D` 7.6 km) vì chưa có tệp `documents/tieu-luan.pdf` gốc. |
| Đồ thị Quy Nhơn mở rộng | `public/data/quynhon-graph.json` | `demo` | 16 nút & 22 cạnh đường bộ mô phỏng (có đoạn một chiều). Có script `scripts/prepare-graph.py` để thay bằng OSMnx thật. |
| Danh mục 20 địa điểm POI | `src/data/quynhon-pois.ts` | `demo` | Địa danh thật ở Quy Nhơn, nhưng giá/giờ/nhận xét là dữ liệu minh họa có gắn nhãn **Demo**. |
| Video Shorts / TikTok | `src/data/quynhon-pois.ts` | `demo` | Không tự bịa video ID; các nút đều trỏ tới truy vấn tìm kiếm thật trên YouTube / TikTok. |
| Nền bản đồ | OpenStreetMap | `real` | Có attribution đúng chuẩn; tự fallback sang `GraphOnlyCanvas` khi mất kết nối. |
| Thời tiết | Open-Meteo API | `real` | Gọi trực tiếp miễn phí, không cần key; nếu mạng lỗi sẽ ẩn nhẹ nhàng, không bịa nhiệt độ. |

## Lưu ý về `references/` và `tieu-luan.pdf`

Trong container làm việc hiện tại không có sẵn thư mục `references/` (5 ảnh mẫu) và tệp `documents/tieu-luan.pdf`. Giao diện và hệ tri thức được xây dựng bám sát mô tả chi tiết trong `QMAP_MASTER_PROMPT.md` và `PROJECT_STATUS_21661ce9.md`.
