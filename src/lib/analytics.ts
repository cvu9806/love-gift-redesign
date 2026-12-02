/**
 * Đo phễu bán hàng. Không có công cụ đo thì không biết chỗ nào làm mất khách,
 * và mọi chỉnh sửa giá/giao diện chỉ là đoán.
 *
 * - Không thu thông tin cá nhân: chỉ id phiên ngẫu nhiên, tên sự kiện, slug.
 * - Sandbox: ghi vào localStorage (xem bằng window.__lgEvents()).
 * - Live: gửi lên bảng `events` của Supabase (xem view `funnel_daily`).
 */
export type EventName =
  | 'landing_cta_click'
  | 'studio_start'
  | 'preview_open'
  | 'checkout_open'
  | 'checkout_plan_select'
  | 'payment_started'
  | 'payment_paid'
  | 'free_share'
  | 'share_copy'
  | 'recipient_open'
  | 'recipient_finale'
  | 'recipient_cta_click'
  | 'contribute_submit';

interface StoredEvent {
  t: number;
  name: EventName;
  slug?: string;
  props?: Record<string, string | number | boolean>;
}

const SESSION_KEY = 'lg.session.v1';
const LOG_KEY = 'lg.events.v1';

function sessionId(): string {
  try {
    let id = window.sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      window.sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return 'anon';
  }
}

export function track(
  name: EventName,
  opts: { slug?: string; props?: Record<string, string | number | boolean> } = {}
): void {
  if (typeof window === 'undefined') return;
  const event: StoredEvent = { t: Date.now(), name, slug: opts.slug, props: opts.props };

  try {
    const log: StoredEvent[] = JSON.parse(window.localStorage.getItem(LOG_KEY) ?? '[]');
    log.push(event);
    window.localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(-300)));
  } catch {
    /* bỏ qua */
  }

  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (import.meta.env.VITE_PAYMENT_MODE === 'live' && url && key) {
    // keepalive: sự kiện vẫn gửi được khi trang đang chuyển hướng sang cổng thanh toán.
    void fetch(`${url}/rest/v1/events`, {
      method: 'POST',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        apikey: key,
        Authorization: `Bearer ${key}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        session_id: sessionId(),
        name,
        gift_slug: opts.slug ?? null,
        props: opts.props ?? {},
      }),
    }).catch(() => undefined);
  }
}

if (typeof window !== 'undefined') {
  (window as unknown as { __lgEvents?: () => StoredEvent[] }).__lgEvents = () => {
    try {
      return JSON.parse(window.localStorage.getItem(LOG_KEY) ?? '[]');
    } catch {
      return [];
    }
  };
}
