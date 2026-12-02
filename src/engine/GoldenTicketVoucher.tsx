import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Download, Ticket } from 'lucide-react';
import { GiftVoucher, Locale } from '../types/gift';
import { audioManager } from '../lib/audioManager';

interface GoldenTicketVoucherProps {
  voucher: GiftVoucher;
  recipientName: string;
  senderName: string;
  locale: Locale;
  onRedeem: () => Promise<void>;
}

/**
 * Act 3 — Hidden Golden Ticket / Real-Life Gift Privilege Voucher
 * Drops out below the wax-sealed letter as a tangible surprise the recipient can stamp & save.
 */
export const GoldenTicketVoucher: React.FC<GoldenTicketVoucherProps> = ({
  voucher,
  recipientName,
  senderName,
  locale,
  onRedeem,
}) => {
  const [stamping, setStamping] = useState(false);
  const isRedeemed = Boolean(voucher.redeemedAt);

  const handleStamp = async () => {
    if (isRedeemed || stamping) return;
    setStamping(true);
    audioManager.playBloomChime();
    try {
      await onRedeem();
    } finally {
      setStamping(false);
    }
  };

  const handleDownloadTicket = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 560;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1200, 560);
    grad.addColorStop(0, '#fff4e6');
    grad.addColorStop(0.5, '#fde2e4');
    grad.addColorStop(1, '#f8d7a6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 560);

    ctx.strokeStyle = '#9d224f';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, 1144, 504);

    ctx.fillStyle = '#9d224f';
    ctx.font = '600 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOVE GIFT • GOLDEN PRIVILEGE VOUCHER', 600, 100);

    ctx.fillStyle = '#3a1f2b';
    ctx.font = '700 46px Georgia, serif';
    ctx.fillText(voucher.title.slice(0, 48), 600, 225);

    ctx.fillStyle = '#6b4353';
    ctx.font = 'italic 26px Georgia, serif';
    ctx.fillText(voucher.description.slice(0, 80), 600, 295);

    ctx.fillStyle = '#9d224f';
    ctx.font = '600 24px monospace';
    ctx.fillText(`CODE: ${voucher.code}  •  FOR ${recipientName.toUpperCase()}`, 600, 395);

    ctx.fillStyle = '#6b4353';
    ctx.font = '500 20px sans-serif';
    ctx.fillText(`From ${senderName}`, 600, 460);

    const a = document.createElement('a');
    a.download = `lovegift-ticket-${voucher.code}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 26, rotate: -1 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-[28px] border-2 border-amber-300/60 bg-gradient-to-br from-amber-100/20 via-rose-200/15 to-amber-200/20 p-6 sm:p-8 shadow-2xl backdrop-blur-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-4">
        <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.2em] text-amber-200">
          <Ticket className="h-4 w-4" />
          <span>{locale === 'vi' ? 'Tấm Vé Đặc Quyền Ẩn' : 'Hidden Golden Privilege Ticket'}</span>
        </span>
        <span className="rounded-full border border-amber-200/40 bg-black/25 px-3 py-0.5 font-mono text-[11px] text-amber-100">
          {voucher.code}
        </span>
      </div>

      <h3 className="font-display text-2xl sm:text-3xl font-bold text-foil leading-snug">
        {voucher.title}
      </h3>
      <p className="mt-2 text-xs sm:text-sm text-stone-300 leading-relaxed">
        {voucher.description}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-amber-200/30 pt-4">
        {isRedeemed ? (
          <motion.span
            initial={{ scale: 1.4, rotate: -12 }}
            animate={{ scale: 1, rotate: -3 }}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-emerald-400/70 bg-emerald-400/15 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-200"
          >
            <Check className="h-4 w-4" />
            <span>{locale === 'vi' ? 'Đã đóng dấu nhận vé!' : 'Claimed & Stamped!'}</span>
          </motion.span>
        ) : (
          <button
            type="button"
            disabled={stamping}
            onClick={() => void handleStamp()}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-5 py-2.5 text-xs font-semibold text-stone-950 shadow-lg hover:brightness-105 cursor-pointer"
          >
            <Ticket className="h-4 w-4" />
            <span>{locale === 'vi' ? 'Đóng dấu Nhận Vé ngay' : 'Stamp & Claim Ticket'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleDownloadTicket}
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/35 bg-white/10 px-4 py-2 text-xs font-medium text-amber-100 hover:bg-white/20 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{locale === 'vi' ? 'Lưu ảnh vé' : 'Save Ticket PNG'}</span>
        </button>
      </div>
    </motion.div>
  );
};
