import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Eye,
  Film,
  ImagePlus,
  Lock,
  Music,
  Save,
  Sparkles,
  Ticket,
  Trash2,
  Users,
  Wand2,
} from 'lucide-react';
import {
  AmbientEffectType,
  GiftRecord,
  OpeningRitualType,
  SceneLayoutStyle,
  StoryScene,
  ThemeId,
} from '../types/gift';
import { CITY_PRESETS, THEMES, THEME_LIST } from '../themes/themeRegistry';
import { useI18n } from '../i18n/I18nContext';
import { processUploadedFile } from '../lib/mediaOptimizer';
import {
  autoDirectScenes,
  composeFromGuidedPrompts,
  getRecommendedSensorySetup,
} from '../lib/autoDirector';
import { giftRepository, slugify } from '../services/giftRepository';
import { WebGLBackdrop } from '../engine/WebGLBackdrop';
import { PaymentModal } from '../components/PaymentModal';
import { track } from '../lib/analytics';
import { PLANS, formatMoney } from '../config/plans';
import { VoiceRecorder } from '../components/VoiceRecorder';

const LAYOUT_OPTIONS: { id: SceneLayoutStyle; label: { vi: string; en: string } }[] = [
  { id: 'ken_burns', label: { vi: 'Điện ảnh Ken Burns', en: 'Cinematic Ken Burns' } },
  { id: 'polaroid', label: { vi: 'Khung Polaroid', en: 'Polaroid Frame' } },
  { id: 'coverflow', label: { vi: '3D Coverflow', en: '3D Coverflow' } },
  { id: 'cinematic_wide', label: { vi: 'Màn ảnh rộng', en: 'Widescreen' } },
];

export const StudioPage: React.FC = () => {
  const { locale, t } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTheme = (searchParams.get('theme') as ThemeId) || 'love';

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [themeId, setThemeId] = useState<ThemeId>(THEMES[initialTheme] ? initialTheme : 'love');
  const [title, setTitle] = useState(
    locale === 'vi' ? 'Câu Chuyện Của Chúng Ta' : 'Our Cinematic Story'
  );
  const [recipientName, setRecipientName] = useState(locale === 'vi' ? 'Người Thương' : 'My Love');
  const [senderName, setSenderName] = useState(locale === 'vi' ? 'Anh / Em' : 'Yours Truly');
  const [openingQuote, setOpeningQuote] = useState(
    locale === 'vi'
      ? 'Mỗi khoảnh khắc bên nhau đều xứng đáng được lưu giữ như một thước phim.'
      : 'Every moment with you deserves to be remembered like cinema.'
  );
  const [scenes, setScenes] = useState<StoryScene[]>([]);
  const [letterContent, setLetterContent] = useState(
    THEMES[THEMES[initialTheme] ? initialTheme : 'love'].letterPrompts[locale][0]?.text ?? ''
  );
  const [passcode, setPasscode] = useState('');
  const [unlockAt, setUnlockAt] = useState('');
  const [voiceLetterUrl, setVoiceLetterUrl] = useState<string | undefined>(undefined);
  const [allowGroupContributions, setAllowGroupContributions] = useState(true);
  const [openingRitual, setOpeningRitual] = useState<OpeningRitualType>(
    () => getRecommendedSensorySetup(THEMES[initialTheme] ? initialTheme : 'love').ritual
  );
  const [ambientEffect, setAmbientEffect] = useState<AmbientEffectType>(
    () => getRecommendedSensorySetup(THEMES[initialTheme] ? initialTheme : 'love').effect
  );
  const [whisperLines, setWhisperLines] = useState<string[]>([]);
  const [voucherTitle, setVoucherTitle] = useState('');
  const [voucherDesc, setVoucherDesc] = useState('');
  const [showGuidedInterview, setShowGuidedInterview] = useState(false);
  const [q1Moment, setQ1Moment] = useState('');
  const [q2Unspoken, setQ2Unspoken] = useState('');
  const [q3Promise, setQ3Promise] = useState('');
  const [starDate, setStarDate] = useState('2025-10-14T21:00');
  const [starCityIdx, setStarCityIdx] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [savedGift, setSavedGift] = useState<GiftRecord | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [toast, setToast] = useState('');

  const theme = THEMES[themeId];

  useEffect(() => {
    track('studio_start', {
      props: { theme: initialTheme, ref: searchParams.get('ref') ?? '' },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const totalBytes = useMemo(
    () => scenes.reduce((acc, s) => acc + (s.sizeBytes ?? 0), 0),
    [scenes]
  );

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError('');
    setUploading(true);
    try {
      const nextScenes: StoryScene[] = [];
      for (let i = 0; i < files.length; i++) {
        const processed = await processUploadedFile(files[i], 30);
        const index = scenes.length + nextScenes.length + 1;
        nextScenes.push({
          id: `sc-${Date.now()}-${i}`,
          sortOrder: index - 1,
          mediaType: processed.mediaType,
          mediaUrl: processed.dataUrl,
          layoutStyle: index % 2 === 0 ? 'polaroid' : 'ken_burns',
          chapterTitle:
            locale === 'vi' ? `Chương ${index} — Khoảnh khắc đáng nhớ` : `Chapter ${index} — A Cherished Moment`,
          caption:
            locale === 'vi'
              ? 'Viết vài dòng kỷ niệm cho khoảnh khắc này...'
              : 'Write a short memory for this chapter...',
          dateLabel: new Date().toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-US'),
          sizeBytes: processed.sizeBytes,
        });
      }
      setScenes((prev) => [...prev, ...nextScenes]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'UPLOAD_FAILED';
      if (msg.startsWith('VIDEO_TOO_LARGE')) {
        setUploadError(
          locale === 'vi'
            ? 'Video vượt quá giới hạn 30MB. Vui lòng chọn clip ngắn hơn.'
            : 'Video exceeds the 30MB limit. Please choose a shorter clip.'
        );
      } else {
        setUploadError(
          locale === 'vi'
            ? 'Định dạng tệp chưa hỗ trợ. Vui lòng chọn Ảnh (JPG/PNG/WebP) hoặc Video (MP4/WebM).'
            : 'Unsupported file format. Please upload Photos (JPG/PNG/WebP) or Videos (MP4/WebM).'
        );
      }
    } finally {
      setUploading(false);
    }
  };

  const updateScene = (id: string, patch: Partial<StoryScene>) => {
    setScenes((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeScene = (id: string) => {
    setScenes((prev) => prev.filter((s) => s.id !== id));
  };

  const moveScene = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= scenes.length) return;
    const clone = [...scenes];
    const [moved] = clone.splice(index, 1);
    clone.splice(target, 0, moved);
    setScenes(clone.map((s, idx) => ({ ...s, sortOrder: idx })));
  };

  const persistDraft = async (): Promise<GiftRecord> => {
    const existingId = savedGift?.id ?? crypto.randomUUID();
    const existingSlug = savedGift?.slug ?? slugify(`${recipientName}-${title}`);
    const record: GiftRecord = {
      id: existingId,
      slug: existingSlug,
      locale,
      themeId,
      planTier: savedGift?.planTier ?? 'free_draft',
      title: title.trim() || (locale === 'vi' ? 'Món Quà Kỷ Niệm' : 'A Special Memory'),
      recipientName: recipientName.trim() || 'You',
      senderName: senderName.trim() || 'Me',
      openingQuote: openingQuote.trim(),
      letterContent: letterContent.trim(),
      passcode: passcode.trim() || undefined,
      unlockAt: unlockAt ? new Date(unlockAt).toISOString() : undefined,
      voiceLetterUrl,
      allowGroupContributions,
      openingRitual,
      ambientEffect,
      whisperLines: whisperLines.length > 0 ? whisperLines : undefined,
      giftVoucher: voucherTitle.trim()
        ? {
            id: savedGift?.giftVoucher?.id ?? `vch-${Date.now()}`,
            title: voucherTitle.trim(),
            description:
              voucherDesc.trim() ||
              (locale === 'vi'
                ? `Đặc quyền riêng dành cho ${recipientName || 'bạn'} từ ${senderName || 'mình'}.`
                : `Special privilege for ${recipientName || 'you'} from ${senderName || 'me'}.`),
            code: savedGift?.giftVoucher?.code ?? `LG-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
            redeemedAt: savedGift?.giftVoucher?.redeemedAt,
          }
        : undefined,
      starMapConfig:
        themeId === 'starmap'
          ? {
              dateIso: starDate ? new Date(starDate).toISOString() : new Date().toISOString(),
              locationName: CITY_PRESETS[starCityIdx]?.name ?? 'Hà Nội, VN',
              lat: CITY_PRESETS[starCityIdx]?.lat ?? 21.0285,
              lng: CITY_PRESETS[starCityIdx]?.lng ?? 105.8542,
            }
          : undefined,
      musicTrackId: theme.defaultMusicId,
      addons:
        savedGift?.addons ??
        [
          ...(passcode.trim() ? (['passcode_lock'] as const) : []),
          ...(voiceLetterUrl ? (['voice_note'] as const) : []),
        ],
      scenes: scenes.map((s, idx) => ({ ...s, sortOrder: idx })),
      status: savedGift?.isPaid ? 'published' : 'draft',
      isPaid: savedGift?.isPaid ?? false,
      viewCount: savedGift?.viewCount ?? 0,
      storageBytes: totalBytes,
      createdAt: savedGift?.createdAt ?? new Date().toISOString(),
      publishedAt: savedGift?.publishedAt,
      expiresAt: savedGift?.expiresAt,
      graceUntil: savedGift?.graceUntil,
      reactions: savedGift?.reactions ?? [],
    };
    const saved = await giftRepository.saveGift(record);
    setSavedGift(saved);
    return saved;
  };

  const handleSaveDraftClick = async () => {
    await persistDraft();
    setToast(t('studioDraftSaved'));
    setTimeout(() => setToast(''), 2500);
  };

  const handleOpenPreview = async () => {
    const record = await persistDraft();
    track('preview_open', { slug: record.slug });
    navigate(`/g/${record.slug}`);
  };

  const handleOpenCheckout = async () => {
    await persistDraft();
    setShowCheckout(true);
  };

  const steps = [
    { num: 1 as const, label: t('studioStep1') },
    { num: 2 as const, label: t('studioStep2') },
    { num: 3 as const, label: t('studioStep3') },
    { num: 4 as const, label: t('studioStep4') },
  ];

  return (
    <div className="relative min-h-[100dvh] pb-24">
      <WebGLBackdrop themeId={themeId} />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-10">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl text-foil font-semibold">
              {t('studioTitle')}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">{t('studioSubtitle')}</p>
            {/*
              Thông báo sandbox đã chuyển từ trang chủ về đây. Dòng đầu tiên
              khách nhìn thấy trên trang chủ không nên là một lời rào.
            */}
            <p className="mt-3 max-w-xl text-xs text-ink-subtle">{t('sandboxNotice')}</p>
          </div>
          <div className="flex items-center gap-2">
            {toast && (
              <span className="rounded-full bg-emerald-400/20 border border-emerald-300/30 px-3 py-1 text-xs text-emerald-200">
                {toast}
              </span>
            )}
            <button
              type="button"
              onClick={handleSaveDraftClick}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-medium text-stone-200 hover:bg-white/10 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t('studioSaveDraft')}</span>
            </button>
          </div>
        </div>

        {/* Stepper */}
        <div className="mb-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {steps.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-left text-xs transition cursor-pointer ${
                step === s.num
                  ? 'border-amber-300 bg-amber-200/15 text-amber-100 font-semibold'
                  : step > s.num
                    ? 'border-emerald-300/35 bg-emerald-300/10 text-emerald-200'
                    : 'border-white/10 bg-white/5 text-stone-400 hover:bg-white/10'
              }`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/40 text-[11px]">
                {step > s.num ? <Check className="h-3.5 w-3.5" /> : s.num}
              </span>
              <span className="truncate">{s.label}</span>
            </button>
          ))}
        </div>

        {/* STEP 1: THEME & BASIC INFO */}
        {step === 1 && (
          <div className="glass-luxury rounded-[28px] p-6 sm:p-8 space-y-6">
            <div>
              <label className="block text-xs uppercase tracking-wider text-amber-200/80 mb-3">
                {locale === 'vi' ? 'Chọn không gian chủ đề 3D' : 'Choose Your 3D Theme World'}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {THEME_LIST.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setThemeId(item.id);
                      const rec = getRecommendedSensorySetup(item.id);
                      setOpeningRitual(rec.ritual);
                      setAmbientEffect(rec.effect);
                      if (!letterContent.trim()) {
                        setLetterContent(item.letterPrompts[locale][0]?.text ?? '');
                      }
                    }}
                    className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                      themeId === item.id
                        ? 'border-amber-300 bg-amber-200/15'
                        : 'border-white/15 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-2xl mb-2">{item.emoji}</div>
                    <div className="font-display text-base font-semibold text-amber-50">
                      {item.name[locale]}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-stone-300 mb-1.5">
                  {locale === 'vi' ? 'Tên câu chuyện / Tiêu đề món quà' : 'Story Title'}
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-3 text-sm text-stone-100 outline-none focus:border-amber-300"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-300 mb-1.5">
                  {locale === 'vi' ? 'Câu mở đầu ngắn (Opening Quote)' : 'Opening Quote'}
                </label>
                <input
                  value={openingQuote}
                  onChange={(e) => setOpeningQuote(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-3 text-sm text-stone-100 outline-none focus:border-amber-300"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-300 mb-1.5">
                  {locale === 'vi' ? 'Tên người nhận' : 'Recipient Name'}
                </label>
                <input
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-3 text-sm text-stone-100 outline-none focus:border-amber-300"
                />
              </div>
              <div>
                <label className="block text-xs text-stone-300 mb-1.5">
                  {locale === 'vi' ? 'Tên người tặng' : 'Sender Name'}
                </label>
                <input
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-3 text-sm text-stone-100 outline-none focus:border-amber-300"
                />
              </div>
            </div>

            {themeId === 'starmap' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-indigo-300/30 bg-indigo-500/10 p-4">
                <div>
                  <label className="block text-xs text-amber-200 mb-1.5">
                    {locale === 'vi' ? '🌌 Ngày & Giờ đêm định mệnh' : '🌌 Special Night Date & Time'}
                  </label>
                  <input
                    type="datetime-local"
                    value={starDate}
                    onChange={(e) => setStarDate(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2.5 text-xs text-stone-100 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-amber-200 mb-1.5">
                    {locale === 'vi' ? '📍 Địa điểm ngắm bầu trời sao' : '📍 Location Under The Stars'}
                  </label>
                  <select
                    value={starCityIdx}
                    onChange={(e) => setStarCityIdx(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/15 bg-stone-900 px-3 py-2.5 text-xs text-stone-100 outline-none"
                  >
                    {CITY_PRESETS.map((c, idx) => (
                      <option key={c.name} value={idx}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: MEDIA & STORYBOARD */}
        {step === 2 && (
          <div className="glass-luxury rounded-[28px] p-6 sm:p-8 space-y-6">
            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-200/35 bg-black/25 p-8 text-center hover:bg-black/40 transition cursor-pointer">
              <ImagePlus className="h-9 w-9 text-amber-200 mb-3" />
              <span className="text-sm font-medium text-amber-50">{t('studioUploadHint')}</span>
              <span className="mt-1 text-xs text-stone-400">
                {uploading
                  ? locale === 'vi'
                    ? 'Đang tối ưu ảnh/video...'
                    : 'Optimizing media...'
                  : `${scenes.length} ${locale === 'vi' ? 'chương đã thêm' : 'chapters added'} • ${(totalBytes / 1024 / 1024).toFixed(2)} MB`}
              </span>
              <input
                type="file"
                multiple
                accept="image/*,video/mp4,video/webm"
                onChange={(e) => void handleFilesSelected(e.target.files)}
                className="hidden"
              />
            </label>

            {uploadError && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-200">
                {uploadError}
              </div>
            )}

            {scenes.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/25 bg-amber-200/10 px-4 py-3">
                  <span className="text-xs text-amber-100">
                    {locale === 'vi'
                      ? '✨ Để Auto-Director tự sắp xếp theo thời gian, chia bố cục 3D & gán hiệu ứng lau nhũ bí mật'
                      : '✨ Let Auto-Director chronologically sort scenes, pick 3D layouts & add a secret scratch reveal'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setScenes((prev) => autoDirectScenes(prev));
                      const rec = getRecommendedSensorySetup(themeId);
                      setOpeningRitual(rec.ritual);
                      setAmbientEffect(rec.effect);
                      setToast(
                        locale === 'vi'
                          ? '✨ Auto-Director đã biên đạo xong câu chuyện!'
                          : '✨ Auto-Director choreographed your story!'
                      );
                      setTimeout(() => setToast(''), 2500);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-4 py-1.5 text-xs font-semibold text-stone-950 hover:brightness-105 cursor-pointer"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>{locale === 'vi' ? 'Auto-Director 1 chạm' : '1-Tap Auto-Director'}</span>
                  </button>
                </div>
                {scenes.map((scene, idx) => (
                  <div
                    key={scene.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-4 rounded-2xl border border-white/12 bg-black/30 p-4"
                  >
                    <div className="sm:col-span-4 relative overflow-hidden rounded-xl aspect-[4/3] bg-black">
                      {scene.mediaType === 'video' ? (
                        <video src={scene.mediaUrl} className="h-full w-full object-cover" muted />
                      ) : (
                        <img
                          src={scene.mediaUrl}
                          alt={scene.chapterTitle}
                          className="h-full w-full object-cover"
                        />
                      )}
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] text-amber-200">
                        {scene.mediaType === 'video' && <Film className="h-3 w-3" />}
                        #{idx + 1}
                      </span>
                    </div>

                    <div className="sm:col-span-8 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <input
                          value={scene.chapterTitle}
                          onChange={(e) => updateScene(scene.id, { chapterTitle: e.target.value })}
                          className="flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-stone-100 outline-none focus:border-amber-300"
                        />
                        <button
                          type="button"
                          onClick={() => moveScene(idx, -1)}
                          className="rounded-lg bg-white/10 p-2 hover:bg-white/20 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveScene(idx, 1)}
                          className="rounded-lg bg-white/10 p-2 hover:bg-white/20 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeScene(scene.id)}
                          className="rounded-lg bg-rose-500/20 p-2 text-rose-300 hover:bg-rose-500/35 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <textarea
                        rows={2}
                        value={scene.caption}
                        onChange={(e) => updateScene(scene.id, { caption: e.target.value })}
                        placeholder={
                          locale === 'vi'
                            ? 'Ghi chú cho mốc thời gian này (tùy chọn — có thể để trống)...'
                            : 'Optional note for this memory (leave blank for pure visual)...'
                        }
                        className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-stone-200 outline-none focus:border-amber-300"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={scene.dateLabel}
                          onChange={(e) => updateScene(scene.id, { dateLabel: e.target.value })}
                          placeholder="Date / Label"
                          className="w-36 rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-xs text-stone-200 outline-none"
                        />
                        <select
                          value={scene.layoutStyle}
                          onChange={(e) =>
                            updateScene(scene.id, {
                              layoutStyle: e.target.value as SceneLayoutStyle,
                            })
                          }
                          className="rounded-lg border border-white/15 bg-stone-900 px-3 py-1.5 text-xs text-amber-100 outline-none"
                        >
                          {LAYOUT_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label[locale]}
                            </option>
                          ))}
                        </select>
                        {themeId === 'globe' && (
                          <select
                            value={scene.locationName ?? ''}
                            onChange={(e) => {
                              const found = CITY_PRESETS.find((c) => c.name === e.target.value);
                              if (found) {
                                updateScene(scene.id, {
                                  locationName: found.name,
                                  lat: found.lat,
                                  lng: found.lng,
                                });
                              }
                            }}
                            className="rounded-lg border border-sky-300/35 bg-stone-900 px-2.5 py-1.5 text-xs text-sky-200 outline-none"
                          >
                            <option value="">
                              {locale === 'vi' ? '📍 Chọn thành phố' : '📍 Select City'}
                            </option>
                            {CITY_PRESETS.map((c) => (
                              <option key={c.name} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        )}
                        {scene.mediaType === 'image' && (
                          <label className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200/25 bg-amber-200/10 px-2.5 py-1.5 text-[11px] text-amber-100 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(scene.isSecretScratch)}
                              onChange={(e) =>
                                updateScene(scene.id, { isSecretScratch: e.target.checked })
                              }
                              className="accent-rose-400"
                            />
                            <span>
                              {locale === 'vi' ? '✨ Lau nhũ bí mật' : '✨ Secret Scratch'}
                            </span>
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 3: LETTER, GUIDED 3-QUESTION INTERVIEW, SENSORY RITUALS & VOUCHER */}
        {step === 3 && (
          <div className="glass-luxury rounded-[28px] p-6 sm:p-8 space-y-6">
            {/* Guided 3-Question Emotional Composer Toggle */}
            <div className="rounded-2xl border border-rose-300/35 bg-rose-400/10 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>
                      {locale === 'vi'
                        ? 'Phỏng vấn Cảm xúc 3 Câu (Tự viết Thư + Cinema Whisper + Vé Đặc Quyền)'
                        : '3-Question Emotional Composer (Auto-crafts Whisper + Letter + Golden Ticket)'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuidedInterview((p) => !p)}
                  className="rounded-full bg-amber-200 px-3.5 py-1 text-xs font-semibold text-stone-950 cursor-pointer"
                >
                  {showGuidedInterview
                    ? locale === 'vi'
                      ? 'Thu gọn'
                      : 'Collapse'
                    : locale === 'vi'
                      ? '✨ Mở 3 câu hỏi gợi ý'
                      : '✨ Open 3 Guided Questions'}
                </button>
              </div>

              {showGuidedInterview && (
                <div className="space-y-3 pt-2 border-t border-white/10">
                  <input
                    value={q1Moment}
                    onChange={(e) => setQ1Moment(e.target.value)}
                    placeholder={
                      locale === 'vi'
                        ? '1. Khoảnh khắc nào bên họ khiến bạn nhớ mãi hoặc biết ơn nhất?'
                        : '1. Which memory with them makes you smile or feel most grateful?'
                    }
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-xs text-stone-100 outline-none focus:border-amber-300"
                  />
                  <input
                    value={q2Unspoken}
                    onChange={(e) => setQ2Unspoken(e.target.value)}
                    placeholder={
                      locale === 'vi'
                        ? '2. Điều gì ngoài đời bạn hay ngại nói thành lời nhất?'
                        : '2. What is something you rarely say out loud in everyday life?'
                    }
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-xs text-stone-100 outline-none focus:border-amber-300"
                  />
                  <input
                    value={q3Promise}
                    onChange={(e) => setQ3Promise(e.target.value)}
                    placeholder={
                      locale === 'vi'
                        ? '3. Tấm vé đặc quyền / lời hứa nhỏ muốn tặng kèm? (VD: 1 chuyến đi Đà Lạt)'
                        : '3. A surprise privilege ticket? (e.g. 1 weekend getaway or homemade dinner)'
                    }
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-xs text-stone-100 outline-none focus:border-amber-300"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const composed = composeFromGuidedPrompts({
                        themeId,
                        locale,
                        recipientName,
                        senderName,
                        answers: {
                          favoriteMoment: q1Moment,
                          unspokenFeeling: q2Unspoken,
                          promiseOrGift: q3Promise,
                        },
                      });
                      setLetterContent(composed.letterContent);
                      setWhisperLines(composed.whisperLines);
                      setOpeningRitual(composed.openingRitual);
                      setAmbientEffect(composed.ambientEffect);
                      setVoucherTitle(composed.giftVoucher.title);
                      setVoucherDesc(composed.giftVoucher.description);
                      setShowGuidedInterview(false);
                      setToast(
                        locale === 'vi'
                          ? '✨ Đã ghép xong Cinema Whisper + Thư + Tấm Vé Đặc Quyền!'
                          : '✨ Crafted Cinema Whisper + Letter + Golden Ticket!'
                      );
                      setTimeout(() => setToast(''), 2800);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 px-5 py-2 text-xs font-semibold text-stone-950 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {locale === 'vi' ? 'Tự động ghép kịch bản cảm xúc' : 'Compose Full Emotional Script'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Sensory Ritual & Ambient Effect Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/12 bg-black/30 p-4 space-y-2">
                <label className="text-xs font-semibold text-amber-200 block">
                  {locale === 'vi' ? 'Nghi thức Mở Cổng Giác Quan' : 'Opening Sensory Ritual'}
                </label>
                <select
                  value={openingRitual}
                  onChange={(e) => setOpeningRitual(e.target.value as OpeningRitualType)}
                  className="w-full rounded-lg border border-white/15 bg-stone-900 px-3 py-2 text-xs text-stone-100 outline-none"
                >
                  <option value="heartbeat_sync">
                    {locale === 'vi' ? '💓 Chạm giữ Nhịp Tim Đồng Bộ' : '💓 Hold-to-Sync Heartbeat'}
                  </option>
                  <option value="blow_candle">
                    {locale === 'vi' ? '🕯️ Thổi tắt Nến Ước Nguyện qua Micro' : '🕯️ Blow-to-Wish Candle (Mic)'}
                  </option>
                  <option value="wax_bloom">
                    {locale === 'vi' ? '💌 Nhấn giữ Phá Dấu Sáp Bùng Nổ 3D' : '💌 Hold-to-Bloom Wax Seal'}
                  </option>
                </select>
              </div>

              <div className="rounded-2xl border border-white/12 bg-black/30 p-4 space-y-2">
                <label className="text-xs font-semibold text-amber-200 block">
                  {locale === 'vi' ? 'Hiệu ứng Lắc / Khuấy 3D' : 'Shake / Stir 3D Effect'}
                </label>
                <select
                  value={ambientEffect}
                  onChange={(e) => setAmbientEffect(e.target.value as AmbientEffectType)}
                  className="w-full rounded-lg border border-white/15 bg-stone-900 px-3 py-2 text-xs text-stone-100 outline-none"
                >
                  <option value="petals">
                    {locale === 'vi' ? '🌸 Mưa Cánh Hoa Đào' : '🌸 Cherry Blossom Petals'}
                  </option>
                  <option value="snow">
                    {locale === 'vi' ? '❄️ Tuyết Ánh Sáng Rơi' : '❄️ Luminous Snowfall'}
                  </option>
                  <option value="fireflies">
                    {locale === 'vi' ? '✨ Đom Đóm Vàng Bay' : '✨ Golden Fireflies'}
                  </option>
                </select>
              </div>
            </div>

            {/* Hidden Golden Ticket Voucher Setup */}
            <div className="rounded-2xl border border-amber-200/25 bg-black/30 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                <Ticket className="h-4 w-4" />
                <span>
                  {locale === 'vi'
                    ? 'Tấm Vé Đặc Quyền Ẩn ở cuối thư (Tùy chọn — Quà thật ngoài đời)'
                    : 'Hidden Golden Privilege Ticket (Optional — Real-life Gift Voucher)'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={voucherTitle}
                  onChange={(e) => setVoucherTitle(e.target.value)}
                  placeholder={
                    locale === 'vi'
                      ? 'VD: 01 Chuyến đi Đà Lạt / 01 Bữa tối anh nấu'
                      : 'e.g. 01 Weekend Getaway / Homemade Dinner'
                  }
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-stone-100 outline-none focus:border-amber-300"
                />
                <input
                  value={voucherDesc}
                  onChange={(e) => setVoucherDesc(e.target.value)}
                  placeholder={
                    locale === 'vi'
                      ? 'Mô tả ngắn (VD: Không hết hạn, dùng bất cứ khi nào em muốn)'
                      : 'Short note (e.g. Redeemable anytime you wish)'
                  }
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-stone-100 outline-none focus:border-amber-300"
                />
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <label className="text-xs uppercase tracking-wider text-amber-200/80">
                  {t('studioUseTemplateLetter')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {theme.letterPrompts[locale].map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLetterContent(prompt.text)}
                      className="rounded-full border border-amber-200/35 bg-amber-200/10 px-3 py-1 text-xs text-amber-100 hover:bg-amber-200/20 cursor-pointer"
                    >
                      ✨ {prompt.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={7}
                value={letterContent}
                onChange={(e) => setLetterContent(e.target.value)}
                className="w-full rounded-2xl border border-white/15 bg-black/35 p-4 text-sm leading-relaxed text-stone-100 outline-none focus:border-amber-300"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/12 bg-black/30 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-200 mb-1">
                  <Music className="h-4 w-4" />
                  <span>{locale === 'vi' ? 'Nhạc nền DMCA-Safe tự động' : 'DMCA-Safe Ambient Score'}</span>
                </div>
                <p className="text-xs text-stone-300">{theme.musicName[locale]}</p>
              </div>

              <div className="rounded-2xl border border-white/12 bg-black/30 p-4">
                <label className="flex items-center gap-2 text-xs font-semibold text-amber-200 mb-2">
                  <Lock className="h-4 w-4" />
                  <span>
                    {locale === 'vi'
                      ? 'Mật mã mở quà (Tùy chọn, VD: 1402)'
                      : 'Secret Passcode (Optional, e.g. 1402)'}
                  </span>
                </label>
                <input
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={locale === 'vi' ? 'Để trống nếu mở tự do' : 'Leave blank for open access'}
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-stone-100 outline-none focus:border-amber-300"
                />
              </div>

              {/* Voice Letter Recording */}
              <VoiceRecorder
                value={voiceLetterUrl}
                onChange={setVoiceLetterUrl}
                locale={locale}
                label={
                  locale === 'vi'
                    ? 'Giọng nói thật đọc thư (Tùy chọn — Chạm cảm xúc sâu nhất)'
                    : 'Record Your Real Voice Letter (Optional — Most Emotional)'
                }
              />

              {/* Time Capsule Countdown Lock */}
              <div className="rounded-2xl border border-white/12 bg-black/30 p-4 space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                  <Clock className="h-4 w-4" />
                  <span>
                    {locale === 'vi'
                      ? 'Viên Nang Thời Gian — Hẹn giờ mở niêm phong (Tùy chọn)'
                      : 'Time Capsule — Schedule Unlock Date & Time (Optional)'}
                  </span>
                </label>
                <input
                  type="datetime-local"
                  value={unlockAt}
                  onChange={(e) => setUnlockAt(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-stone-100 outline-none focus:border-amber-300"
                />
              </div>
            </div>

            {/* Collaborative Group Contribution Toggle */}
            <label className="flex items-start gap-3 rounded-2xl border border-amber-200/25 bg-amber-200/8 p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={allowGroupContributions}
                onChange={(e) => setAllowGroupContributions(e.target.checked)}
                className="mt-1 accent-rose-400"
              />
              <div className="text-xs space-y-0.5">
                <div className="flex items-center gap-1.5 font-semibold text-amber-100">
                  <Users className="h-4 w-4 text-amber-200" />
                  <span>
                    {locale === 'vi'
                      ? 'Cho phép bạn bè / gia đình cùng góp thêm nhánh kỷ niệm (Group Gift)'
                      : 'Allow friends & family to contribute memory branches (Group Gift)'}
                  </span>
                </div>
                <p className="text-stone-400">
                  {locale === 'vi'
                    ? 'Tạo link mời /contribute để mọi người tự thêm ảnh & lời chúc vào chung một cây thời gian.'
                    : 'Generates an invite link so loved ones can add their own photos & notes to this story.'}
                </p>
              </div>
            </label>
          </div>
        )}

        {/* STEP 4: SUMMARY, PREVIEW & CHECKOUT */}
        {step === 4 && (
          <div className="glass-luxury rounded-[28px] p-6 sm:p-8 text-center space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-200/15 border border-amber-200/35 text-3xl">
              {theme.emoji}
            </div>
            <div>
              <h2 className="font-display text-3xl text-foil">{title}</h2>
              <p className="mt-1 text-sm text-stone-300">
                {recipientName} • {theme.name[locale]} • {scenes.length}{' '}
                {locale === 'vi' ? 'chương ảnh/video' : 'media chapters'}
              </p>
            </div>

            <div className="mx-auto max-w-md space-y-3 pt-2">
              <button
                type="button"
                onClick={handleOpenPreview}
                className="btn-gold w-full !min-h-[3.25rem] !text-base"
              >
                <Eye className="h-5 w-5" aria-hidden="true" />
                <span>{locale === 'vi' ? 'Xem trọn vẹn món quà' : 'Watch the full gift'}</span>
              </button>
              <p className="text-xs text-ink-muted">
                {locale === 'vi'
                  ? 'Xem miễn phí, không bị làm mờ. Hài lòng rồi mới gửi.'
                  : 'Free and unblurred. Send it only when you love it.'}
              </p>
              <button
                type="button"
                onClick={handleOpenCheckout}
                className="btn-seal w-full !min-h-[3.25rem] !text-base"
              >
                <Sparkles className="h-5 w-5" aria-hidden="true" />
                <span>
                  {locale === 'vi'
                    ? `Gửi cho ${recipientName.trim() || 'người ấy'}`
                    : `Send to ${recipientName.trim() || 'them'}`}
                </span>
              </button>
              <p className="text-xs text-ink-muted">
                {locale === 'vi'
                  ? `Từ ${formatMoney(PLANS.moment_30d.priceVnd, 'VND')}, trả một lần. Hoặc gửi thử miễn phí ${PLANS.free_draft.durationDays} ngày.`
                  : `From ${formatMoney(PLANS.moment_30d.priceUsd, 'USD')}, one-time. Or share a free ${PLANS.free_draft.durationDays}-day preview.`}
              </p>
            </div>
          </div>
        )}

        {/* Bottom Wizard Navigation */}
        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((prev) => Math.max(1, prev - 1) as 1 | 2 | 3 | 4)}
            className="rounded-full border border-white/15 px-5 py-2.5 text-xs font-medium text-stone-200 disabled:opacity-30 hover:bg-white/10 cursor-pointer disabled:cursor-not-allowed"
          >
            ← {t('studioBack')}
          </button>

          {step < 4 && (
            <button
              type="button"
              onClick={() => setStep((prev) => Math.min(4, prev + 1) as 1 | 2 | 3 | 4)}
              className="rounded-full bg-amber-200 px-6 py-2.5 text-xs font-semibold text-stone-950 hover:brightness-105 cursor-pointer"
            >
              {t('studioNext')} →
            </button>
          )}
        </div>
      </div>

      {showCheckout && savedGift && (
        <PaymentModal
          gift={savedGift}
          onClose={() => setShowCheckout(false)}
          onSuccess={(updated) => setSavedGift(updated)}
          onFreeShare={async () => {
            const shared = await giftRepository.publishFreeShare(savedGift);
            track('free_share', { slug: shared.slug });
            setSavedGift(shared);
            navigate(`/g/${shared.slug}`);
          }}
        />
      )}
    </div>
  );
};
