import React, { useEffect, useState } from 'react';
import { Check, Download, Gift, Sparkles, Store } from 'lucide-react';
import { PartnerVoucherBatch } from '../types/gift';
import { useI18n } from '../i18n/I18nContext';
import { giftRepository } from '../services/giftRepository';
import { downloadPrintableA6Card } from '../lib/printCardExporter';
import { buildShareUrl } from '../lib/publicUrl';
import { WebGLBackdrop } from '../engine/WebGLBackdrop';
import { formatMoney } from '../config/plans';

export const PartnerPortalPage: React.FC = () => {
  const { locale, currency } = useI18n();
  const [shopName, setShopName] = useState(
    locale === 'vi' ? 'Tiệm Hoa Nắng Mai' : 'Bloom & Co. Florist'
  );
  const [planName, setPlanName] = useState('Voucher Pack (20 codes)');
  const [quantity, setQuantity] = useState(5);
  const [batches, setBatches] = useState<PartnerVoucherBatch[]>([]);
  const [creating, setCreating] = useState(false);

  const loadBatches = async () => {
    setBatches(await giftRepository.listPartnerBatches());
  };

  useEffect(() => {
    void loadBatches();
  }, []);

  const handleGenerateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    setCreating(true);
    try {
      await giftRepository.createPartnerBatch({
        shopName: shopName.trim(),
        planName,
        quantity,
      });
      await loadBatches();
    } finally {
      setCreating(false);
    }
  };

  const partnerTiers = [
    {
      name: locale === 'vi' ? 'Gói Thử Nghiệm Shop Hoa / Bánh' : 'Boutique Starter Pack',
      price: currency === 'VND' ? 500000 : 25,
      unit: locale === 'vi' ? '/ 20 mã (25k/mã)' : '/ 20 codes ($1.25/code)',
      perks:
        locale === 'vi'
          ? [
              'Bán lẻ kèm bó hoa 69k–99k (Lãi 44k–74k/đơn)',
              'Xuất thiệp giấy A6 in QR mang tên & logo Shop',
              'Thời hạn lưu 90 ngày cho khách mua hoa',
            ]
          : [
              'Resell at $5–$9 per bouquet (high retail margin)',
              'Co-branded printable A6 QR keepsake cards',
              '90-day hosting per activated gift story',
            ],
    },
    {
      name: locale === 'vi' ? 'Gói Chuỗi Cửa Hàng (MRR)' : 'Retail Partner Monthly',
      price: currency === 'VND' ? 499000 : 29,
      unit: locale === 'vi' ? '/ tháng (30 mã sẵn)' : '/ month (30 codes)',
      perks:
        locale === 'vi'
          ? [
              'Vượt mức chỉ 18k/mã, tự động xuất QR 10 giây',
              'Màn hình chào "Món quà từ [Tên Shop]"',
              'Hỗ trợ in phôi thẻ NFC chạm mở 3D',
            ]
          : [
              'Extra codes at wholesale discount rate',
              'Co-branded opening curtain for your brand',
              'Ready for NFC Phygital tags & frames',
            ],
    },
    {
      name: locale === 'vi' ? 'Đối tác Studio Ảnh Cưới' : 'Wedding Studio Partner',
      price: currency === 'VND' ? 399000 : 19,
      unit: locale === 'vi' ? '/ cặp (hoặc Hoa hồng 30%)' : '/ couple (or 30% RevShare)',
      perks:
        locale === 'vi'
          ? [
              'Gộp vào gói chụp cưới làm Quà tặng VIP 3D',
              'Hỗ trợ Thiệp cưới 3D + Cây Thời Gian 5 năm',
              'Không tốn công vận hành hay thiết kế',
            ]
          : [
              'Bundle into photography packages as VIP perk',
              '5-year 3D Wedding Memory Tree hosting',
              'Zero design overhead for your studio',
            ],
    },
  ];

  return (
    <div className="relative min-h-[100dvh] pb-24">
      <WebGLBackdrop themeId="love" />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 space-y-12">
        {/* Hero */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/30 bg-amber-200/10 px-4 py-1 text-xs uppercase tracking-widest text-amber-200">
            <Store className="h-3.5 w-3.5" />
            <span>B2B2C Partner Program • Phygital QR & NFC</span>
          </span>
          <h1 className="font-display text-4xl sm:text-5xl text-foil font-semibold">
            {locale === 'vi'
              ? 'Đối Tác Tiệm Hoa, Bánh Kem & Studio'
              : 'Partner Portal for Florists, Bakeries & Studios'}
          </h1>
          <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
            {locale === 'vi'
              ? 'Biến mỗi bó hoa hay hộp quà thành trải nghiệm 3D điện ảnh mang tên thương hiệu của bạn. Tăng lợi nhuận 50k–100k/đơn mà không thay đổi nguyên liệu.'
              : 'Turn every bouquet or gift box into a co-branded 3D cinematic experience. Boost per-order profit with printable QR cards & NFC inserts.'}
          </p>
        </div>

        {/* 3 B2B2C Tiers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {partnerTiers.map((tier, idx) => (
            <div key={idx} className="glass-luxury rounded-[26px] p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-amber-50">{tier.name}</h2>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-bold text-foil">
                  {formatMoney(tier.price, currency)}
                </span>
                <span className="text-xs text-stone-400">{tier.unit}</span>
              </div>
              <ul className="space-y-2 text-xs text-stone-200">
                {tier.perks.map((perk, pIdx) => (
                  <li key={pIdx} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Interactive Co-branded Voucher Batch & Printable A6 Card Generator */}
        <div className="glass-luxury rounded-[28px] p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-foil flex items-center gap-2">
              <Gift className="h-6 w-6 text-rose-400" />
              <span>
                {locale === 'vi'
                  ? 'Tạo Lô Mã Co-Branded & Xuất Thiệp A6 In QR (Sandbox)'
                  : 'Generate Co-Branded Voucher Batch & A6 Printable QR Cards'}
              </span>
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-stone-300">
              {locale === 'vi'
                ? 'Thử nhập tên tiệm hoa/cửa hàng để xuất ngay mã kích hoạt và tải file thiệp A6 chuẩn 300 DPI.'
                : 'Enter your shop name to generate activation codes and download 300 DPI printable A6 cards.'}
            </p>
          </div>

          <form onSubmit={handleGenerateBatch} className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs text-stone-300 mb-1.5">
                {locale === 'vi' ? 'Tên Thương hiệu / Tiệm Hoa *' : 'Shop / Studio Name *'}
              </label>
              <input
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/35 px-4 py-2.5 text-sm text-stone-100 outline-none focus:border-amber-300"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs text-stone-300 mb-1.5">
                {locale === 'vi' ? 'Gói đối tác' : 'Partner Tier'}
              </label>
              <select
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-stone-900 px-3 py-2.5 text-sm text-stone-100 outline-none"
              >
                <option value="Voucher Pack (20 codes)">Voucher Pack</option>
                <option value="Retail Monthly (MRR)">Retail Monthly</option>
                <option value="Wedding Studio VIP">Wedding Studio</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs text-stone-300 mb-1.5">
                {locale === 'vi' ? 'Số lượng mã' : 'Quantity'}
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2.5 text-sm text-stone-100 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={creating}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-amber-200 to-rose-200 py-2.5 text-xs font-semibold text-stone-950 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{locale === 'vi' ? 'Tạo lô mã' : 'Generate'}</span>
              </button>
            </div>
          </form>

          {batches.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-white/10">
              {batches.map((batch) => (
                <div key={batch.id} className="rounded-2xl border border-white/12 bg-black/25 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-amber-100 text-sm">
                      {batch.shopName} • <span className="text-stone-400">{batch.planName}</span>
                    </span>
                    <span className="text-stone-400">
                      {batch.codes.length} {locale === 'vi' ? 'mã kích hoạt' : 'codes'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {batch.codes.map((c) => (
                      <div
                        key={c.code}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs"
                      >
                        <span className="font-mono font-semibold text-amber-200">{c.code}</span>
                        <button
                          type="button"
                          onClick={() =>
                            void downloadPrintableA6Card({
                              shopName: batch.shopName,
                              voucherCode: c.code,
                              targetUrl: buildShareUrl(
                                `/studio?partner=${encodeURIComponent(batch.shopName)}&code=${c.code}`
                              ),
                              locale,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-amber-200/20 hover:bg-amber-200/35 px-2.5 py-1 text-[11px] font-medium text-amber-100 cursor-pointer"
                        >
                          <Download className="h-3 w-3" />
                          <span>{locale === 'vi' ? 'Thiệp A6 QR' : 'A6 QR Card'}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
