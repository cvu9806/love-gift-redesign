import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TRANSLATIONS } from '../src/i18n/translations';
import { calculateCheckoutTotal, formatMoney } from '../src/config/plans';
import { giftRepository, isGiftExpired } from '../src/services/giftRepository';
import { autoDirectScenes, composeFromGuidedPrompts } from '../src/lib/autoDirector';
import { computeLocalSiderealDegrees, computeStarMap } from '../src/lib/astronomy';
import { WebGLBackdrop } from '../src/engine/WebGLBackdrop';
import { HeartbeatRitual } from '../src/engine/HeartbeatRitual';
import { BlowCandleRitual } from '../src/engine/BlowCandleRitual';
import { CinemaWhisperOverlay } from '../src/engine/CinemaWhisperOverlay';
import { GoldenTicketVoucher } from '../src/engine/GoldenTicketVoucher';
import { MemoryGlobe3D } from '../src/engine/MemoryGlobe3D';
import { LiveCoPresenceOverlay } from '../src/engine/LiveCoPresenceOverlay';
import { MemorialCandleWall } from '../src/engine/MemorialCandleWall';
import App from '../src/App';

describe('Love Gift Core Business Logic, Sensory Rituals & Expansion', () => {
  it('has identical translation keys across VI and EN', () => {
    const viKeys = Object.keys(TRANSLATIONS.vi).sort();
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    expect(viKeys).toEqual(enKeys);
  });

  it('calculates checkout totals accurately in VND and USD with Order Bumps', () => {
    expect(calculateCheckoutTotal('memory_1y', ['vanity_url', 'passcode_lock'], 'VND')).toBe(
      99000 + 29000 + 19000
    );
    expect(calculateCheckoutTotal('memory_1y', ['vanity_url'], 'USD')).toBe(12.98);
    expect(calculateCheckoutTotal('forever_5y', ['vanity_url', 'passcode_lock'], 'VND')).toBe(
      249000
    );
    expect(calculateCheckoutTotal('memory_1y', [], 'VND', true)).toBe(49000);
    expect(formatMoney(99000, 'VND')).toContain('99.000');
    expect(formatMoney(9.99, 'USD')).toBe('$9.99');
  });

  it('saves, unlocks, extends, redeems voucher, and appends group branches', async () => {
    const draft = await giftRepository.saveGift({
      id: 'test-gift-1',
      slug: 'test-gift-1',
      locale: 'vi',
      themeId: 'love',
      planTier: 'free_draft',
      title: 'Test Story',
      recipientName: 'Lan',
      senderName: 'Minh',
      openingQuote: 'Forever',
      letterContent: 'Hello world',
      giftVoucher: {
        id: 'vch-1',
        title: '01 Trip to Da Lat',
        description: 'Anytime',
        code: 'DALAT1',
      },
      musicTrackId: 'moonlight_rose',
      addons: [],
      scenes: [],
      status: 'draft',
      isPaid: false,
      viewCount: 0,
      storageBytes: 0,
      createdAt: new Date().toISOString(),
      reactions: [],
    });
    expect(draft.isPaid).toBe(false);

    const { gift: unlocked, order } = await giftRepository.unlockOrExtendGift({
      giftId: 'test-gift-1',
      planTier: 'memory_1y',
      addons: ['vanity_url'],
      currency: 'VND',
      provider: 'payos',
      customSlug: 'minh-gui-lan',
    });

    expect(unlocked.isPaid).toBe(true);
    expect(unlocked.slug).toBe('minh-gui-lan');
    expect(isGiftExpired(unlocked)).toBe(false);
    expect(order.amount).toBe(128000);

    const redeemed = await giftRepository.redeemVoucher('test-gift-1');
    expect(redeemed?.giftVoucher?.redeemedAt).toBeTruthy();

    const withRx = await giftRepository.addReaction('test-gift-1', {
      senderLabel: 'Lan',
      emotionEmoji: '❤️',
      message: 'So touching!',
    });
    expect(withRx?.reactions).toHaveLength(1);

    const withBranch = await giftRepository.appendSceneToGift('minh-gui-lan', {
      mediaType: 'image',
      mediaUrl: 'data:image/png;base64,iVBORw0KGgo=',
      layoutStyle: 'ken_burns',
      chapterTitle: 'Year 2 Together',
      caption: 'Growing our memory tree',
      dateLabel: '12.2026',
      contributorName: 'Minh Thư',
    });
    expect(withBranch?.scenes).toHaveLength(1);
    expect(withBranch?.scenes[0].contributorName).toBe('Minh Thư');
  });

  it('auto-directs scenes and composes emotional scripts from 3 guided prompts', () => {
    const directed = autoDirectScenes([
      {
        id: 'b',
        sortOrder: 0,
        mediaType: 'image',
        mediaUrl: 'x',
        layoutStyle: 'ken_burns',
        chapterTitle: 'Later',
        caption: '',
        dateLabel: '2026-05',
      },
      {
        id: 'a',
        sortOrder: 1,
        mediaType: 'image',
        mediaUrl: 'y',
        layoutStyle: 'ken_burns',
        chapterTitle: 'Earlier',
        caption: '',
        dateLabel: '2024-01',
      },
      {
        id: 'c',
        sortOrder: 2,
        mediaType: 'image',
        mediaUrl: 'z',
        layoutStyle: 'ken_burns',
        chapterTitle: 'Latest',
        caption: '',
        dateLabel: '2026-12',
      },
    ]);
    expect(directed[0].id).toBe('a');
    expect(directed[2].isSecretScratch).toBe(true);

    const composed = composeFromGuidedPrompts({
      themeId: 'birthday',
      locale: 'vi',
      recipientName: 'Hân',
      senderName: 'Nam',
      answers: {
        favoriteMoment: 'chuyến đi biển Phú Quốc',
        unspokenFeeling: 'cảm ơn em luôn bên cạnh lúc anh khó khăn nhất',
        promiseOrGift: '01 Chuyến đi Nhật Bản mùa thu',
      },
    });
    expect(composed.openingRitual).toBe('blow_candle');
    expect(composed.whisperLines.length).toBeGreaterThanOrEqual(3);
    expect(composed.giftVoucher.title).toContain('Nhật Bản');
  });

  it('generates B2B2C partner voucher batches cleanly', async () => {
    const batch = await giftRepository.createPartnerBatch({
      shopName: 'Tiệm Hoa Nắng Mai',
      planName: 'Voucher Pack',
      quantity: 4,
    });
    expect(batch.codes).toHaveLength(4);
    expect(batch.shopName).toBe('Tiệm Hoa Nắng Mai');
  });

  it('renders sensory rituals and quiet finale overlays safely in jsdom', () => {
    const noop = vi.fn();
    render(<HeartbeatRitual locale="vi" accentHex="#f472b6" onComplete={noop} />);
    render(<BlowCandleRitual locale="en" onComplete={noop} />);
    render(<CinemaWhisperOverlay lines={['A quiet breath']} locale="en" onComplete={noop} />);
    render(
      <GoldenTicketVoucher
        voucher={{ id: 'v1', title: '01 Coffee Date', description: 'Anytime', code: 'CAFE1' }}
        recipientName="Emma"
        senderName="Liam"
        locale="en"
        onRedeem={async () => {}}
      />
    );
    expect(screen.getByText('01 Coffee Date')).toBeInTheDocument();
  });

  it('computes authentic astronomical star maps and lights memorial candles', async () => {
    const lst1 = computeLocalSiderealDegrees('2024-10-14T21:30:00Z', 2.3522);
    const lst2 = computeLocalSiderealDegrees('2025-04-14T21:30:00Z', 105.8542);
    expect(lst1).not.toBe(lst2);

    const map = computeStarMap({
      dateIso: '2024-10-14T21:30:00Z',
      locationName: 'Paris, FR',
      lat: 48.8566,
      lng: 2.3522,
    });
    expect(map.stars.length).toBeGreaterThan(50);
    expect(map.constellations.length).toBeGreaterThan(0);

    const lit = await giftRepository.lightMemorialCandle('demo-memorial', {
      lighterName: 'Người bạn cũ',
      note: 'Luôn nhớ về kỷ niệm đẹp',
    });
    expect(lit?.memorialCandles?.some((c) => c.lighterName === 'Người bạn cũ')).toBe(true);
  });

  it('renders Globe, Co-Presence, and Memorial Candle Wall safely in jsdom', async () => {
    const memorial = await giftRepository.getBySlug('demo-memorial');
    expect(memorial).toBeTruthy();

    render(<MemoryGlobe3D scenes={memorial!.scenes} activeIndex={0} onSelectIndex={vi.fn()} />);
    render(<LiveCoPresenceOverlay slug="demo-love" locale="vi" />);
    render(<MemorialCandleWall gift={memorial!} onGiftUpdated={vi.fn()} />);
    expect(screen.getByText(/Thắp Nến Tưởng Nhớ/i)).toBeInTheDocument();
  });

  it('renders WebGLBackdrop and App landing page safely without WebGL context', () => {
    const { container } = render(<WebGLBackdrop themeId="love" />);
    expect(container.firstChild).toBeTruthy();
    render(<App />);
    expect(screen.getAllByText(/Love Gift/i).length).toBeGreaterThan(0);
  });
});
