export type Locale = 'vi' | 'en';
export type Currency = 'VND' | 'USD';

export type ThemeId =
  | 'love'
  | 'birthday'
  | 'family'
  | 'gratitude'
  | 'graduation'
  | 'timeline'
  | 'globe'
  | 'starmap'
  | 'baby'
  | 'memorial';

export type PlanTierId = 'free_draft' | 'moment_30d' | 'memory_1y' | 'lifetime' | 'bespoke';

export type SceneLayoutStyle = 'ken_burns' | 'polaroid' | 'coverflow' | 'cinematic_wide';

export type AddonId = 'vanity_url' | 'passcode_lock' | 'voice_note';

export type GiftStatus = 'draft' | 'published' | 'expired';

export type PaymentProvider = 'payos' | 'lemonsqueezy' | 'sandbox';

export type OpeningRitualType = 'wax_bloom' | 'heartbeat_sync' | 'blow_candle';
export type AmbientEffectType = 'petals' | 'snow' | 'fireflies';

export interface GiftVoucher {
  id: string;
  title: string;
  description: string;
  code: string;
  redeemedAt?: string;
}

export interface PartnerVoucherBatch {
  id: string;
  shopName: string;
  planName: string;
  codes: { code: string; activated: boolean; slug?: string }[];
  createdAt: string;
}

export interface StarMapConfig {
  dateIso: string;
  locationName: string;
  lat: number;
  lng: number;
}

export interface MemorialCandle {
  id: string;
  lighterName: string;
  note: string;
  createdAt: string;
}

export interface StoryScene {
  id: string;
  sortOrder: number;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  layoutStyle: SceneLayoutStyle;
  chapterTitle: string;
  caption: string;
  dateLabel: string;
  sizeBytes?: number;
  isSecretScratch?: boolean;
  contributorName?: string;
  locationName?: string;
  lat?: number;
  lng?: number;
}

export interface GiftReaction {
  id: string;
  senderLabel: string;
  emotionEmoji: string;
  message: string;
  voiceReplyUrl?: string;
  createdAt: string;
}

export interface GiftRecord {
  id: string;
  slug: string;
  locale: Locale;
  themeId: ThemeId;
  planTier: PlanTierId;
  title: string;
  recipientName: string;
  senderName: string;
  openingQuote: string;
  letterContent: string;
  passcode?: string;
  /** Chế độ live: băm SHA-256 của mã khóa, không bao giờ lưu mã gốc. */
  passcodeHash?: string;
  unlockAt?: string;
  voiceLetterUrl?: string;
  allowGroupContributions?: boolean;
  openingRitual?: OpeningRitualType;
  ambientEffect?: AmbientEffectType;
  whisperLines?: string[];
  giftVoucher?: GiftVoucher;
  starMapConfig?: StarMapConfig;
  memorialCandles?: MemorialCandle[];
  partnerBrandName?: string;
  musicTrackId: string;
  addons: AddonId[];
  scenes: StoryScene[];
  status: GiftStatus;
  isPaid: boolean;
  viewCount: number;
  storageBytes: number;
  createdAt: string;
  publishedAt?: string;
  expiresAt?: string;
  graceUntil?: string;
  reactions: GiftReaction[];
  isDemo?: boolean;
  /** Chỉ phía client: người đang xem có phải chủ món quà không. */
  isOwner?: boolean;
}

export interface OrderRecord {
  id: string;
  giftId: string;
  orderCode: string;
  orderType: 'unlock' | 'extend';
  planTier: PlanTierId;
  addons: AddonId[];
  durationDays: number;
  currency: Currency;
  amount: number;
  provider: PaymentProvider;
  status: 'pending' | 'paid';
  createdAt: string;
  paidAt?: string;
}

export interface BespokeRequestRecord {
  id: string;
  locale: Locale;
  customerName: string;
  contactInfo: string;
  occasion: ThemeId;
  targetDate: string;
  budgetTier: string;
  currency: Currency;
  storyBrief: string;
  status: 'new' | 'contacting' | 'in_production' | 'delivered';
  createdAt: string;
}
