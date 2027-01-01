# Deploy RoastFlow Miễn Phí (Render + Vercel)

Không cần gắn thẻ Google Cloud — toàn bộ hệ thống chạy trên gói **Free Tier** của **Render** (Backend Fastify) và **Vercel** (Frontend Next.js 15), có ngay **live public URL** để gửi client trên Upwork.

---

## Bước 1 — Deploy Backend API lên Render (`roastflow-api`)

1. Bấm link 1-chạm (Render tự đọc [render.yaml](../render.yaml)):
   - https://render.com/deploy?repo=https://github.com/TrungKien1601/roastflow-coffee-os
2. Đăng nhập bằng GitHub, chọn **Blueprint Name** (VD: `roastflow-api`), bỏ trống 3 biến tùy chọn (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY` — chế độ Demo Sandbox tự chạy không cần key!), sau đó bấm **Apply**.
3. Chờ ~2–3 phút tới khi trạng thái xanh **Live**, copy URL backend (ví dụ: `https://roastflow-api.onrender.com`).
4. Kiểm tra nhanh: mở `https://roastflow-api.onrender.com/health` thấy `"status":"ok"` và `/docs` mở được Swagger UI.

> **Lưu ý free tier Render:** Sau 15 phút không có traffic, Render free ngủ tạm (~30–50s mới thức dậy ở lượt truy cập đầu tiên). Trước khi gửi link demo cho client Upwork, mở `/health` trước 1 phút là mượt!

---

## Bước 2 — Deploy Frontend Next.js lên Vercel (`apps/web`)

1. Mở https://vercel.com/new và chọn import repo **`TrungKien1601/roastflow-coffee-os`**.
2. Quan trọng — bấm **Edit** ở mục **Root Directory** và chọn:
   ```text
   apps/web
   ```
   *(Vercel sẽ tự đọc [apps/web/vercel.json](../apps/web/vercel.json) để cài và build đúng monorepo `pnpm`.)*
3. Mở mục **Environment Variables**, thêm đúng 1 biến duy nhất:
   - **Key:** `API_INTERNAL_URL`
   - **Value:** URL Render từ Bước 1 (VD: `https://roastflow-api.onrender.com` — **không** cần dấu `/` ở cuối).
4. Bấm **Deploy**. Chờ ~1–2 phút là có ngay link public `https://roastflow-coffee-os.vercel.app`!

---

## Bước 3 — Các route kiểm tra sau khi Live

- `/` — Landing page **Bean Scene × RoastFlow** đầy đủ 7 tầng + 11 ảnh studio + AI Barista
- `/demo` — **Split-Screen Live Demo** (khách đặt bên trái ↔ Barista KDS reo chuông bên phải)
- `/kds` — Màn hình Barista KDS (`86'd`, đồng hồ SLA, in tem ly `58mm`)
- `/admin` — Analytics, Peak-Hour Heatmap, White-Label Theme Studio & Xuất CSV
- `/api-docs` — Tài liệu OpenAPI / Swagger tương tác
