import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { I18nProvider } from '../src/i18n/I18nContext';
import { giftRepository } from '../src/services/giftRepository';
import { GiftRecord } from '../src/types/gift';

// Các engine nặng (three.js) không chạy được trong jsdom và không phải thứ ta kiểm.
vi.mock('../src/engine/WebGLBackdrop', () => ({ WebGLBackdrop: () => null }));
vi.mock('../src/engine/CelebrationCanvas', () => ({ CelebrationCanvas: () => null }));
vi.mock('../src/engine/ShakeBloomCanvas', () => ({ ShakeBloomCanvas: () => null }));
vi.mock('../src/engine/LiveCoPresenceOverlay', () => ({ LiveCoPresenceOverlay: () => null }));
vi.mock('../src/engine/StoryCurtain', () => ({ StoryCurtain: () => <div>curtain</div> }));

import { GiftViewerPage } from '../src/pages/GiftViewerPage';

function base(over: Partial<GiftRecord>): GiftRecord {
  return {
    id: `v-${Math.random().toString(36).slice(2, 8)}`,
    slug: `v-${Math.random().toString(36).slice(2, 8)}`,
    locale: 'vi',
    themeId: 'love',
    planTier: 'free_draft',
    title: 'Quà',
    recipientName: 'Lan',
    senderName: 'Minh',
    openingQuote: '',
    letterContent: 'Đoạn một.\nĐoạn hai.',
    musicTrackId: 'moonlight_rose',
    addons: [],
    scenes: [],
    status: 'draft',
    isPaid: false,
    viewCount: 0,
    storageBytes: 0,
    createdAt: new Date().toISOString(),
    reactions: [],
    ...over,
  };
}

function renderViewer(slug: string) {
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={[`/g/${slug}`]}>
        <Routes>
          <Route path="/g/:slug" element={<GiftViewerPage />} />
        </Routes>
      </MemoryRouter>
    </I18nProvider>
  );
}

describe('Trang xem quà: tiền thu ở lúc GỬI, không phải lúc ĐỌC', () => {
  it('chủ quà (chưa trả tiền) thấy nút "Gửi cho Lan"', async () => {
    const g = await giftRepository.saveGift(base({}));
    renderViewer(g.slug);
    expect(await screen.findByRole('button', { name: /Gửi cho Lan/ })).toBeInTheDocument();
  });

  it('người nhận một link gửi thử KHÔNG thấy lời mời trả tiền, kể cả nút mở khóa', async () => {
    // Quà do "người khác" tạo: lưu thẳng vào kho rồi xoá dấu sở hữu cục bộ.
    const g = await giftRepository.saveGift(base({ status: 'published', expiresAt: new Date(Date.now() + 86_400_000).toISOString() }));
    window.localStorage.removeItem('lg.owned.v1');
    expect((await giftRepository.getBySlug(g.slug))?.isOwner).toBe(false);

    renderViewer(g.slug);
    await screen.findByText('curtain');
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /Gửi cho|Mở khóa|Giữ lâu hơn/ })).not.toBeInTheDocument();
    });
    expect(screen.queryByText(/xem trước trọn vẹn của riêng bạn/i)).not.toBeInTheDocument();
  });

  it('người nhận mở link đã hết hạn thấy hướng dẫn nhắn người gửi, không phải nút thanh toán', async () => {
    const g = await giftRepository.saveGift(
      base({ status: 'published', expiresAt: new Date(Date.now() - 86_400_000).toISOString() })
    );
    window.localStorage.removeItem('lg.owned.v1');
    renderViewer(g.slug);
    expect(await screen.findByText(/hết hạn/i)).toBeInTheDocument();
    expect(screen.getByText(/Minh/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /gia hạn|thức tỉnh|mở lại/i })).not.toBeInTheDocument();
  });

  it('chủ quà mở link gửi thử còn hạn thấy "Giữ lâu hơn"', async () => {
    const g = await giftRepository.saveGift(
      base({ status: 'published', expiresAt: new Date(Date.now() + 86_400_000).toISOString() })
    );
    renderViewer(g.slug);
    expect(await screen.findByRole('button', { name: /Giữ lâu hơn/ })).toBeInTheDocument();
  });
});
