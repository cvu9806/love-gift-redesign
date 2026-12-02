/**
 * Ghi nhớ món quà nào do người đang dùng máy này tạo. Dùng để quyết định ai
 * thấy thanh "Gửi cho ..." (chủ quà) và ai thấy bản dành cho người nhận.
 *
 * Ở chế độ live, máy chủ là nguồn sự thật (cột user_id); danh sách này chỉ là
 * lớp dự phòng để giao diện đúng ngay trước khi dữ liệu về.
 */
const KEY = 'lg.owned.v1';

function read(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markOwned(giftId: string): void {
  try {
    const ids = read();
    if (!ids.includes(giftId)) {
      window.localStorage.setItem(KEY, JSON.stringify([giftId, ...ids].slice(0, 200)));
    }
  } catch {
    /* bộ nhớ bị chặn: bỏ qua */
  }
}

export function isOwnedLocally(giftId: string): boolean {
  return read().includes(giftId);
}
