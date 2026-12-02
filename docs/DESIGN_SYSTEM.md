# Hệ thống thiết kế — Love Gift

Tài liệu này là nguồn duy nhất cho màu, phông và nhịp chữ. Khi cần một màu
mới, thêm token ở đây trước, đừng viết hex vào component.

---

## 1. Nguyên tắc

**Chất liệu là sơn mài Việt Nam.** Nền nâu-đen ấm nhiều lớp (*cánh gián*),
lớp sáng là *giấy vỏ trứng*, *thếp vàng* chỉ xuất hiện dưới dạng đường chỉ
mảnh ở cạnh, và *đỏ son* dành riêng cho một việc duy nhất: dấu niêm phong và
hành động mở quà.

Ba quy tắc đi kèm:

1. **Một màu nhấn.** Vàng thếp. Trạng thái thành công cũng dùng vàng, không
   thêm xanh lá. Đỏ son không phải màu nhấn — nó là tín hiệu hành động, chỉ
   dùng cho nút chính và dấu sáp.
2. **Chỉ một thứ được phép "to tiếng" trên mỗi trang.** Ở trang chủ đó là
   khung điện thoại có dấu sáp. Mọi thứ còn lại giữ im lặng.
3. **Chuyển động phải do người dùng gây ra**, trừ một khoảnh khắc duy nhất
   lúc tải trang (dấu sáp hạ xuống). Không hiệu ứng trôi lên ở từng khối,
   không hover nhấc thẻ. Chữ nhũ vàng được dùng nhưng ở dạng **tĩnh**: thứ
   phải bỏ là animation chạy vô hạn, không phải bản thân chất nhũ.

Mặc định là **nền sơn mài**. Nền giấy từng là mặc định và làm cả trang trông
nhạt; nó vẫn còn nhưng là lựa chọn thứ hai.

---

## 2. Phông chữ và tiếng Việt

Đây là phần có nhiều bẫy nhất, vì tiếng Việt có **dấu chồng hai tầng**
(Ộ, Ẫ, Ự, ỡ) mà hầu hết phông Latin không được thiết kế cho.

| Vai trò | Phông | Lý do |
| --- | --- | --- |
| Hiển thị | **Newsreader Variable** | Có subset `vietnamese` thật. Độ tương phản nét vừa phải nên dấu không bị mảnh và vỡ ở cỡ lớn. Một file ~12KB cho cả dải weight 200–800. |
| Nội dung & giao diện | **Be Vietnam Pro** | Thiết kế cho tiếng Việt. Dấu đặt đúng chỗ ở mọi weight. |
| "Viết tay" | Newsreader in nghiêng | Xem mục dưới. |

### Đã loại bỏ và vì sao

- **Dancing Script** — phông script. Dấu tiếng Việt chồng lên nét bay, chữ
  "ưở", "ẫ", "ộ" gần như không đọc được ở cỡ thân bài. Chữ viết tay trong
  thư giờ dùng serif in nghiêng: vẫn ra cảm giác thư tay, dấu vẫn rõ.
- **Cormorant Garamond** và **Playfair Display** — cùng được tải dù chỉ dùng
  một cái làm phông hiển thị, cái kia chỉ là fallback.

### Cách nạp

Tự host qua npm (`@fontsource-variable/newsreader`, `@fontsource/be-vietnam-pro`),
**không gọi Google Fonts lúc chạy**. Mỗi subset có `unicode-range` riêng nên
trình duyệt chỉ tải phần tiếng Việt khi trang thực sự cần.

Trước: 4 họ phông, ~20 file, chặn render từ `fonts.googleapis.com`.
Sau: 2 họ, 5 file CSS, không phụ thuộc tên miền ngoài.

### Nhịp chữ — quy tắc bắt buộc

```
--lg-leading-display: 1.16   /* không bao giờ dưới 1.14 */
--lg-leading-body:    1.75
```

**Không dùng `leading-none`, `leading-tight` hay `tracking-tighter` cho chữ
tiếng Việt.** Dấu tầng trên của Ộ hoặc Ẫ sẽ chạm vào đáy dòng phía trên. Mọi
class trong thang `.type-*` đều đã khoá line-height tối thiểu 1.14.

**Không dùng chữ in hoa cho tiếng Việt.** "KỶ NIỆM ĐẦY ẮP YÊU THƯƠNG" vừa khó
đọc vì dấu nằm chồng lên nhau, vừa làm tăng chiều cao dòng không kiểm soát
được. Đây cũng là lý do mọi nhãn chữ hoa giãn ký tự đã bị xoá khỏi giao diện.

### Thang chữ

| Class | Cỡ | Line-height | Dùng cho |
| --- | --- | --- | --- |
| `.type-hero` | clamp(2.25rem, 5.2vw, 4rem) | 1.14 | Tiêu đề trang chủ |
| `.type-section` | clamp(1.625rem, 3vw, 2.375rem) | 1.20 | Tiêu đề mục |
| `.type-card` | clamp(1.125rem, 1.6vw, 1.375rem) | 1.30 | Tiêu đề thẻ, tên dịp |
| (mặc định) | 1rem | 1.75 | Thân bài |
| `.measure` | — | — | Giới hạn dòng dưới ~70 ký tự |

---

## 3. Token màu

Khai báo trong `src/index.css`. Đổi chế độ sáng/tối = đổi **giá trị biến**,
không bao giờ ghi đè tên class Tailwind.

| Token | Utility | Sơn mài (tối) | Giấy (sáng) |
| --- | --- | --- | --- |
| `--lg-canvas` | `bg-canvas` | `#140d08` | `#fffbf4` |
| `--lg-surface` | `bg-surface` | `#221711` | `#ffffff` |
| `--lg-surface-raised` | `bg-surface-raised` | `#30211a` | `#ffffff` |
| `--lg-ink` | `text-ink` | `#fff6ea` | `#1a110a` |
| `--lg-ink-muted` | `text-ink-muted` | `#e0cdb8` | `#4a3a2b` |
| `--lg-ink-subtle` | `text-ink-subtle` | `#ad9880` | `#7a6552` |
| `--lg-ink-inverse` | `text-ink-inverse` | `#140d08` | `#ffffff` |
| `--lg-gold` | `text-gold` | `#f2c14e` | `#9a6b0c` |
| `--lg-gold-soft` | `text-gold-soft` | `#ffe6a8` | `#8f6109` |
| `--lg-seal` | `bg-seal` | `#d63a16` | `#c8321a` |
| `--lg-line` | `border-line` | vàng 26% | mực 13% |
| `--lg-line-strong` | `border-line-strong` | vàng 58% | vàng 45% |

Lưu ý: `--lg-gold` ở chế độ sáng **đậm hơn** chế độ tối, không phải cùng một
màu. Vàng sáng trên nền giấy không đạt độ tương phản.

### Class chất liệu

| Class | Dùng cho |
| --- | --- |
| `.lacquer` | Nền trang, sơn mài nhiều lớp |
| `.panel` | Bề mặt nổi một bậc |
| `.panel-raised` | Bề mặt nổi hai bậc — **một lần mỗi trang** |
| `.gilt-edge` | Đường chỉ vàng mảnh ở cạnh trên, thay cho shadow phát sáng |
| `.text-gilt` | Chữ nhũ vàng **tĩnh**. Đúng một dòng tiêu đề mỗi trang |
| `.btn-seal` | Hành động chính (đỏ son) |
| `.btn-quiet` | Hành động thứ cấp (viền) |

Bảng màu riêng của từng **dịp** (`themeRegistry.ts`) không nằm trong hệ này.
Chúng thuộc về *món quà*, không thuộc về *thương hiệu*, và chỉ được dùng bên
trong trình xem quà và làm điểm nhận biết nhỏ ở danh sách dịp.

---

## 3b. Thang lớp

Một thang duy nhất cho toàn ứng dụng. Mọi thứ chồng lớp dùng một trong các
class dưới, **không viết `z-10`, `z-50` rời rạc**.

| Class | Giá trị | Dùng cho |
| --- | --- | --- |
| `.layer-backdrop` | −2 | Nền 3D chạy suốt trang |
| `.layer-effect` | −1 | Pháo giấy, hạt bay quanh nội dung |
| `.layer-effect-fore` | 5 | Hiệu ứng trong màn kể chuyện: trên ảnh, dưới chữ |
| `.layer-content` | 10 | Chữ và màn thao tác |
| `.layer-ui` | 20 | Điều khiển nằm trong màn thao tác |
| `.layer-chrome` | 30 | Thanh trên, dải thông báo dính |
| `.layer-float` | 40 | Cụm nút nổi |
| `.layer-modal` | 50 | Hộp thoại, xem ảnh phóng to |

**Quy tắc: hiệu ứng luôn chìm dưới nội dung.** Hai lớp hiệu ứng nền mang giá
trị âm, nên chữ và màn thao tác vẫn nằm trên ngay cả khi quên khai báo lớp —
đây chính là lỗi của bản trước: `CelebrationCanvas` ở `z-10`, `ShakeBloomCanvas`
ở `z-15`, còn màn `curtain` và `story` không khai báo gì, nên pháo giấy và mưa
cánh hoa phủ lên nội dung.

Hiệu ứng cần nằm *trên ảnh* thì phải render **bên trong** màn thao tác với
`.layer-effect-fore`, không phải làm canvas `fixed` phủ toàn trang — canvas
phủ toàn trang thì không có cách nào vừa trên ảnh vừa dưới chữ.

Mọi canvas hiệu ứng đều phải có `pointer-events-none`.

---

## 4. Việc còn lại — xoá lớp đệm

`src/styles/legacy-light.css` là lớp tạm ánh xạ tên utility cũ
(`text-stone-300`, `bg-black/30`...) sang token mới, để các trang chưa
refactor vẫn hiển thị đúng bảng màu.

Đây là nợ kỹ thuật có chủ đích. Cách trả:

```
[x] LandingPage        — đã dùng token
[x] Navbar             — đã dùng token
[x] App (route split)  — đã dùng token
[x] GiftViewerPage     — khung trang đã dùng token
[ ] StudioPage         — 971 dòng, nên tách nhỏ cùng lúc
[ ] DashboardPage
[ ] ContributePage
[ ] BespokePage
[ ] PartnerPortalPage
[ ] src/engine/*       — 15 file
```

Xong trang nào thì xoá khối tương ứng trong `legacy-light.css`. Khi danh sách
sạch, xoá luôn dòng `@import './styles/legacy-light.css'` ở cuối
`src/index.css`.

---

## 5. Sàn chất lượng

Mọi thay đổi giao diện phải giữ được:

- **Tương phản** văn bản đạt WCAG AA (4.5:1 cho chữ thường). `text-ink-subtle`
  chỉ dùng cho chữ phụ không mang thông tin bắt buộc.
- **Cỡ chữ tối thiểu 0.75rem** cho nội dung thật. Các nhãn `text-[10px]` và
  `text-[11px]` cũ đã bị xoá.
- **Vùng chạm tối thiểu 40px** cho mọi nút trên điện thoại.
- **Tiêu điểm bàn phím thấy được** — đã đặt `:focus-visible` toàn cục, đừng
  ghi đè bằng `outline-none`.
- **`prefers-reduced-motion`** được tôn trọng ở cấp toàn cục.
- **Nhãn cho máy đọc màn hình** trên nút chỉ có icon, bằng `aria-label` theo
  đúng ngôn ngữ, không phải `title`.
