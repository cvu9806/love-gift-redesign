import { Locale } from '../types/gift';

// Điều khoản nền cho một sản phẩm bán nội dung số có ảnh cá nhân. Đây là bản
// khởi đầu để đủ điều kiện đăng ký cổng thanh toán, KHÔNG thay cho tư vấn của
// luật sư. Cần rà soát trước khi chạy thật (xem docs/GO_LIVE.md).

type L = Record<Locale, string>;
export interface LegalSection {
  h: L;
  p: L[];
}
export interface LegalDoc {
  title: L;
  updated: string;
  sections: LegalSection[];
}

export type LegalDocId = 'terms' | 'privacy' | 'refund';

const FREE_DAYS = 3;

export const LEGAL: Record<LegalDocId, LegalDoc> = {
  terms: {
    title: { vi: 'Điều khoản sử dụng', en: 'Terms of Service' },
    updated: '2026-12-02',
    sections: [
      {
        h: { vi: 'Dịch vụ', en: 'The service' },
        p: [
          {
            vi: 'Love Gift giúp bạn biến ảnh, video, giọng nói và lời nhắn thành một món quà trực tuyến, gửi cho người nhận bằng một đường link.',
            en: 'Love Gift turns your photos, videos, voice and words into an online gift you send with a link.',
          },
          {
            vi: `Bạn xem trọn vẹn bản xem trước miễn phí. Bạn có thể gửi thử miễn phí ${FREE_DAYS} ngày (tối đa 5 ảnh và 1 video không quá 15MB); sau đó link hết hạn. Muốn giữ lâu hơn, bạn chọn một gói trả phí.`,
            en: `You can preview the full gift for free. You can share a free ${FREE_DAYS}-day preview (up to 5 photos and one video up to 15MB); after that the link expires. To keep it longer, choose a paid plan.`,
          },
        ],
      },
      {
        h: { vi: 'Các gói và thời hạn', en: 'Plans and duration' },
        p: [
          {
            vi: 'Mỗi gói trả phí giữ link món quà trong thời hạn nêu trên trang bảng giá, cộng 7 ngày ân hạn để bạn gia hạn. Hết ân hạn, nội dung có thể bị xoá.',
            en: 'Each paid plan keeps the gift link for the period shown on the pricing page, plus a 7-day grace period to renew. After that, content may be deleted.',
          },
          {
            vi: '"Trọn đời" nghĩa là link được giữ chừng nào dịch vụ còn hoạt động. Nếu chúng tôi ngừng dịch vụ, chúng tôi sẽ báo trước ít nhất 90 ngày và cho bạn cách tải toàn bộ nội dung về.',
            en: '"Lifetime" means the link is kept for as long as the service operates. If we shut the service down, we will give at least 90 days notice and a way to download all your content.',
          },
        ],
      },
      {
        h: { vi: 'Nội dung của bạn', en: 'Your content' },
        p: [
          {
            vi: 'Nội dung bạn tải lên vẫn là của bạn. Bạn cho chúng tôi quyền lưu trữ và hiển thị nội dung đó cho những người có link, chỉ để vận hành món quà của bạn.',
            en: 'Content you upload stays yours. You grant us the right to store and show it to people who have the link, only to run your gift.',
          },
          {
            vi: 'Bạn cam kết có quyền dùng mọi ảnh, video, nhạc và giọng nói bạn tải lên, và đã được những người xuất hiện trong đó đồng ý khi cần. Với ảnh trẻ em, chỉ người lớn có quyền hợp pháp với bé mới được đăng.',
            en: 'You confirm you have the right to use everything you upload and, where needed, the consent of the people in it. Photos of children may only be posted by an adult with legal authority over the child.',
          },
          {
            vi: 'Không được đăng nội dung trái pháp luật, nội dung khiêu dâm, bạo lực, quấy rối, mạo danh, hoặc xâm phạm bản quyền. Chúng tôi có thể gỡ nội dung vi phạm.',
            en: 'No unlawful, sexual, violent, harassing, impersonating or infringing content. We may remove content that breaks these rules.',
          },
        ],
      },
      {
        h: { vi: 'Thanh toán', en: 'Payment' },
        p: [
          {
            vi: 'Thanh toán trong nước qua VietQR (payOS) bằng đồng Việt Nam; thanh toán quốc tế qua Lemon Squeezy bằng đô la Mỹ. Giá đã nêu rõ trước khi bạn trả. Chúng tôi không lưu số thẻ hay thông tin tài khoản ngân hàng của bạn.',
            en: 'Domestic payments use VietQR (payOS) in Vietnamese dong; international payments use Lemon Squeezy in US dollars. The price is shown before you pay. We do not store your card or bank account details.',
          },
        ],
      },
      {
        h: { vi: 'Giới hạn trách nhiệm', en: 'Liability' },
        p: [
          {
            vi: 'Chúng tôi cố gắng giữ dịch vụ hoạt động liên tục nhưng không bảo đảm không gián đoạn. Trong phạm vi pháp luật cho phép, trách nhiệm của chúng tôi giới hạn ở số tiền bạn đã trả cho món quà liên quan.',
            en: 'We aim for continuous service but cannot guarantee no interruptions. To the extent the law allows, our liability is limited to the amount you paid for the gift concerned.',
          },
          {
            vi: 'Điều khoản này chịu sự điều chỉnh của pháp luật Việt Nam.',
            en: 'These terms are governed by the laws of Vietnam.',
          },
        ],
      },
    ],
  },
  privacy: {
    title: { vi: 'Chính sách quyền riêng tư', en: 'Privacy Policy' },
    updated: '2026-12-02',
    sections: [
      {
        h: { vi: 'Chúng tôi lưu gì', en: 'What we store' },
        p: [
          {
            vi: 'Nội dung bạn tạo: ảnh, video, ghi âm giọng nói, lời nhắn, tên người gửi và người nhận. Một mã định danh ẩn danh gắn với trình duyệt của bạn để bạn quản lý được món quà mà không cần đăng ký. Thông tin đơn hàng (gói, số tiền, thời gian).',
            en: 'The content you create: photos, videos, voice recordings, messages, sender and recipient names. An anonymous identifier tied to your browser so you can manage your gift without signing up. Order details (plan, amount, time).',
          },
          {
            vi: 'Chúng tôi không lưu số thẻ hay thông tin ngân hàng; việc đó do payOS và Lemon Squeezy xử lý.',
            en: 'We do not store card or bank details; payOS and Lemon Squeezy handle that.',
          },
          {
            vi: 'Chúng tôi đo các bước sử dụng (ví dụ "đã xem trước", "đã mở thanh toán") bằng một mã phiên ngẫu nhiên, không gắn với tên hay email, và không dùng công cụ quảng cáo theo dõi.',
            en: 'We measure usage steps (e.g. "previewed", "opened checkout") with a random session id not tied to name or email, and we use no advertising trackers.',
          },
        ],
      },
      {
        h: { vi: 'Ai nhìn thấy', en: 'Who can see it' },
        p: [
          {
            vi: 'Chỉ những người có link món quà. Link khó đoán nhưng không phải mật khẩu: ai nhận được link đều xem được, nên hãy gửi cho đúng người. Bạn có thể thêm khóa mật mã cho món quà.',
            en: 'Only people who have the gift link. The link is hard to guess but is not a password: anyone who receives it can view it, so send it to the right person. You can add a passcode lock.',
          },
        ],
      },
      {
        h: { vi: 'Bên xử lý dữ liệu', en: 'Processors' },
        p: [
          {
            vi: 'Chúng tôi dùng Supabase để lưu dữ liệu và tệp, payOS và Lemon Squeezy để thanh toán. Dữ liệu có thể được lưu ở máy chủ ngoài Việt Nam; chúng tôi chỉ chọn bên có cam kết bảo mật phù hợp.',
            en: 'We use Supabase to store data and files, and payOS and Lemon Squeezy for payments. Data may be stored on servers outside Vietnam; we only choose providers with suitable security commitments.',
          },
        ],
      },
      {
        h: { vi: 'Thời gian lưu và quyền của bạn', en: 'Retention and your rights' },
        p: [
          {
            vi: 'Quà hết hạn được giữ thêm 7 ngày ân hạn rồi xoá. Bản nháp chưa gửi bị xoá sau 30 ngày không hoạt động.',
            en: 'Expired gifts are kept for a 7-day grace period and then deleted. Unsent drafts are deleted after 30 days of inactivity.',
          },
          {
            vi: 'Bạn có quyền yêu cầu xem, tải về, sửa hoặc xoá dữ liệu của mình, và rút lại sự đồng ý, theo Luật Bảo vệ dữ liệu cá nhân. Nếu ai đó đăng ảnh của bạn hoặc con bạn và bạn muốn gỡ, hãy liên hệ chúng tôi kèm link món quà.',
            en: 'You may ask to access, download, correct or delete your data and withdraw consent, as provided by Vietnam’s Personal Data Protection Law. If someone posted a photo of you or your child and you want it removed, contact us with the gift link.',
          },
        ],
      },
    ],
  },
  refund: {
    title: { vi: 'Chính sách hoàn tiền', en: 'Refund Policy' },
    updated: '2026-12-02',
    sections: [
      {
        h: { vi: 'Khi nào được hoàn tiền', en: 'When you get a refund' },
        p: [
          {
            vi: 'Trong 7 ngày kể từ ngày thanh toán, bạn được hoàn toàn bộ tiền nếu món quà không mở được do lỗi của chúng tôi mà chúng tôi không sửa được, hoặc nếu bạn bị tính tiền trùng hoặc nhầm.',
            en: 'Within 7 days of payment you get a full refund if the gift cannot be opened because of a fault on our side that we cannot fix, or if you were charged twice or by mistake.',
          },
          {
            vi: 'Vì bạn xem trọn vẹn món quà miễn phí trước khi trả tiền, chúng tôi không hoàn tiền chỉ vì đổi ý sau khi món quà đã hoạt động bình thường.',
            en: 'Because you see the full gift for free before paying, we do not refund a change of mind once the gift works as shown.',
          },
        ],
      },
      {
        h: { vi: 'Cách yêu cầu', en: 'How to ask' },
        p: [
          {
            vi: 'Gửi email cho chúng tôi kèm link món quà và thời điểm thanh toán. Hoàn tiền về đúng phương thức bạn đã dùng, thường trong 5–10 ngày làm việc.',
            en: 'Email us with the gift link and the time of payment. Refunds go back to the original payment method, usually within 5–10 business days.',
          },
        ],
      },
    ],
  },
};

export const CONTACT_EMAIL: string = (import.meta.env.VITE_CONTACT_EMAIL as string | undefined) ?? '';
export const BUSINESS_NAME: string = (import.meta.env.VITE_BUSINESS_NAME as string | undefined) ?? 'Love Gift';
