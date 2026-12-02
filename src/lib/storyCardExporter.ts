import { GiftRecord } from '../types/gift';
import { THEMES } from '../themes/themeRegistry';

/**
 * Generates a luxury 9:16 Instagram Story / TikTok keepsake card PNG
 * directly in the browser for the recipient End-Screen Viral Loop.
 */
export function downloadStoryKeepsakeCard(gift: GiftRecord): void {
  const theme = THEMES[gift.themeId];
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background luxury gradient
  const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
  grad.addColorStop(0, '#160d18');
  grad.addColorStop(0.5, '#0c0912');
  grad.addColorStop(1, '#181014');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1920);

  // Soft radial glow
  const glow = ctx.createRadialGradient(540, 680, 40, 540, 680, 520);
  glow.addColorStop(0, `${theme.primaryHex}55`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1920);

  // Hairline luxury frame
  ctx.strokeStyle = 'rgba(246, 211, 160, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 64, 952, 1792);

  // Header
  ctx.fillStyle = '#f6d3a0';
  ctx.font = '600 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LOVE GIFT • CINEMATIC MEMORY', 540, 180);

  // Emblem
  ctx.font = '110px serif';
  ctx.fillText(theme.emoji, 540, 460);

  // Title
  ctx.fillStyle = '#fff8ef';
  ctx.font = '600 72px Georgia, serif';
  wrapText(ctx, gift.title, 540, 660, 820, 92);

  // Recipient & Sender
  ctx.fillStyle = theme.secondaryHex;
  ctx.font = 'italic 44px Georgia, serif';
  ctx.fillText(`For ${gift.recipientName}  •  From ${gift.senderName}`, 540, 960);

  // Quote box
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fillRect(120, 1080, 840, 340);
  ctx.strokeStyle = 'rgba(246, 211, 160, 0.28)';
  ctx.strokeRect(120, 1080, 840, 340);

  ctx.fillStyle = '#f5ede2';
  ctx.font = 'italic 38px Georgia, serif';
  wrapText(ctx, `“${gift.openingQuote || gift.letterContent.slice(0, 120)}”`, 540, 1200, 740, 58);

  // Footer viral signature
  ctx.fillStyle = 'rgba(246, 211, 160, 0.85)';
  ctx.font = '500 30px sans-serif';
  ctx.fillText('Crafted on lovegift.app', 540, 1760);

  const link = document.createElement('a');
  link.download = `love-gift-${gift.slug}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currY);
      line = words[i] + ' ';
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, currY);
}
