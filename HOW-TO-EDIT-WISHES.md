# Hướng dẫn thêm & sửa lời chúc cho bạn bè

Toàn bộ file lời chúc gốc và ảnh riêng tư nằm trong `private-wishes/` (đã được `.gitignore` bỏ qua, **không bao giờ** bị đẩy lên GitHub). Chỉ các file đã mã hóa trong `public/wishes/` mới được đưa lên web.

## 5 bước đơn giản

1. **Tạo file cho mỗi người bạn:**
   Copy `private-wishes.example/demo-xmas.json` vào `private-wishes/<ten-ban>.json` (ví dụ `private-wishes/linh.json`).
2. **Sửa tên, 24 lời chúc và thêm ảnh (tuỳ chọn):**
   Mở file vừa tạo và sửa `"name"`, `"greeting"`, và từng `"title"`, `"wish"` cho 24 ngày (`charmId` từ `1` đến `24`).
   - **Thêm ảnh riêng tư từ máy:** Bỏ ảnh vào `private-wishes/images/` (ví dụ `private-wishes/images/day1.jpg`) và thêm `"image": "images/day1.jpg"` + `"imageCaption": "Chú thích nhỏ"` vào ngày tương ứng. Khi chạy lệnh mã hóa, ảnh sẽ được nhúng và mã hóa AES-256-GCM bên trong `.enc.json` nên ảnh gốc **không bao giờ** lộ trên GitHub.
   - **Hoặc dùng link ảnh online:** Dùng `"imageUrl": "https://..."` thay cho `"image"`.
3. **Chạy lệnh mã hóa:**
   ```bash
   npm run encrypt-wishes
   ```
   Lệnh này tạo file đã mã hóa trong `public/wishes/` và lưu link riêng cho từng người vào `private-wishes/links.txt`.
   *(Nếu bạn sửa lỗi chính tả sau này và chạy lại lệnh, link của bạn bè vẫn giữ nguyên không đổi!)*
4. **Đưa lên GitHub Pages:**
   ```bash
   git add public/wishes/
   git commit -m "Update encrypted wishes"
   git push
   ```
5. **Gửi link cho bạn:**
   Mở `private-wishes/links.txt`, copy link của từng người và gửi cho họ. Khi mở link, trình duyệt tự mở khóa đúng lịch của người đó mà không cần mật khẩu.

## Cách tạo nhanh trực tiếp trên web (không cần máy tính)

Bạn cũng có thể bấm nút **"✨ Tự tạo lịch"** ngay trên trang web để nhập lời chúc, chọn charm, tải ảnh từ điện thoại/máy tính và tạo link chia sẻ `#c=...` ngay lập tức (hoặc xuất/nhập file JSON).
