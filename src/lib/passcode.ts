import { GiftRecord } from '../types/gift';

/**
 * Khóa mật mã của món quà là một "cánh cửa tình cảm" chứ không phải bảo mật
 * ngân hàng: nó chặn người tò mò mở nhầm, không chống kẻ cố tình dò.
 * Ở chế độ live ta không lưu mã gốc, chỉ lưu băm SHA-256 (muối bằng id quà).
 */
function normalize(code: string): string {
  return code.trim().toLowerCase();
}

export async function hashPasscode(giftId: string, code: string): Promise<string> {
  const data = new TextEncoder().encode(`${giftId}:${normalize(code)}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function giftNeedsPasscode(gift: Pick<GiftRecord, 'passcode' | 'passcodeHash'>): boolean {
  return Boolean(gift.passcodeHash) || Boolean(gift.passcode && gift.passcode.trim().length > 0);
}

export async function verifyPasscode(
  gift: Pick<GiftRecord, 'id' | 'passcode' | 'passcodeHash'>,
  input: string
): Promise<boolean> {
  if (gift.passcodeHash) {
    return (await hashPasscode(gift.id, input)) === gift.passcodeHash;
  }
  if (gift.passcode) return normalize(input) === normalize(gift.passcode);
  return true;
}
