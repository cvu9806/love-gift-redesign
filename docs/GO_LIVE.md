# Đưa Love Gift vào bán thật

Mặc định site chạy **chế độ thử**: dữ liệu nằm trong trình duyệt người tạo, thanh toán là giả. Ở chế độ này **không bán được gì** vì link chỉ mở được trên máy tạo ra nó. Làm 5 bước dưới đây để bán thật. Tổng thời gian khoảng 1–2 giờ, chi phí ban đầu 0đ (gói miễn phí của Supabase đủ để bắt đầu).

## 1. Supabase (lưu quà + ảnh + chạy thanh toán)
1. Tạo project tại supabase.com.
2. Authentication → Providers → bật **Anonymous sign-ins** (người tạo quà không cần đăng ký).
3. SQL Editor: chạy lần lượt `supabase/migrations/001_*.sql` rồi `002_commerce.sql`.
4. Cài Supabase CLI, `supabase link`, rồi `supabase functions deploy create-payment payment-webhook cleanup-expired-gifts`.
5. Ghi lại Project URL và anon key (Settings → API).

## 2. payOS (thu VNĐ qua VietQR, tiền về thẳng tài khoản ngân hàng của bạn)
1. Đăng ký tại payos.vn, tạo kênh thanh toán, lấy Client ID, API Key, Checksum Key.
2. Đặt secrets: `supabase secrets set SITE_URL=... PAYOS_CLIENT_ID=... PAYOS_API_KEY=... PAYOS_CHECKSUM_KEY=...`
3. Đăng ký webhook trong payOS: `https://<project>.supabase.co/functions/v1/payment-webhook`.
4. payOS sẽ yêu cầu trang Điều khoản, Quyền riêng tư, Hoàn tiền: đã có tại `/legal/terms`, `/legal/privacy`, `/legal/refund`. **Nhờ luật sư rà soát trước khi chạy thật**, và đặt `VITE_CONTACT_EMAIL`.

## 3. Lemon Squeezy (thu USD cho khách nước ngoài; họ lo thuế quốc tế)
1. Tạo store, tạo 1 sản phẩm "Gift" (giá tuỳ ý, hệ thống đặt giá khi tạo checkout), lấy API key, Store ID, Variant ID.
2. Tạo webhook tới cùng URL `payment-webhook`, sự kiện `order_created`, đặt signing secret.
3. `supabase secrets set LEMONSQUEEZY_API_KEY=... LEMONSQUEEZY_STORE_ID=... LEMONSQUEEZY_VARIANT_ID=... LEMONSQUEEZY_WEBHOOK_SECRET=...`
Có thể bỏ bước này lúc đầu nếu chỉ bán thị trường Việt Nam.

## 4. GitHub (bật chế độ thật)
Repo → Settings → Secrets and variables → Actions → **Variables**: đặt `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PAYMENT_MODE=live`, `VITE_CONTACT_EMAIL`, `VITE_BUSINESS_NAME`. Rồi chạy lại workflow Deploy. Settings → Pages → Source: **GitHub Actions**.

## 5. Kiểm thử trước khi mở bán
- Tạo quà → "Gửi cho …" → chuyển khoản thật số tiền nhỏ → quà mở khoá trong vài giây.
- Mở link ở máy/điện thoại khác, không đăng nhập: phải xem được.
- Chủ quà phải thấy nút "Gửi cho", người nhận thì không.
- Bảng `events` và view `funnel_daily` trong Supabase cho thấy phễu: xem trước → mở thanh toán → trả tiền.

## Chưa chạy trên đám mây (vẫn ở trình duyệt)
Voucher đổi quà, nến tưởng niệm, đợt đối tác, danh sách yêu cầu đặt riêng. Đừng quảng bá các tính năng này khi bán thật.

## Giới hạn cần biết
- Mã live chưa được chạy thử với Supabase/payOS/Lemon Squeezy thật; bước 5 là để phát hiện lỗi.
- Link chia sẻ chưa có ảnh xem trước riêng cho từng quà (cần edge/worker); hiện dùng ảnh chung `og-default.jpg`.
- "Trọn đời" = còn dịch vụ còn giữ (đã ghi trong Điều khoản).
