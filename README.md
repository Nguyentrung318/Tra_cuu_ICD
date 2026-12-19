<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/8c6104c9-8b09-4f87-af2f-02adcc1ada2e

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GROQ_API_KEY` in [.env.local](.env.local) to your Groq API key
3. Run the app:
   `npm run dev`

## Deploy lên Netlify

Repo đã có sẵn `netlify.toml` cấu hình đầy đủ:
- `build.command = "npm run build"`, `build.publish = "dist"`.
- 3 redirect trỏ `/api/ai/search`, `/api/ai/explain-code` và `/api/ai/drug-icd` sang Netlify Functions tương ứng trong `netlify/functions/` (AI dùng Groq, model openai/gpt-oss-120b).
- 1 redirect catch-all `/* → /index.html` để React Router (SPA) hoạt động khi tải lại trang — file tĩnh có sẵn trong `dist` (kể cả `dist/data/icd10.json`) vẫn được ưu tiên phục vụ trực tiếp, không bị redirect này ghi đè.

Các bước:
1. Đăng nhập Netlify → **Add new site → Import an existing project** → chọn repo GitHub `Nguyentrung318/Tra_cuu_ICD`.
2. Build command và Publish directory Netlify sẽ tự nhận theo `netlify.toml` (`npm run build` / `dist`) — không cần chỉnh gì thêm.
3. Vào **Site configuration → Environment variables**, thêm biến `GROQ_API_KEY` (khóa Groq API) — Netlify Functions (`netlify/functions/ai-search.ts`, `ai-explain.ts`, `drug-icd.ts`) đọc biến này khi chạy. Lưu ý: thêm/sửa biến xong phải deploy lại site thì biến mới có hiệu lực. Muốn đổi model thì thêm biến `GROQ_MODEL`.
4. Deploy. File `public/data/icd10.json` (~4,5MB, gzip còn ~540KB) sẽ được Netlify build vào `dist/data/icd10.json` và tự động nén khi phục vụ — không cần cấu hình gì thêm.

## Deploy lên Hugging Face Spaces (Docker)

1. Tạo Space mới trên huggingface.co → chọn **SDK: Docker** (Blank Docker template hoặc để trống, vì repo đã có sẵn `Dockerfile`).
2. Đẩy toàn bộ nội dung repo này (bao gồm `Dockerfile`, `.dockerignore`, thư mục `public/data/icd10.json`) lên Space, ví dụ:
   ```bash
   git remote add hf https://huggingface.co/spaces/<username>/<space-name>
   git push hf main
   ```
3. Vào **Settings → Variables and secrets** của Space, thêm secret `GROQ_API_KEY` (khóa API Groq của bạn) — server đọc biến này ở `server.ts`.
4. Space sẽ tự build Docker image và chạy `node dist/server.cjs`, lắng nghe ở cổng `7860` (đã cấu hình sẵn qua `app_port` trong metadata README và biến môi trường `PORT`).
5. Sau khi build xong (thường 1-3 phút), Space sẽ phục vụ cả giao diện React lẫn 2 endpoint AI (`/api/ai/search`, `/api/ai/explain-code`) và file dữ liệu ICD-10 tại `/data/icd10.json` — không cần Netlify Functions nữa.

> Lưu ý: cấu hình Netlify (`netlify.toml`, `netlify/functions/*`) vẫn được giữ nguyên trong repo để bạn có thể deploy song song trên Netlify nếu muốn — chúng không ảnh hưởng gì khi chạy trên Hugging Face Spaces (Dockerfile không đụng tới các file đó).
