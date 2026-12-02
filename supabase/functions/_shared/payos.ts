// Ký và kiểm chữ ký payOS. TypeScript thuần dùng Web Crypto, chạy trên Deno
// và Node 20+ (để vitest kiểm thử).
//
// Quy tắc (theo SDK chính thức của payOS): sắp xếp các khóa của đối tượng dữ
// liệu theo thứ tự chữ cái, nối thành "khoá=giá trị" bằng dấu &, rồi lấy
// HMAC-SHA256 dạng hex với Checksum Key. Giá trị null/undefined thành chuỗi rỗng.

function toStr(v: unknown): string {
  if (v === null || v === undefined || v === 'null' || v === 'undefined') return '';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

export function canonicalQuery(data: Record<string, unknown>): string {
  return Object.keys(data)
    .sort()
    .map((k) => `${k}=${toStr(data[k])}`)
    .join('&');
}

export async function hmacSha256Hex(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function signPayosData(data: Record<string, unknown>, checksumKey: string): Promise<string> {
  return hmacSha256Hex(canonicalQuery(data), checksumKey);
}

/** So sánh thời gian hằng định để không lộ chữ ký qua độ trễ. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyPayosWebhook(
  body: { data?: Record<string, unknown>; signature?: string },
  checksumKey: string
): Promise<boolean> {
  if (!body?.data || !body.signature || !checksumKey) return false;
  const expected = await signPayosData(body.data, checksumKey);
  return safeEqual(expected, String(body.signature).toLowerCase());
}
