# Love Gift

Biến ảnh và video thành một món quà **có nghi thức mở ra**: thư niêm phong,
giọng nói người thân, nhạc riêng theo dịp. Nhiều người có thể cùng góp vào một
món quà. Song ngữ tiếng Việt và tiếng Anh.

Khác với một tấm thiệp online — thứ xem một lần rồi bỏ — mỗi món quà ở đây có
nhịp kể, có khoảnh khắc mở, và có đường về cho người nhận trả lời lại.

---

## Chạy thử

```bash
npm install
npm run dev          # http://localhost:5180
```

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Máy chủ phát triển |
| `npm run typecheck` | Kiểm tra kiểu, không phát sinh file |
| `npm run test` | Vitest |
| `npm run build` | Kiểm kiểu + build production vào `dist/` |
| `npm run preview` | Xem bản build |

Cần Node 20 trở lên (CI dùng Node 20).

---

## Cấu trúc

```
src/
  pages/        7 route. Mỗi route là một chunk riêng (xem App.tsx).
  engine/       Trình phát và hiệu ứng cho trình xem quà. 4 file dùng three.js.
  themes/       themeRegistry.ts — cấu hình từng dịp + dữ liệu demo.
  config/       plans.ts — bậc giá, song song VND và USD.
  i18n/         translations.ts — toàn bộ chuỗi, hai ngôn ngữ.
  services/     giftRepository (IndexedDB) và supabaseRepository.
  lib/          Tiện ích: âm thanh, nén ảnh, lịch thiên văn, xuất thẻ in.
  styles/       legacy-light.css — lớp đệm tạm, xem docs/DESIGN_SYSTEM.md.
supabase/
  functions/    4 edge function: tạo thanh toán, webhook, presign R2, dọn quà hết hạn.
  migrations/   Lược đồ cơ sở dữ liệu.
docs/
  DESIGN_SYSTEM.md   Màu, phông, nhịp chữ, quy tắc tiếng Việt. Đọc trước khi sửa UI.
```

## Đọc trước khi sửa giao diện

**[docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)** — token màu, thang chữ, và các
quy tắc dành riêng cho tiếng Việt (không dùng `leading-tight`, không dùng chữ
in hoa, phông nào có dấu thật). Đừng viết mã màu hex trực tiếp vào component.

---

## Những quyết định kỹ thuật đáng biết

**Tách code theo route.** Trước đây cả 6 trang đều `import` tĩnh
`WebGLBackdrop`, nên three.js nằm trong bundle đầu tiên của mọi lượt truy cập.
Giờ three.js là một chunk riêng, chỉ tải khi có trang cần tới. Bundle tải lần
đầu của trang chủ giảm từ ~1.100 KB xuống ~400 KB (chưa nén).

**Trình xem quà nạp engine theo nhu cầu.** `GiftViewerPage` chỉ nạp ngay
`StoryCurtain` — màn hình đầu tiên. Trình phát tương ứng với dịp được tải trong
lúc người nhận đang bấm giữ dấu sáp, nên không ai phải chờ. Đây là trang được
mở trên điện thoại qua mạng di động, thường trong trình duyệt của Zalo, nên nó
là trang chịu ràng buộc hiệu năng ngặt nhất của cả sản phẩm.

**Nền 3D ở trang chủ bị hoãn có điều kiện.** Chỉ nạp sau khung hình đầu tiên,
và bỏ qua hoàn toàn nếu máy báo `prefers-reduced-motion`, `saveData`, mạng 2G
hoặc dưới 4 lõi CPU.

**Ngôn ngữ của món quà độc lập với ngôn ngữ giao diện.** `gift.locale` quyết
định nội dung người nhận thấy, không phải ngôn ngữ mà người tạo đang dùng. Một
người ở Mỹ dùng giao diện tiếng Anh vẫn tạo được món quà tiếng Việt cho bà ở
Việt Nam. Khi thêm chuỗi vào trình xem quà, lấy từ `TRANSLATIONS[gift.locale]`,
không lấy từ locale giao diện.

**Chế độ hiển thị được đặt trước khung hình đầu tiên** bằng một script nhỏ
trong `index.html`. Nếu để React làm trong `useEffect`, trang sẽ nháy một nhịp
từ nền tối sang nền giấy.

**Thẻ Open Graph quan trọng ngang trang chủ.** Gần như toàn bộ lan truyền đi
qua việc dán link vào Zalo và Messenger. Cần đặt ảnh thật 1200×630 tại
`public/og-default.jpg`; hiện chưa có.

---

## Việc còn mở

- `public/og-default.jpg` chưa tồn tại — link dán vào Zalo hiện chưa có ảnh xem trước.
- `legacy-light.css` còn 5 trang và 15 component engine chưa chuyển sang token.
- `themeRegistry.ts` (989 dòng) đang trộn ba việc: cấu hình dịp, dữ liệu demo,
  và hàm sinh ảnh SVG. Nên tách.
- `StudioPage.tsx` (971 dòng) nên tách theo từng bước của luồng tạo quà.
- Thư viện nhạc hiện chưa có giấy phép rõ ràng. Trước khi mở bản tiếng Anh ra
  quốc tế thì đây là rủi ro pháp lý phải xử lý: nội dung có nhạc bản quyền sẽ
  bị khiếu nại và chặn tiếng khi người nhận chia sẻ lại.
- Độ phủ test còn mỏng so với lượng mã. CI đang chặn deploy bằng chính test đó,
  nên đây là đường găng.

## Triển khai

Push vào `main` sẽ chạy `.github/workflows/deploy.yml`: typecheck, test, build,
rồi đẩy lên GitHub Pages. Build cho Pages dùng hash routing — xem
`src/lib/publicUrl.ts`.
