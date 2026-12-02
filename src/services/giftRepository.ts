import {
  AddonId,
  BespokeRequestRecord,
  Currency,
  GiftReaction,
  GiftRecord,
  OrderRecord,
  PartnerVoucherBatch,
  PaymentProvider,
  PlanTierId,
} from '../types/gift';
import { PLANS, calculateCheckoutTotal } from '../config/plans';
import { createDemoGifts } from '../themes/themeRegistry';
import { markOwned, isOwnedLocally } from '../lib/ownership';
import { isLiveMode } from './cloud/client';
import { cloudRepository } from './cloud/cloudRepository';

const DB_NAME = 'love_gift_sandbox_v7';
const DB_VERSION = 1;
const STORE_GIFTS = 'gifts';
const STORE_ORDERS = 'orders';
const STORE_BESPOKE = 'bespoke';
const STORE_PARTNERS = 'partners';

// Fallback in-memory store for environments without IndexedDB (e.g. jsdom tests)
const memoryStore = {
  gifts: new Map<string, GiftRecord>(),
  orders: new Map<string, OrderRecord>(),
  bespoke: new Map<string, BespokeRequestRecord>(),
  partners: new Map<string, PartnerVoucherBatch>(),
};

let seeded = false;

function hasIndexedDB(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_GIFTS)) {
        db.createObjectStore(STORE_GIFTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_ORDERS)) {
        db.createObjectStore(STORE_ORDERS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_BESPOKE)) {
        db.createObjectStore(STORE_BESPOKE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PARTNERS)) {
        db.createObjectStore(STORE_PARTNERS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  if (!hasIndexedDB()) {
    if (storeName === STORE_GIFTS) return Array.from(memoryStore.gifts.values()) as unknown as T[];
    if (storeName === STORE_ORDERS) return Array.from(memoryStore.orders.values()) as unknown as T[];
    if (storeName === STORE_PARTNERS) return Array.from(memoryStore.partners.values()) as unknown as T[];
    return Array.from(memoryStore.bespoke.values()) as unknown as T[];
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut<T extends { id: string }>(storeName: string, value: T): Promise<void> {
  if (!hasIndexedDB()) {
    if (storeName === STORE_GIFTS) memoryStore.gifts.set(value.id, value as unknown as GiftRecord);
    if (storeName === STORE_ORDERS) memoryStore.orders.set(value.id, value as unknown as OrderRecord);
    if (storeName === STORE_BESPOKE) memoryStore.bespoke.set(value.id, value as unknown as BespokeRequestRecord);
    if (storeName === STORE_PARTNERS) memoryStore.partners.set(value.id, value as unknown as PartnerVoucherBatch);
    return;
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function ensureSeeded(): Promise<void> {
  if (seeded) return;
  seeded = true;
  const existing = await idbGetAll<GiftRecord>(STORE_GIFTS);
  if (existing.length === 0) {
    const demos = createDemoGifts();
    for (const demo of demos) {
      await idbPut(STORE_GIFTS, demo);
    }
  }
}

export function slugify(input: string): string {
  const base = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 6);
  return base ? `${base}-${rand}` : `gift-${rand}`;
}

export function getDaysRemaining(gift: GiftRecord): number {
  if (!gift.expiresAt) return 0;
  const diff = new Date(gift.expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86400_000));
}

export function isGiftExpired(gift: GiftRecord): boolean {
  // Quà mẫu không bao giờ hết hạn. Quà gửi thử miễn phí CŨNG hết hạn (đó chính
  // là lý do để người gửi nâng cấp); bản nháp chưa gửi thì chưa có hạn.
  if (gift.isDemo) return false;
  if (!gift.expiresAt) return false;
  return Date.now() > new Date(gift.expiresAt).getTime();
}

const sandboxRepository = {
  async listGifts(includeDemos = true): Promise<GiftRecord[]> {
    await ensureSeeded();
    const all = await idbGetAll<GiftRecord>(STORE_GIFTS);
    const filtered = includeDemos ? all : all.filter((g) => !g.isDemo);
    return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getBySlug(slug: string): Promise<GiftRecord | null> {
    await ensureSeeded();
    const all = await idbGetAll<GiftRecord>(STORE_GIFTS);
    return all.find((g) => g.slug === slug || g.id === slug) ?? null;
  },

  async saveGift(gift: GiftRecord): Promise<GiftRecord> {
    await ensureSeeded();
    await idbPut(STORE_GIFTS, gift);
    return gift;
  },

  async unlockOrExtendGift(params: {
    giftId: string;
    planTier: PlanTierId;
    addons: AddonId[];
    currency: Currency;
    provider: PaymentProvider;
    customSlug?: string;
    isExtension?: boolean;
  }): Promise<{ gift: GiftRecord; order: OrderRecord }> {
    await ensureSeeded();
    const all = await idbGetAll<GiftRecord>(STORE_GIFTS);
    const gift = all.find((g) => g.id === params.giftId);
    if (!gift) throw new Error('GIFT_NOT_FOUND');

    const plan = PLANS[params.planTier];
    const now = Date.now();
    const baseExpiry =
      params.isExtension && gift.expiresAt && new Date(gift.expiresAt).getTime() > now
        ? new Date(gift.expiresAt).getTime()
        : now;
    const nextExpires = new Date(baseExpiry + plan.durationDays * 86400_000).toISOString();
    const nextGrace = new Date(baseExpiry + (plan.durationDays + 7) * 86400_000).toISOString();

    const mergedAddons = Array.from(new Set([...gift.addons, ...params.addons, ...plan.includesAddons]));
    const nextSlug =
      params.customSlug && mergedAddons.includes('vanity_url')
        ? params.customSlug
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/^-+|-+$/g, '') || gift.slug
        : gift.slug;

    const updatedGift: GiftRecord = {
      ...gift,
      slug: nextSlug,
      planTier: params.isExtension ? gift.planTier : params.planTier,
      addons: mergedAddons,
      status: 'published',
      isPaid: true,
      publishedAt: gift.publishedAt ?? new Date(now).toISOString(),
      expiresAt: nextExpires,
      graceUntil: nextGrace,
    };

    const amount = calculateCheckoutTotal(
      params.planTier,
      params.addons,
      params.currency,
      Boolean(params.isExtension)
    );

    const order: OrderRecord = {
      id: `ord-${Math.random().toString(36).slice(2, 10)}`,
      giftId: gift.id,
      orderCode: `LG${Math.floor(100000 + Math.random() * 900000)}`,
      orderType: params.isExtension ? 'extend' : 'unlock',
      planTier: params.planTier,
      addons: params.addons,
      durationDays: plan.durationDays,
      currency: params.currency,
      amount,
      provider: params.provider,
      status: 'paid',
      createdAt: new Date(now).toISOString(),
      paidAt: new Date(now).toISOString(),
    };

    await idbPut(STORE_GIFTS, updatedGift);
    await idbPut(STORE_ORDERS, order);

    return { gift: updatedGift, order };
  },

  async addReaction(giftId: string, reaction: Omit<GiftReaction, 'id' | 'createdAt'>): Promise<GiftRecord | null> {
    await ensureSeeded();
    const all = await idbGetAll<GiftRecord>(STORE_GIFTS);
    const gift = all.find((g) => g.id === giftId);
    if (!gift) return null;
    const updated: GiftRecord = {
      ...gift,
      reactions: [
        {
          ...reaction,
          id: `rx-${Math.random().toString(36).slice(2, 8)}`,
          createdAt: new Date().toISOString(),
        },
        ...gift.reactions,
      ],
    };
    await idbPut(STORE_GIFTS, updated);
    return updated;
  },

  async appendSceneToGift(
    slugOrId: string,
    sceneInput: Omit<GiftRecord['scenes'][number], 'id' | 'sortOrder'>
  ): Promise<GiftRecord | null> {
    await ensureSeeded();
    const all = await idbGetAll<GiftRecord>(STORE_GIFTS);
    const gift = all.find((g) => g.slug === slugOrId || g.id === slugOrId);
    if (!gift) return null;
    const nextScene = {
      ...sceneInput,
      id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sortOrder: gift.scenes.length,
    };
    const updated: GiftRecord = {
      ...gift,
      scenes: [...gift.scenes, nextScene],
      storageBytes: gift.storageBytes + (sceneInput.sizeBytes ?? 0),
    };
    await idbPut(STORE_GIFTS, updated);
    return updated;
  },

  async listOrders(): Promise<OrderRecord[]> {
    return (await idbGetAll<OrderRecord>(STORE_ORDERS)).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  async createBespokeRequest(
    input: Omit<BespokeRequestRecord, 'id' | 'status' | 'createdAt'>
  ): Promise<BespokeRequestRecord> {
    const record: BespokeRequestRecord = {
      ...input,
      id: `bsp-${Math.random().toString(36).slice(2, 8)}`,
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    await idbPut(STORE_BESPOKE, record);
    return record;
  },

  async listBespokeRequests(): Promise<BespokeRequestRecord[]> {
    return (await idbGetAll<BespokeRequestRecord>(STORE_BESPOKE)).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  async redeemVoucher(giftId: string): Promise<GiftRecord | null> {
    await ensureSeeded();
    const all = await idbGetAll<GiftRecord>(STORE_GIFTS);
    const gift = all.find((g) => g.id === giftId || g.slug === giftId);
    if (!gift || !gift.giftVoucher) return null;
    const updated: GiftRecord = {
      ...gift,
      giftVoucher: {
        ...gift.giftVoucher,
        redeemedAt: gift.giftVoucher.redeemedAt ?? new Date().toISOString(),
      },
    };
    await idbPut(STORE_GIFTS, updated);
    return updated;
  },

  async createPartnerBatch(params: {
    shopName: string;
    planName: string;
    quantity: number;
  }): Promise<PartnerVoucherBatch> {
    const prefix = params.shopName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 4) || 'SHOP';

    const codes = Array.from({ length: Math.min(50, Math.max(1, params.quantity)) }, () => ({
      code: `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      activated: false,
    }));

    const batch: PartnerVoucherBatch = {
      id: `ptn-${Date.now()}`,
      shopName: params.shopName.trim(),
      planName: params.planName,
      codes,
      createdAt: new Date().toISOString(),
    };
    await idbPut(STORE_PARTNERS, batch);
    return batch;
  },

  async listPartnerBatches(): Promise<PartnerVoucherBatch[]> {
    return (await idbGetAll<PartnerVoucherBatch>(STORE_PARTNERS)).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  async lightMemorialCandle(
    giftId: string,
    input: { lighterName: string; note: string }
  ): Promise<GiftRecord | null> {
    await ensureSeeded();
    const all = await idbGetAll<GiftRecord>(STORE_GIFTS);
    const gift = all.find((g) => g.id === giftId || g.slug === giftId);
    if (!gift) return null;
    const candle = {
      id: `cnd-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      lighterName: input.lighterName.trim() || 'A Loving Friend',
      note: input.note.trim(),
      createdAt: new Date().toISOString(),
    };
    const updated: GiftRecord = {
      ...gift,
      memorialCandles: [candle, ...(gift.memorialCandles ?? [])],
    };
    await idbPut(STORE_GIFTS, updated);
    return updated;
  },
};

/**
 * Cửa duy nhất mà giao diện dùng để lưu/đọc dữ liệu.
 *  - sandbox: IndexedDB trong trình duyệt (thử giao diện, link chỉ mở được trên máy này).
 *  - live: Supabase (link mở được trên mọi thiết bị, thanh toán thật).
 */
export const giftRepository = {
  async listGifts(includeDemos = true): Promise<GiftRecord[]> {
    return isLiveMode() ? cloudRepository.listGifts() : sandboxRepository.listGifts(includeDemos);
  },

  async getBySlug(slug: string): Promise<GiftRecord | null> {
    if (isLiveMode()) return cloudRepository.getBySlug(slug);
    const gift = await sandboxRepository.getBySlug(slug);
    return gift ? { ...gift, isOwner: !gift.isDemo && isOwnedLocally(gift.id) } : null;
  },

  async saveGift(gift: GiftRecord): Promise<GiftRecord> {
    if (isLiveMode()) return cloudRepository.saveGift(gift);
    markOwned(gift.id);
    const saved = await sandboxRepository.saveGift(gift);
    return { ...saved, isOwner: true };
  },

  /**
   * Gửi thử miễn phí: đặt hạn vài ngày để người gửi cho người nhận xem thử.
   * Máy chủ (live) tự kiểm giới hạn số ảnh/video; sandbox kiểm ở đây.
   */
  async publishFreeShare(gift: GiftRecord): Promise<GiftRecord> {
    if (isLiveMode()) {
      await cloudRepository.publishFreeShare(gift.id);
      const fresh = await cloudRepository.getBySlug(gift.slug);
      if (!fresh) throw new Error('GIFT_NOT_FOUND');
      return fresh;
    }
    const plan = PLANS.free_draft;
    if (gift.scenes.length > plan.maxImages + plan.maxVideos) throw new Error('FREE_LIMIT_SCENES');
    const now = Date.now();
    const next: GiftRecord = {
      ...gift,
      status: 'published',
      publishedAt: gift.publishedAt ?? new Date(now).toISOString(),
      expiresAt: gift.expiresAt ?? new Date(now + plan.durationDays * 86400_000).toISOString(),
      graceUntil: gift.graceUntil ?? new Date(now + (plan.durationDays + 7) * 86400_000).toISOString(),
    };
    await sandboxRepository.saveGift(next);
    return { ...next, isOwner: true };
  },

  unlockOrExtendGift: sandboxRepository.unlockOrExtendGift,

  async addReaction(
    giftId: string,
    reaction: Omit<GiftReaction, 'id' | 'createdAt'>,
    current?: GiftRecord
  ): Promise<GiftRecord | null> {
    return isLiveMode()
      ? cloudRepository.addReaction(giftId, reaction, current)
      : sandboxRepository.addReaction(giftId, reaction);
  },

  async appendSceneToGift(
    slugOrId: string,
    sceneInput: Omit<GiftRecord['scenes'][number], 'id' | 'sortOrder'>
  ): Promise<GiftRecord | null> {
    return isLiveMode()
      ? cloudRepository.appendSceneToGift(slugOrId, sceneInput)
      : sandboxRepository.appendSceneToGift(slugOrId, sceneInput);
  },

  async listOrders(): Promise<OrderRecord[]> {
    return isLiveMode() ? cloudRepository.listOrders() : sandboxRepository.listOrders();
  },

  async createBespokeRequest(
    input: Omit<BespokeRequestRecord, 'id' | 'status' | 'createdAt'>
  ): Promise<BespokeRequestRecord> {
    return isLiveMode()
      ? cloudRepository.createBespokeRequest(input)
      : sandboxRepository.createBespokeRequest(input);
  },

  // Chưa chạy ở chế độ live: vẫn dùng IndexedDB (xem docs/GO_LIVE.md, mục "Chưa làm").
  listBespokeRequests: sandboxRepository.listBespokeRequests,
  redeemVoucher: sandboxRepository.redeemVoucher,
  createPartnerBatch: sandboxRepository.createPartnerBatch,
  listPartnerBatches: sandboxRepository.listPartnerBatches,
  lightMemorialCandle: sandboxRepository.lightMemorialCandle,
};
