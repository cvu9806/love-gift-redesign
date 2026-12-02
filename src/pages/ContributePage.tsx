import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, ImagePlus, Sparkles, Users } from 'lucide-react';
import { GiftRecord } from '../types/gift';
import { giftRepository } from '../services/giftRepository';
import { processUploadedFile } from '../lib/mediaOptimizer';
import { useI18n } from '../i18n/I18nContext';
import { WebGLBackdrop } from '../engine/WebGLBackdrop';
import { THEMES } from '../themes/themeRegistry';

/**
 * Collaborative Group Gift & Living Memory Tree Contribution Page (/contribute/:slug)
 * Allows friends, family members, or the creator in future years to attach a new photo/video
 * branch directly onto an existing 3D gift story.
 */
export const ContributePage: React.FC = () => {
  const { slug = 'demo-timeline' } = useParams();
  const { locale } = useI18n();
  const [gift, setGift] = useState<GiftRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const [contributorName, setContributorName] = useState('');
  const [dateLabel, setDateLabel] = useState(
    new Date().toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-US', {
      month: '2-digit',
      year: 'numeric',
    })
  );
  const [chapterTitle, setChapterTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [sizeBytes, setSizeBytes] = useState(0);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    giftRepository.getBySlug(slug).then((found) => {
      setGift(found);
      setLoading(false);
    });
  }, [slug]);

  const handleFileChange = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setError('');
    try {
      const processed = await processUploadedFile(file, 30);
      setMediaUrl(processed.dataUrl);
      setMediaType(processed.mediaType);
      setSizeBytes(processed.sizeBytes);
    } catch {
      setError(
        locale === 'vi'
          ? 'Tệp chưa hỗ trợ hoặc vượt quá 30MB.'
          : 'Unsupported file or exceeds 30MB limit.'
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gift) return;
    if (!mediaUrl) {
      setError(
        locale === 'vi'
          ? 'Vui lòng chọn ít nhất 1 ảnh hoặc video kỷ niệm.'
          : 'Please upload a photo or video memory first.'
      );
      return;
    }

    await giftRepository.appendSceneToGift(gift.slug, {
      mediaType,
      mediaUrl,
      layoutStyle: 'ken_burns',
      chapterTitle:
        chapterTitle.trim() ||
        (locale === 'vi'
          ? `Kỷ niệm từ ${contributorName || 'Người thân'}`
          : `Memory from ${contributorName || 'A Friend'}`),
      caption: caption.trim(),
      dateLabel: dateLabel.trim() || '2026',
      sizeBytes,
      contributorName: contributorName.trim() || (locale === 'vi' ? 'Người thân' : 'Friend'),
    });
    setSubmitted(true);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center text-sm text-amber-200">
        Loading...
      </div>
    );
  }

  if (!gift) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl text-foil">404 — Story Not Found</h1>
        <Link to="/" className="inline-flex rounded-full bg-amber-200 px-5 py-2 text-xs font-semibold text-stone-950">
          Home
        </Link>
      </div>
    );
  }

  const theme = THEMES[gift.themeId];

  return (
    <div className="relative min-h-[100dvh] pb-24">
      <WebGLBackdrop themeId={gift.themeId} />

      <div className="mx-auto max-w-2xl px-4 sm:px-6 pt-12">
        <div className="text-center mb-8 space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/30 bg-amber-200/10 px-4 py-1 text-xs uppercase tracking-widest text-amber-200">
            <Users className="h-3.5 w-3.5" />
            <span>
              {locale === 'vi'
                ? 'Đóng góp Nhánh Ký Ức Tập Thể'
                : 'Collaborative Memory Branch'}
            </span>
          </span>
          <h1 className="font-display text-3xl sm:text-4xl text-foil font-semibold">
            {theme.emoji} {gift.title}
          </h1>
          <p className="text-xs sm:text-sm text-stone-300">
            {locale === 'vi'
              ? `Thêm ảnh hoặc video của bạn để gắn thêm 1 nhánh kỷ niệm gửi tặng ${gift.recipientName}.`
              : `Add your photo or video to grow a new memory branch for ${gift.recipientName}.`}
          </p>
        </div>

        <div className="glass-luxury rounded-[28px] p-6 sm:p-8">
          {submitted ? (
            <div className="py-8 text-center space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                <Check className="h-7 w-7" />
              </div>
              <h2 className="font-display text-2xl text-amber-50">
                {locale === 'vi'
                  ? 'Nhánh ký ức của bạn đã mọc trên Cây Thời Gian!'
                  : 'Your memory branch has been added to the story!'}
              </h2>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  to={`/g/${gift.slug}`}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-6 py-2.5 text-xs font-semibold text-stone-950"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{locale === 'vi' ? 'Xem kết quả 3D ngay' : 'View Live 3D Story'}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setMediaUrl('');
                    setChapterTitle('');
                    setCaption('');
                  }}
                  className="rounded-full border border-white/20 px-5 py-2.5 text-xs text-stone-200 cursor-pointer"
                >
                  {locale === 'vi' ? '+ Góp thêm nhánh nữa' : '+ Add another branch'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-200/35 bg-black/25 p-6 text-center hover:bg-black/40 transition cursor-pointer">
                {mediaUrl ? (
                  mediaType === 'video' ? (
                    <video src={mediaUrl} className="max-h-52 rounded-xl" controls />
                  ) : (
                    <img src={mediaUrl} alt="Preview" className="max-h-52 rounded-xl object-cover" />
                  )
                ) : (
                  <>
                    <ImagePlus className="h-8 w-8 text-amber-200 mb-2" />
                    <span className="text-sm font-medium text-amber-50">
                      {locale === 'vi'
                        ? 'Chọn 1 ảnh hoặc video kỷ niệm *'
                        : 'Select a photo or video memory *'}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm"
                  onChange={(e) => void handleFileChange(e.target.files)}
                  className="hidden"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-stone-300 mb-1.5">
                    {locale === 'vi' ? 'Tên của bạn *' : 'Your Name *'}
                  </label>
                  <input
                    required
                    value={contributorName}
                    onChange={(e) => setContributorName(e.target.value)}
                    placeholder={locale === 'vi' ? 'VD: Minh Thư' : 'e.g. Alex'}
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-2.5 text-sm text-stone-100 outline-none focus:border-amber-300"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-300 mb-1.5">
                    {locale === 'vi' ? 'Mốc thời gian (Tháng.Năm)' : 'Date Label'}
                  </label>
                  <input
                    value={dateLabel}
                    onChange={(e) => setDateLabel(e.target.value)}
                    placeholder="12.2026"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-2.5 text-sm text-stone-100 outline-none focus:border-amber-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-stone-300 mb-1.5">
                  {locale === 'vi' ? 'Tiêu đề ngắn' : 'Short Title'}
                </label>
                <input
                  value={chapterTitle}
                  onChange={(e) => setChapterTitle(e.target.value)}
                  placeholder={
                    locale === 'vi' ? 'VD: Sinh nhật năm nay thật rực rỡ!' : 'e.g. Best trip ever!'
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-2.5 text-sm text-stone-100 outline-none focus:border-amber-300"
                />
              </div>

              <div>
                <label className="block text-xs text-stone-300 mb-1.5">
                  {locale === 'vi' ? 'Lời chúc / Ghi chú (Tùy chọn)' : 'Short Note (Optional)'}
                </label>
                <textarea
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={
                    locale === 'vi'
                      ? 'Để trống nếu bạn chỉ muốn bức ảnh tự kể chuyện...'
                      : 'Leave blank to let the photo speak for itself...'
                  }
                  className="w-full rounded-2xl border border-white/15 bg-black/35 p-3.5 text-sm text-stone-100 outline-none focus:border-amber-300"
                />
              </div>

              {error && <p className="text-xs text-rose-400">{error}</p>}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 py-3.5 text-sm font-semibold text-stone-950 shadow-lg hover:brightness-105 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {locale === 'vi'
                    ? 'Gắn nhánh kỷ niệm lên Cây Thời Gian'
                    : 'Attach Memory Branch to Story'}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
