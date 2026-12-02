import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Heart, Lock, Mic, Send, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { GiftRecord } from '../types/gift';
import { TRANSLATIONS } from '../i18n/translations';
import { giftRepository } from '../services/giftRepository';
import { downloadStoryKeepsakeCard } from '../lib/storyCardExporter';
import { audioManager } from '../lib/audioManager';
import { THEMES } from '../themes/themeRegistry';
import { VoiceRecorder } from '../components/VoiceRecorder';
import { GoldenTicketVoucher } from './GoldenTicketVoucher';
import { MemorialCandleWall } from './MemorialCandleWall';

interface WaxSealLetterProps {
  gift: GiftRecord;
  onRequestUnlock?: () => void;
  onGiftUpdated?: (updated: GiftRecord) => void;
}

const EMOJIS = ['🥹', '❤️', '✨', '🥰', '🙏'];

export const WaxSealLetter: React.FC<WaxSealLetterProps> = ({
  gift,
  onRequestUnlock,
  onGiftUpdated,
}) => {
  const dict = TRANSLATIONS[gift.locale] ?? TRANSLATIONS.vi;
  const theme = THEMES[gift.themeId] ?? THEMES.love;
  const [envelopePhase, setEnvelopePhase] = useState<'sealed' | 'opening' | 'opened'>('sealed');
  const [senderLabel, setSenderLabel] = useState(gift.recipientName);
  const [emoji, setEmoji] = useState('🥹');
  const [message, setMessage] = useState('');
  const [voiceReplyUrl, setVoiceReplyUrl] = useState<string | undefined>(undefined);
  const [handwrittenMode, setHandwrittenMode] = useState(true);
  const [sent, setSent] = useState(false);

  const paragraphs = gift.letterContent.split('\n').filter((p) => p.trim().length > 0);
  const previewParagraph = paragraphs[0] ?? gift.letterContent.slice(0, 120);
  const lockedRemainder = paragraphs.slice(1);

  const handleUnsealEnvelope = () => {
    if (envelopePhase !== 'sealed') return;
    audioManager.playBloomChime();
    setEnvelopePhase('opening');
    window.setTimeout(() => {
      setEnvelopePhase('opened');
    }, 950);
  };

  const handleSendReaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() && !voiceReplyUrl) return;
    const updated = await giftRepository.addReaction(gift.id, {
      senderLabel: senderLabel.trim() || gift.recipientName,
      emotionEmoji: emoji,
      message: message.trim() || (gift.locale === 'vi' ? 'Đã gửi một tin nhắn thoại cảm xúc' : 'Sent a voice reply'),
      voiceReplyUrl,
    });
    if (updated && onGiftUpdated) {
      onGiftUpdated(updated);
    }
    setMessage('');
    setVoiceReplyUrl(undefined);
    setSent(true);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 space-y-8">
      {/* TACTILE 3D ENVELOPE UNSEALING CEREMONY */}
      <AnimatePresence mode="wait">
        {envelopePhase !== 'opened' ? (
          <motion.div
            key="envelope-3d"
            initial={{ opacity: 0, y: 28, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -32, scale: 0.95 }}
            transition={{ duration: 0.65 }}
            className="flex min-h-[62vh] flex-col items-center justify-center text-center"
          >
            <p className="mb-6 text-xs uppercase tracking-[0.25em] text-amber-200/85">
              {gift.locale === 'vi'
                ? 'CHƯƠNG CUỐI • CHẠM DẤU SÁP ĐỂ BÓC PHONG THƯ'
                : 'FINALE • TAP THE WAX SEAL TO UNSEAL YOUR LETTER'}
            </p>

            {/* 3D Perspective Envelope */}
            <div
              onClick={handleUnsealEnvelope}
              className="group relative h-64 w-full max-w-md cursor-pointer select-none"
              style={{ perspective: '1100px' }}
            >
              {/* Envelope Back Body */}
              <div className="glass-luxury relative h-full w-full overflow-visible rounded-[26px] border-2 border-amber-200/35 shadow-2xl">
                {/* Sliding Inner Letter Sheet */}
                <motion.div
                  animate={
                    envelopePhase === 'opening'
                      ? { y: -95, scale: 1.02, opacity: 1 }
                      : { y: 0, scale: 0.94, opacity: 0.85 }
                  }
                  transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-x-6 top-6 bottom-6 rounded-2xl border border-amber-300/30 bg-[#fffaf2] p-5 text-left text-stone-800 shadow-lg"
                >
                  <p className="font-script text-2xl text-rose-700">
                    {gift.locale === 'vi' ? `Gửi ${gift.recipientName},` : `Dearest ${gift.recipientName},`}
                  </p>
                  <div className="mt-3 space-y-2 opacity-40">
                    <div className="h-2 w-5/6 rounded bg-stone-400" />
                    <div className="h-2 w-4/6 rounded bg-stone-400" />
                    <div className="h-2 w-3/4 rounded bg-stone-400" />
                  </div>
                </motion.div>

                {/* Front Pocket Fold */}
                <div
                  className="pointer-events-none absolute inset-0 rounded-[24px]"
                  style={{
                    background:
                      'linear-gradient(155deg, rgba(255,232,240,0.22) 0%, rgba(160,62,96,0.28) 100%)',
                    clipPath: 'polygon(0 36%, 50% 66%, 100% 36%, 100% 100%, 0 100%)',
                  }}
                />

                {/* 3D Animated Top Flap (rotates open on X axis) */}
                <motion.div
                  animate={
                    envelopePhase === 'opening'
                      ? { rotateX: -175 }
                      : { rotateX: 0 }
                  }
                  transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    transformOrigin: 'top center',
                    transformStyle: 'preserve-3d',
                    clipPath: 'polygon(0 0, 100% 0, 50% 60%)',
                    background: `linear-gradient(180deg, ${theme.primaryHex}55 0%, rgba(255,240,245,0.28) 100%)`,
                  }}
                  className="absolute inset-0 rounded-t-[24px] border-t border-amber-200/40 backdrop-blur-md"
                />

                {/* Wax Seal Button on Flap Tip */}
                <motion.button
                  type="button"
                  animate={
                    envelopePhase === 'opening'
                      ? { scale: 1.5, opacity: 0, rotate: 28 }
                      : { scale: 1, opacity: 1, rotate: 0 }
                  }
                  whileHover={{ scale: 1.1 }}
                  transition={{ duration: 0.45 }}
                  className="absolute left-1/2 top-[52%] z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-[0_0_35px_rgba(225,29,116,0.55)] cursor-pointer"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${theme.primaryHex}, #881337 85%)`,
                    border: '2px solid rgba(255, 232, 198, 0.65)',
                  }}
                  aria-label="Unseal envelope"
                >
                  <span className="text-2xl">{theme.emoji}</span>
                </motion.button>
              </div>
            </div>

            <p className="mt-6 font-script text-2xl text-amber-200/90">
              {gift.locale === 'vi'
                ? `Từ ${gift.senderName} gửi ${gift.recipientName}`
                : `From ${gift.senderName} to ${gift.recipientName}`}
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="opened-letter"
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-8"
          >
            {/* Letter Parchment Card */}
            <div className="glass-luxury relative overflow-hidden rounded-[32px] p-7 sm:p-12">
              <div className="mb-6 flex items-center justify-between border-b border-amber-200/15 pb-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.22em] text-amber-200/75">
                    {gift.locale === 'vi' ? 'THƯ TAY NIÊM PHONG' : 'WAX-SEALED LETTER'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl text-amber-50 mt-1">
                    {gift.locale === 'vi'
                      ? `Gửi ${gift.recipientName},`
                      : `Dearest ${gift.recipientName},`}
                  </h2>
                </div>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 border border-rose-300/40 text-xl">
                  💌
                </span>
              </div>

              {/* Voice Letter Player with Auto Audio Ducking */}
              {gift.isPaid && gift.voiceLetterUrl && (
                <div className="mb-6 rounded-2xl border border-rose-300/35 bg-rose-400/10 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                    <Mic className="h-4 w-4 text-rose-400" />
                    <span>
                      {gift.locale === 'vi'
                        ? `Nghe giọng nói thật từ ${gift.senderName}`
                        : `Listen to ${gift.senderName}'s real voice`}
                    </span>
                  </div>
                  <audio
                    src={gift.voiceLetterUrl}
                    controls
                    onPlay={() => audioManager.setDucked(true)}
                    onPause={() => audioManager.setDucked(false)}
                    onEnded={() => audioManager.setDucked(false)}
                    className="h-9 w-full"
                  />
                </div>
              )}

              {/* Full Letter with Handwritten Ink Reveal if Paid; Smart Preview Lock if Unpaid */}
              {gift.isPaid ? (
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setHandwrittenMode((p) => !p)}
                      className="rounded-full border border-amber-200/25 bg-white/5 px-3 py-1 text-[11px] text-amber-200 hover:bg-white/10 cursor-pointer"
                    >
                      {handwrittenMode
                        ? gift.locale === 'vi'
                          ? '✍️ Chế độ chữ viết tay'
                          : '✍️ Handwritten Ink'
                        : gift.locale === 'vi'
                          ? '📖 Chữ tạp chí dễ đọc'
                          : '📖 Editorial Serif'}
                    </button>
                  </div>

                  <div
                    className={`space-y-4 leading-relaxed text-stone-200/95 ${
                      handwrittenMode ? 'font-script text-2xl sm:text-3xl' : 'font-display text-base sm:text-lg'
                    }`}
                  >
                    {paragraphs.map((p, idx) => (
                      <motion.p
                        key={idx}
                        initial={{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }}
                        animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0)' }}
                        transition={{
                          delay: 0.25 + idx * 0.65,
                          duration: 1.15,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        {p}
                      </motion.p>
                    ))}
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.4 + paragraphs.length * 0.65, duration: 0.8 }}
                      className="pt-6 text-right font-script text-3xl text-amber-200"
                    >
                      {gift.senderName}
                    </motion.p>
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <p className="text-base sm:text-lg leading-relaxed text-stone-200/95 font-display mb-4">
                    {previewParagraph}
                  </p>
                  <div className="select-none blur-[6px] opacity-55 space-y-3 text-base sm:text-lg leading-relaxed text-stone-300 font-display pointer-events-none">
                    {(lockedRemainder.length > 0
                      ? lockedRemainder
                      : [
                          'Mọi khoảnh khắc ngọt ngào nhất và lời nhắn chân thành nhất đang chờ được mở khóa trọn vẹn.',
                        ]
                    ).map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>

                  {/* Smart Preview Lock Overlay */}
                  <div className="mt-6 rounded-2xl border border-amber-300/35 bg-stone-950/85 p-6 text-center backdrop-blur-md">
                    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-amber-300/15 text-amber-200">
                      <Lock className="h-5 w-5" />
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl text-amber-100 mb-2">
                      {dict.viewerSmartLockTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-300 max-w-md mx-auto mb-5">
                      {dict.viewerSmartLockDesc}
                    </p>
                    {onRequestUnlock && (
                      <button
                        onClick={onRequestUnlock}
                        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-6 py-3 text-sm font-semibold text-stone-950 shadow-lg hover:brightness-105 transition cursor-pointer"
                      >
                        <Sparkles className="h-4 w-4" />
                        <span>{dict.viewerUnlockNow}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Interactive Eternal Memorial Candle Wall for Memorial Sanctuary Theme */}
            {gift.isPaid && gift.themeId === 'memorial' && onGiftUpdated && (
              <MemorialCandleWall gift={gift} onGiftUpdated={onGiftUpdated} />
            )}

            {/* Act 3 — Hidden Golden Ticket Privilege Voucher */}
            {gift.isPaid && gift.giftVoucher && (
              <GoldenTicketVoucher
                voucher={gift.giftVoucher}
                recipientName={gift.recipientName}
                senderName={gift.senderName}
                locale={gift.locale}
                onRedeem={async () => {
                  const updated = await giftRepository.redeemVoucher(gift.id);
                  if (updated && onGiftUpdated) onGiftUpdated(updated);
                }}
              />
            )}

            {/* Recipient Reaction Guestbook */}
            {gift.isPaid && (
              <div className="glass-luxury rounded-[28px] p-6 sm:p-8">
                <h3 className="font-display text-2xl text-amber-100 mb-4 flex items-center gap-2">
                  <Heart className="h-5 w-5 text-rose-400" />
                  <span>{dict.viewerReactionTitle}</span>
                </h3>

                {sent ? (
                  <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm text-emerald-200">
                    {dict.viewerReactionSent}
                  </div>
                ) : (
                  <form onSubmit={handleSendReaction} className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {EMOJIS.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setEmoji(item)}
                          className={`rounded-full px-3.5 py-1.5 text-lg transition cursor-pointer ${
                            emoji === item
                              ? 'bg-amber-200/25 border border-amber-200/60 scale-110'
                              : 'bg-white/5 border border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                      <input
                        value={senderLabel}
                        onChange={(e) => setSenderLabel(e.target.value)}
                        className="ml-auto rounded-full border border-white/15 bg-black/30 px-4 py-1.5 text-xs text-stone-100 outline-none focus:border-amber-200/50"
                        placeholder={gift.recipientName}
                      />
                    </div>

                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={dict.viewerReactionPlaceholder}
                      className="w-full rounded-2xl border border-white/15 bg-black/35 p-4 text-sm text-stone-100 outline-none focus:border-amber-200/50"
                    />

                    {/* Two-Way Emotional Mirror: Optional Voice Reply from Recipient */}
                    <VoiceRecorder
                      value={voiceReplyUrl}
                      onChange={setVoiceReplyUrl}
                      locale={gift.locale}
                      compact
                      label={
                        gift.locale === 'vi'
                          ? 'Gửi kèm giọng nói hồi đáp cảm xúc (Tùy chọn)'
                          : 'Attach a voice reply (Optional)'
                      }
                    />

                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 px-5 py-2.5 text-xs font-semibold text-amber-50 transition cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{dict.viewerReactionSend}</span>
                    </button>
                  </form>
                )}

                {gift.reactions.length > 0 && (
                  <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
                    {gift.reactions.map((rx) => (
                      <div key={rx.id} className="rounded-xl bg-white/5 p-3.5 text-sm">
                        <div className="flex items-center gap-2 text-xs text-amber-200/80 mb-1">
                          <span className="text-base">{rx.emotionEmoji}</span>
                          <span className="font-semibold">{rx.senderLabel}</span>
                        </div>
                        <p className="text-stone-200">{rx.message}</p>
                        {rx.voiceReplyUrl && (
                          <audio
                            src={rx.voiceReplyUrl}
                            controls
                            onPlay={() => audioManager.setDucked(true)}
                            onPause={() => audioManager.setDucked(false)}
                            onEnded={() => audioManager.setDucked(false)}
                            className="mt-2 h-8 w-full"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* End-Screen Viral Loop */}
            <div className="glass-luxury rounded-[28px] p-6 text-center">
              <p className="text-xs uppercase tracking-[0.2em] text-stone-400 mb-4">
                {gift.locale === 'vi'
                  ? 'Món quà này được tạo riêng trên Love Gift'
                  : 'Crafted exclusively on Love Gift'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to={`/studio?theme=${gift.themeId}&promo=REPLY20`}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-5 py-2.5 text-xs font-semibold text-stone-950 hover:brightness-105 transition"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{dict.viewerViralReply}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => downloadStoryKeepsakeCard(gift)}
                  className="inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-white/5 px-5 py-2.5 text-xs font-medium text-amber-100 hover:bg-white/10 transition cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>{dict.viewerViralCard}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
