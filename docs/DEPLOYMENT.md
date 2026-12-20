# Hướng dẫn triển khai QMap

## 1. GitHub Pages (CI/CD có sẵn)

Dự án đã kèm `.github/workflows/deploy.yml`:
1. Đẩy mã nguồn lên nhánh `main` của repository GitHub.
2. Vào **Settings → Pages → Source** và chọn **GitHub Actions**.
3. Workflow sẽ tự chạy `npm ci`, `npm run lint`, unit test (`tests/*.test.ts`), `npm run build` và deploy thư mục `dist/`.
4. Khi deploy ở subpath `https://<username>.github.io/<repo>/`, thiết lập `base` tương ứng trong `vite.config.ts`.

## 2. Vercel / Cloudflare Pages / Netlify

- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- Biến môi trường công khai (nếu cần): `VITE_APP_NAME=QMap`, `VITE_APP_MODE=demo`, `VITE_SITE_URL=https://minhtayson.id`.
- Các khóa riêng tư (`GEMINI_API_KEY`, `GOOGLE_PLACES_API_KEY`, `YOUTUBE_API_KEY`) chỉ được cấu hình ở **server/edge function**, tuyệt đối không thêm tiền tố `VITE_`.

## 3. Trỏ tên miền `minhtayson.id`

1. Thêm bản ghi DNS (A hoặc CNAME) theo hướng dẫn của nhà cung cấp hosting (`Vercel` / `GitHub Pages` / `Cloudflare`).
2. Bật HTTPS/SSL tự động.
3. Nếu dùng GitHub Pages, thêm tệp `public/CNAME` chứa đúng một dòng `minhtayson.id`.
