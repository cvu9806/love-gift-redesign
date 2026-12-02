import {
  AmbientEffectType,
  GiftVoucher,
  Locale,
  OpeningRitualType,
  SceneLayoutStyle,
  StoryScene,
  ThemeId,
} from '../types/gift';

export interface GuidedPromptAnswers {
  favoriteMoment: string;
  unspokenFeeling: string;
  promiseOrGift: string;
}

export interface AutoDirectedResult {
  openingRitual: OpeningRitualType;
  ambientEffect: AmbientEffectType;
  whisperLines: string[];
  letterContent: string;
  giftVoucher: GiftVoucher;
}

const DEFAULT_RITUAL_BY_THEME: Record<ThemeId, { ritual: OpeningRitualType; effect: AmbientEffectType }> = {
  love: { ritual: 'heartbeat_sync', effect: 'petals' },
  birthday: { ritual: 'blow_candle', effect: 'fireflies' },
  family: { ritual: 'wax_bloom', effect: 'petals' },
  gratitude: { ritual: 'wax_bloom', effect: 'fireflies' },
  graduation: { ritual: 'wax_bloom', effect: 'snow' },
  timeline: { ritual: 'heartbeat_sync', effect: 'petals' },
  globe: { ritual: 'wax_bloom', effect: 'fireflies' },
  starmap: { ritual: 'heartbeat_sync', effect: 'snow' },
  baby: { ritual: 'heartbeat_sync', effect: 'petals' },
  memorial: { ritual: 'wax_bloom', effect: 'fireflies' },
};

export function getRecommendedSensorySetup(themeId: ThemeId): {
  ritual: OpeningRitualType;
  effect: AmbientEffectType;
} {
  return DEFAULT_RITUAL_BY_THEME[themeId] ?? { ritual: 'wax_bloom', effect: 'petals' };
}

/**
 * Auto-Director: Automatically arranges uploaded scenes with varied cinematic layouts
 * and chronological sorting based on dateLabel when available.
 */
export function autoDirectScenes(scenes: StoryScene[]): StoryScene[] {
  const layoutCycle: SceneLayoutStyle[] = ['ken_burns', 'polaroid', 'coverflow', 'cinematic_wide'];
  const sorted = [...scenes].sort((a, b) => a.dateLabel.localeCompare(b.dateLabel));
  return sorted.map((sc, idx) => ({
    ...sc,
    sortOrder: idx,
    layoutStyle: layoutCycle[idx % layoutCycle.length],
    // Automatically make the penultimate or last photo a secret scratch reveal when >= 3 images
    isSecretScratch:
      sorted.length >= 3 && idx === sorted.length - 1 && sc.mediaType === 'image'
        ? true
        : Boolean(sc.isSecretScratch),
  }));
}

/**
 * Guided 3-Question Emotional Composer:
 * Turns 3 short heartfelt answers into Cinema Whisper lines, a complete letter,
 * and a surprise Golden Ticket Voucher in seconds.
 */
export function composeFromGuidedPrompts(params: {
  themeId: ThemeId;
  locale: Locale;
  recipientName: string;
  senderName: string;
  answers: GuidedPromptAnswers;
}): AutoDirectedResult {
  const { themeId, locale, recipientName, senderName, answers } = params;
  const setup = getRecommendedSensorySetup(themeId);

  const fav =
    answers.favoriteMoment.trim() ||
    (locale === 'vi'
      ? 'những khoảnh khắc bình yên nhất chúng ta từng đi qua'
      : 'every quiet, unforgettable moment we have shared');
  const unspoken =
    answers.unspokenFeeling.trim() ||
    (locale === 'vi'
      ? 'ngoài đời có thể ít nói, nhưng trong lòng luôn trân trọng bạn hơn tất cả'
      : 'I may not say it out loud enough, yet I cherish you more than words can hold');
  const promise =
    answers.promiseOrGift.trim() ||
    (locale === 'vi'
      ? '01 Chuyến đi trọn ngày bất cứ khi nào bạn muốn'
      : '01 Unforgettable Day Out — Whenever You Wish');

  const whisperLines =
    locale === 'vi'
      ? [
          `${recipientName} à, hãy hít thở thật chậm một chút nhé...`,
          `Có một ký ức luôn làm mình mỉm cười mỗi khi nhớ tới: ${fav}.`,
          `Và có một điều ngoài đời mình hay ngại nói thành lời...`,
          unspoken,
        ]
      : [
          `${recipientName}, take one slow breath before opening this...`,
          `One memory always stays brightest in my heart: ${fav}.`,
          `And there is something I rarely find the courage to say out loud...`,
          unspoken,
        ];

  const letterContent =
    locale === 'vi'
      ? `${recipientName} thương mến,\n\nMỗi khi nhìn lại ${fav}, mình lại thấy thật may mắn vì có bạn hiện diện trong cuộc đời này.\n\n${unspoken}.\n\nMón quà nhỏ này không thể gói hết tất cả tình cảm của mình, nhưng mong rằng bất cứ lúc nào bạn cần một điểm tựa, hãy mở lại không gian này để nhớ rằng bạn luôn được yêu thương rất nhiều.\n\nVà hãy nhớ nhận tấm vé đặc quyền nhỏ mình giấu ngay bên dưới nhé: ${promise}.`
      : `Dearest ${recipientName},\n\nWhenever I look back at ${fav}, I am reminded how lucky I am to walk through life with you.\n\n${unspoken}.\n\nThis little digital vault could never hold everything you mean to me, yet whenever you need warmth, open this again and remember how deeply you are loved.\n\nP.S. Don't forget to claim your hidden privilege ticket right below: ${promise}.`;

  const giftVoucher: GiftVoucher = {
    id: `vch-${Date.now()}`,
    title: promise,
    description:
      locale === 'vi'
        ? `Đặc quyền riêng dành cho ${recipientName} từ ${senderName} — Không có ngày hết hạn.`
        : `Exclusive privilege for ${recipientName} from ${senderName} — Never expires.`,
    code: `LG-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
  };

  return {
    openingRitual: setup.ritual,
    ambientEffect: setup.effect,
    whisperLines,
    letterContent,
    giftVoucher,
  };
}
