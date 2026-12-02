import QRCode from 'qrcode';
import { Locale } from '../types/gift';

/**
 * Generates a print-ready A6 luxury QR keepsake card (1240 x 1748 px @ 300 DPI)
 * co-branded for Flower Shops, Bakeries, Wedding Studios, or Phygital NFC inserts.
 */
export async function downloadPrintableA6Card(params: {
  shopName: string;
  voucherCode: string;
  targetUrl: string;
  locale: Locale;
}): Promise<void> {
  const { shopName, voucherCode, targetUrl, locale } = params;
  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1748;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Luxury cream-blush cotton paper background
  const bg = ctx.createLinearGradient(0, 0, 1240, 1748);
  bg.addColorStop(0, '#fff7f9');
  bg.addColorStop(0.5, '#ffedf2');
  bg.addColorStop(1, '#fff9f2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1240, 1748);

  // Outer bleed & inner rose-gold hairline frame
  ctx.strokeStyle = '#d4829c';
  ctx.lineWidth = 4;
  ctx.strokeRect(72, 72, 1096, 1604);
  ctx.strokeStyle = 'rgba(212, 130, 156, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(94, 94, 1052, 1560);

  // Co-branded Shop Header
  ctx.fillStyle = '#9d224f';
  ctx.font = '600 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(shopName.toUpperCase(), 620, 210);

  ctx.fillStyle = '#b06a82';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('× Love Gift 3D Cinema', 620, 258);

  // Headline
  ctx.fillStyle = '#3a1f2b';
  ctx.font = '700 62px Georgia, serif';
  ctx.fillText(
    locale === 'vi' ? 'Một Câu Chuyện 3D' : 'A 3D Cinematic Story',
    620,
    410
  );
  ctx.fillText(
    locale === 'vi' ? 'Dành Riêng Cho Bạn' : 'Made Just For You',
    620,
    492
  );

  // QR Code Box
  const qrDataUrl = await QRCode.toDataURL(targetUrl, {
    width: 560,
    margin: 2,
    color: { dark: '#3a1f2b', light: '#ffffff' },
  });

  await new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(320, 580, 600, 600);
      ctx.strokeStyle = '#e5a6b8';
      ctx.lineWidth = 3;
      ctx.strokeRect(320, 580, 600, 600);
      ctx.drawImage(img, 340, 600, 560, 560);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = qrDataUrl;
  });

  // Activation code & Instructions
  ctx.fillStyle = '#9d224f';
  ctx.font = '700 36px monospace';
  ctx.fillText(`CODE: ${voucherCode}`, 620, 1285);

  ctx.fillStyle = '#562c3d';
  ctx.font = '500 28px sans-serif';
  ctx.fillText(
    locale === 'vi'
      ? 'Quét mã QR bằng Camera điện thoại để mở quà'
      : 'Scan with your phone camera to unlock your 3D story',
    620,
    1375
  );

  ctx.fillStyle = '#8b6070';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText(
    locale === 'vi'
      ? 'Nên bật âm thanh để cảm nhận trọn vẹn khoảnh khắc ✦'
      : 'Turn sound on for the full cinematic experience ✦',
    620,
    1440
  );

  ctx.fillStyle = '#b06a82';
  ctx.font = '500 22px sans-serif';
  ctx.fillText('lovegift.app • Printable A6 300 DPI Card', 620, 1595);

  const link = document.createElement('a');
  link.download = `lovegift-a6-${voucherCode}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
