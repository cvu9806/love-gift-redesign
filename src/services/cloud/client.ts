import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Chế độ chạy:
 *  - sandbox: không cấu hình gì. Mọi thứ nằm trong IndexedDB của chính trình duyệt;
 *    link quà CHỈ mở được trên máy đã tạo. Dùng để thử giao diện.
 *  - live: có VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY và VITE_PAYMENT_MODE=live.
 *    Quà lưu trên Supabase, link mở được trên mọi thiết bị, thanh toán thật.
 */
export function isLiveMode(): boolean {
  return (
    Boolean(import.meta.env.VITE_SUPABASE_URL) &&
    Boolean(import.meta.env.VITE_SUPABASE_ANON_KEY) &&
    import.meta.env.VITE_PAYMENT_MODE === 'live'
  );
}

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(
      import.meta.env.VITE_SUPABASE_URL as string,
      import.meta.env.VITE_SUPABASE_ANON_KEY as string,
      { auth: { persistSession: true, autoRefreshToken: true } }
    );
  }
  return client;
}

let sessionPromise: Promise<string> | null = null;

/**
 * Đảm bảo có một người dùng (ẩn danh nếu chưa đăng nhập) và trả về user id.
 * Người tạo quà không phải đăng ký: ta cấp cho họ một danh tính ẩn danh, đủ để
 * sở hữu món quà và trả tiền. Sau này có thể gắn email để giữ quà khi đổi máy.
 */
export function ensureUserId(): Promise<string> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const sb = getSupabase();
      const { data } = await sb.auth.getSession();
      if (data.session?.user) return data.session.user.id;
      const { data: anon, error } = await sb.auth.signInAnonymously();
      if (error || !anon.user) throw new Error('ANON_SIGN_IN_FAILED');
      return anon.user.id;
    })().catch((e) => {
      sessionPromise = null;
      throw e;
    });
  }
  return sessionPromise;
}

export const MEDIA_BUCKET = 'gift-media';
