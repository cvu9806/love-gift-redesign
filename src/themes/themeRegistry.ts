import { GiftRecord, Locale, ThemeId } from '../types/gift';

export interface ThemeConfig {
  id: ThemeId;
  name: Record<Locale, string>;
  subtitle: Record<Locale, string>;
  emoji: string;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  bgGradient: string;
  particleShape: 'heart' | 'lantern' | 'silk' | 'lotus' | 'galaxy' | 'stream';
  defaultMusicId: string;
  musicName: Record<Locale, string>;
  letterPrompts: Record<Locale, { label: string; text: string }[]>;
}

function makeEditorialSvgDataUri(
  title: string,
  subtitle: string,
  c1: string,
  c2: string,
  accent: string,
  symbol: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="42%" r="52%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.42"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="800" fill="url(#bg)"/>
    <rect width="1200" height="800" fill="url(#glow)"/>
    <rect x="44" y="44" width="1112" height="712" rx="28" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.5"/>
    <circle cx="600" cy="300" r="140" fill="none" stroke="${accent}" stroke-opacity="0.28" stroke-width="1"/>
    <circle cx="600" cy="300" r="102" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.2"/>
    <text x="600" y="325" text-anchor="middle" font-size="82" fill="${accent}" opacity="0.92">${symbol}</text>
    <text x="600" y="520" text-anchor="middle" font-family="Georgia, serif" font-size="52" fill="#fff8ef" letter-spacing="2">${title}</text>
    <text x="600" y="575" text-anchor="middle" font-family="sans-serif" font-size="22" fill="${accent}" letter-spacing="4" opacity="0.9">${subtitle}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  love: {
    id: 'love',
    name: { vi: 'Tình Yêu & Kỷ Niệm', en: 'Love & Anniversary' },
    subtitle: { vi: 'Ngân hà trái tim ánh hồng & dấu sáp đỏ nhung', en: 'Starlight heart particles & velvet crimson wax seal' },
    emoji: '🌹',
    primaryHex: '#f472b6',
    secondaryHex: '#f6d3a0',
    accentHex: '#fb7185',
    bgGradient: 'from-[#1a0b16] via-[#120814] to-[#09070d]',
    particleShape: 'heart',
    defaultMusicId: 'moonlight_rose',
    musicName: { vi: 'Moonlight Rose (Piano Ambient)', en: 'Moonlight Rose (Piano Ambient)' },
    letterPrompts: {
      vi: [
        {
          label: 'Lãng mạn sâu lắng',
          text: 'Cảm ơn em vì đã bước vào cuộc đời anh và biến những ngày bình thường nhất trở thành ký ức rực rỡ nhất. Dù mai này thế giới có đổi thay, anh vẫn luôn muốn nắm tay em đi qua thật nhiều mùa kỷ niệm nữa.',
        },
        {
          label: 'Yêu xa ấm áp',
          text: 'Khoảng cách địa lý chỉ đo bằng cây số, chưa bao giờ đo được nỗi nhớ anh dành cho em. Mong món quà nhỏ này sẽ ôm em thật chặt trong những ngày chúng ta chưa kịp ở cạnh nhau.',
        },
      ],
      en: [
        {
          label: 'Timeless Romance',
          text: 'Thank you for turning ordinary days into my favorite chapters. No matter how many seasons pass, my favorite place in the universe will always be right beside you.',
        },
        {
          label: 'Long Distance',
          text: 'Miles may sit between us tonight, yet every heartbeat reminds me how close you truly are. Open this whenever you miss me — I am always right here.',
        },
      ],
    },
  },
  birthday: {
    id: 'birthday',
    name: { vi: 'Sinh Nhật Rực Rỡ', en: 'Golden Birthday' },
    subtitle: { vi: 'Đèn lồng ước nguyện & pháo hoa vàng champagne', en: 'Floating wish lanterns & champagne gold sparkles' },
    emoji: '✨',
    primaryHex: '#fbbf24',
    secondaryHex: '#f472b6',
    accentHex: '#fcd34d',
    bgGradient: 'from-[#1b1409] via-[#120d0c] to-[#09080d]',
    particleShape: 'lantern',
    defaultMusicId: 'golden_wish',
    musicName: { vi: 'Golden Wish (Music Box)', en: 'Golden Wish (Music Box)' },
    letterPrompts: {
      vi: [
        {
          label: 'Chúc tuổi mới rực rỡ',
          text: 'Chúc mừng sinh nhật người tuyệt vời nhất! Mong tuổi mới mang đến cho bạn thật nhiều sức khỏe, những chuyến đi đáng nhớ và mọi ước mơ ấp ủ đều nở hoa thật đẹp.',
        },
        {
          label: 'Dành cho bạn thân',
          text: 'Thêm một tuổi mới rồi nhé! Cảm ơn vì đã luôn đồng hành, lắng nghe và cùng nhau tạo nên hàng nghìn khoảnh khắc cười ra nước mắt. Chúc tuổi mới luôn rực rỡ theo cách riêng của bạn!',
        },
      ],
      en: [
        {
          label: 'Radiant New Chapter',
          text: 'Happy Birthday! May this new year bring you quiet mornings, fearless adventures, and every single dream you have been carrying in your heart.',
        },
        {
          label: 'For a Best Friend',
          text: 'Another trip around the sun together! Thank you for every late-night laugh and honest conversation. Here is to your brightest year yet.',
        },
      ],
    },
  },
  family: {
    id: 'family',
    name: { vi: 'Gia Đình & Người Thân', en: 'Family & Home' },
    subtitle: { vi: 'Ánh lụa hổ phách ấm áp & hồi ức sum vầy', en: 'Warm amber silk light & cherished family warmth' },
    emoji: '🏡',
    primaryHex: '#f59e0b',
    secondaryHex: '#fde68a',
    accentHex: '#fb923c',
    bgGradient: 'from-[#1c120a] via-[#130d09] to-[#09080d]',
    particleShape: 'silk',
    defaultMusicId: 'warm_hearth',
    musicName: { vi: 'Warm Hearth (Acoustic Pad)', en: 'Warm Hearth (Acoustic Pad)' },
    letterPrompts: {
      vi: [
        {
          label: 'Gửi Bố Mẹ',
          text: 'Con ít khi nói lời yêu thương trực tiếp, nhưng con luôn biết ơn từng bữa cơm, từng lời dặn dò và sự hy sinh thầm lặng của Bố Mẹ. Mong Bố Mẹ luôn mạnh khỏe và bình an bên con cháu.',
        },
      ],
      en: [
        {
          label: 'For Mom & Dad',
          text: 'I may not say it out loud enough, but thank you for every quiet sacrifice, every warm meal, and for always being my safest harbor. Wishing you endless health and peace.',
        },
      ],
    },
  },
  gratitude: {
    id: 'gratitude',
    name: { vi: 'Tri Ân & Biết Ơn', en: 'Gratitude & Honor' },
    subtitle: { vi: 'Cực quang ngọc lục bảo & ánh sáng sen thanh tao', en: 'Emerald aurora light & serene golden lotus glow' },
    emoji: '🌿',
    primaryHex: '#34d399',
    secondaryHex: '#f6d3a0',
    accentHex: '#6ee7b7',
    bgGradient: 'from-[#071a16] via-[#091314] to-[#09080d]',
    particleShape: 'lotus',
    defaultMusicId: 'emerald_serene',
    musicName: { vi: 'Emerald Serene (Harp & Chime)', en: 'Emerald Serene (Harp & Chime)' },
    letterPrompts: {
      vi: [
        {
          label: 'Tri ân Thầy Cô / Mentor',
          text: 'Cảm ơn Thầy/Cô đã không chỉ truyền đạt tri thức mà còn thắp lên ngọn lửa đam mê và niềm tin trên hành trình trưởng thành của chúng em. Mãi khắc ghi công ơn dẫn dắt này.',
        },
      ],
      en: [
        {
          label: 'Mentor & Teacher',
          text: 'Thank you for believing in our potential long before we could see it ourselves. Your guidance, patience, and kindness will stay with us forever.',
        },
      ],
    },
  },
  graduation: {
    id: 'graduation',
    name: { vi: 'Tốt Nghiệp & Thanh Xuân', en: 'Graduation & Youth' },
    subtitle: { vi: 'Thiên hà sao băng xanh lam & tia sáng khởi đầu', en: 'Sapphire nebula galaxy & rising starlight sparks' },
    emoji: '🎓',
    primaryHex: '#60a5fa',
    secondaryHex: '#c084fc',
    accentHex: '#93c5fd',
    bgGradient: 'from-[#0a1226] via-[#0c0d1c] to-[#09080d]',
    particleShape: 'galaxy',
    defaultMusicId: 'starlight_horizon',
    musicName: { vi: 'Starlight Horizon (Cinematic Synth)', en: 'Starlight Horizon (Cinematic Synth)' },
    letterPrompts: {
      vi: [
        {
          label: 'Kỷ yếu thanh xuân',
          text: 'Chúng ta đã cùng nhau đi qua những năm tháng rực rỡ nhất của tuổi trẻ. Chúc mừng lễ tốt nghiệp — mong mỗi người đều bay thật cao nhưng đừng bao giờ quên nơi chúng ta đã bắt đầu!',
        },
      ],
      en: [
        {
          label: 'Class of Memories',
          text: 'We made it! Thank you for the late-night study sessions, endless laughter, and unforgettable memories. Fly high into your next chapter — we will always cheer for you.',
        },
      ],
    },
  },
  timeline: {
    id: 'timeline',
    name: { vi: 'Cây Thời Gian 3D', en: 'Chronological Memory Tree' },
    subtitle: {
      vi: 'Dòng chảy tự cuộn trôi như video từ Quá khứ tới Hiện tại (Active Theory Style)',
      en: 'Continuous auto-drifting 3D memory stream from Past to Present',
    },
    emoji: '⏳',
    primaryHex: '#f472b6',
    secondaryHex: '#38bdf8',
    accentHex: '#f6d3a0',
    bgGradient: 'from-[#100a1c] via-[#0c0d1a] to-[#08070d]',
    particleShape: 'stream',
    defaultMusicId: 'starlight_horizon',
    musicName: { vi: 'Chronos Drift (Cinematic Ambient)', en: 'Chronos Drift (Cinematic Ambient)' },
    letterPrompts: {
      vi: [
        {
          label: 'Nhìn lại hành trình',
          text: 'Nhìn lại từng cột mốc từ những ngày đầu tiên cho đến hôm nay, mỗi bức ảnh đều là một mảnh ghép không thể thay thế. Cảm ơn vì đã đi cùng nhau suốt chặng đường này — và còn thật nhiều năm tháng phía trước đang chờ chúng ta!',
        },
      ],
      en: [
        {
          label: 'Looking Back Together',
          text: 'Scrolling back through every chapter from our earliest days to this very moment reminds me how rare and precious our journey truly is. Thank you for walking every mile beside me.',
        },
      ],
    },
  },
  globe: {
    id: 'globe',
    name: { vi: 'Quả Địa Cầu Ký Ức 3D', en: '3D Love Globe Map' },
    subtitle: {
      vi: 'Ghim ảnh kỷ niệm lên địa cầu 3D & đường cung ánh sáng nối các thành phố yêu thương',
      en: 'Pin your memories across a glowing 3D globe connected by arcs of light',
    },
    emoji: '🌍',
    primaryHex: '#38bdf8',
    secondaryHex: '#f472b6',
    accentHex: '#f6d3a0',
    bgGradient: 'from-[#071528] via-[#0c0d1f] to-[#08070d]',
    particleShape: 'galaxy',
    defaultMusicId: 'starlight_horizon',
    musicName: { vi: 'Across The Miles (Ambient)', en: 'Across The Miles (Ambient)' },
    letterPrompts: {
      vi: [
        {
          label: 'Yêu xa & Những chuyến đi',
          text: 'Dù bản đồ có chia chúng ta thành bao nhiêu múi giờ hay nghìn cây số, trái tim anh vẫn luôn tìm thấy tọa độ của em. Cảm ơn vì từng dấu chân mình đã đi cùng nhau!',
        },
      ],
      en: [
        {
          label: 'Across Every Mile',
          text: 'No matter how many miles or time zones separate our pins on the map, every arc of light always leads straight back to you.',
        },
      ],
    },
  },
  starmap: {
    id: 'starmap',
    name: { vi: 'Bầu Trời Sao Định Mệnh', en: 'Night Sky Star Map' },
    subtitle: {
      vi: 'Tái hiện chính xác chòm sao đúng đêm kỷ niệm & xuất Tranh Bầu Trời Sao HD in khung',
      en: 'Exact astronomical star alignment of your special night + HD printable poster',
    },
    emoji: '🌌',
    primaryHex: '#818cf8',
    secondaryHex: '#f6d3a0',
    accentHex: '#c4b5fd',
    bgGradient: 'from-[#070a1f] via-[#0d0c24] to-[#07070f]',
    particleShape: 'galaxy',
    defaultMusicId: 'moonlight_rose',
    musicName: { vi: 'Written In The Stars (Piano)', en: 'Written In The Stars (Piano)' },
    letterPrompts: {
      vi: [
        {
          label: 'Đêm định mệnh',
          text: 'Bầu trời sao đêm hôm ấy sẽ không bao giờ lặp lại lần thứ hai trong vũ trụ — cũng giống như khoảnh khắc chúng ta gặp nhau và thay đổi cuộc đời nhau mãi mãi.',
        },
      ],
      en: [
        {
          label: 'The Night The Stars Aligned',
          text: 'The exact sky above us that night will never repeat in eternity — just like the moment our worlds met and changed forever.',
        },
      ],
    },
  },
  baby: {
    id: 'baby',
    name: { vi: 'Ký Ức Đầu Đời Cho Con', en: "Baby's First Legacy" },
    subtitle: {
      vi: 'Lưu ảnh siêu âm, bước chân đầu đời & khóa Viên Nang Thời Gian tặng con năm 18 tuổi',
      en: 'Preserve first ultrasound, steps & lock a time capsule for their 18th birthday',
    },
    emoji: '👶',
    primaryHex: '#f9a8d4',
    secondaryHex: '#fde68a',
    accentHex: '#fbcfe8',
    bgGradient: 'from-[#1f121b] via-[#171019] to-[#0b080f]',
    particleShape: 'heart',
    defaultMusicId: 'warm_hearth',
    musicName: { vi: 'Lullaby Starlight (Music Box)', en: 'Lullaby Starlight (Music Box)' },
    letterPrompts: {
      vi: [
        {
          label: 'Gửi con yêu năm 18 tuổi',
          text: 'Con yêu của Bố Mẹ, khi con mở hộp ký ức này có lẽ con đã lớn hơn Bố Mẹ lúc này rồi. Cảm ơn con vì đã chọn đến với gia đình nhỏ của chúng ta và làm thế giới của Bố Mẹ rực rỡ hơn bao giờ hết.',
        },
      ],
      en: [
        {
          label: 'For Your 18th Birthday',
          text: 'Dearest little one, by the time you open this capsule you will have grown so tall. Thank you for choosing us and filling every single day with wonder.',
        },
      ],
    },
  },
  memorial: {
    id: 'memorial',
    name: { vi: 'Không Gian Tưởng Nhớ', en: 'Memorial Candle Sanctuary' },
    subtitle: {
      vi: 'Nơi tĩnh lặng lưu giữ hình ảnh, giọng nói & thắp những ngọn nến tưởng nhớ ấm áp',
      en: 'A serene sanctuary to honor a loved one or pet & light eternal memorial candles',
    },
    emoji: '🕯️',
    primaryHex: '#fbbf24',
    secondaryHex: '#e2e8f0',
    accentHex: '#fde68a',
    bgGradient: 'from-[#121116] via-[#0e0e14] to-[#07070a]',
    particleShape: 'lantern',
    defaultMusicId: 'emerald_serene',
    musicName: { vi: 'Eternal Peace (Soft Strings)', en: 'Eternal Peace (Soft Strings)' },
    letterPrompts: {
      vi: [
        {
          label: 'Lời tưởng nhớ bình yên',
          text: 'Dù thời gian có trôi qua bao lâu, nụ cười, giọng nói và tình thương yêu ấm áp vẫn luôn sống mãi trong tim tất cả chúng ta. Cầu mong sự bình yên vĩnh hằng.',
        },
      ],
      en: [
        {
          label: 'In Loving Memory',
          text: 'Though you are no longer beside us in sight, your warmth, voice, and love remain forever woven into our lives. Forever missed, never forgotten.',
        },
      ],
    },
  },
};

export const CITY_PRESETS = [
  { name: 'Hà Nội, VN', lat: 21.0285, lng: 105.8542 },
  { name: 'TP. Hồ Chí Minh, VN', lat: 10.8231, lng: 106.6297 },
  { name: 'Đà Lạt, VN', lat: 11.9404, lng: 108.4583 },
  { name: 'Đà Nẵng, VN', lat: 16.0544, lng: 108.2022 },
  { name: 'Phú Quốc, VN', lat: 10.2899, lng: 103.984 },
  { name: 'Tokyo, JP', lat: 35.6762, lng: 139.6503 },
  { name: 'Seoul, KR', lat: 37.5665, lng: 126.978 },
  { name: 'Singapore, SG', lat: 1.3521, lng: 103.8198 },
  { name: 'Paris, FR', lat: 48.8566, lng: 2.3522 },
  { name: 'London, UK', lat: 51.5072, lng: -0.1276 },
  { name: 'New York, US', lat: 40.7128, lng: -74.006 },
  { name: 'Melbourne, AU', lat: -37.8136, lng: 144.9631 },
];

export const THEME_LIST: ThemeConfig[] = Object.values(THEMES);

export function createDemoGifts(): GiftRecord[] {
  const now = new Date().toISOString();
  const nextYear = new Date(Date.now() + 365 * 86400_000).toISOString();

  return [
    {
      id: 'demo-love',
      slug: 'demo-love',
      locale: 'vi',
      themeId: 'love',
      planTier: 'memory_1y',
      title: '365 Ngày Dưới Một Bầu Trời',
      recipientName: 'Minh Anh',
      senderName: 'Hoàng Nam',
      openingQuote: 'Mỗi bức ảnh là một nhịp tim anh muốn giữ mãi.',
      letterContent:
        'Minh Anh thương mến,\n\nTròn một năm kể từ buổi chiều mưa đầu tiên chúng ta ngồi cạnh nhau ở quán nhỏ góc phố. Anh làm món quà nhỏ này để gói ghém lại nụ cười, ánh mắt và những chuyến đi tuyệt đẹp nhất của hai đứa.\n\nCảm ơn em đã luôn dịu dàng, kiên nhẫn và là nhà của anh. Chúc mừng kỷ niệm 1 năm của chúng ta!',
      openingRitual: 'heartbeat_sync',
      ambientEffect: 'petals',
      whisperLines: [
        'Minh Anh à, hãy dừng lại một nhịp thở cùng anh nhé...',
        '365 ngày qua đi thật nhanh, nhưng từng ánh mắt của em anh chưa từng quên.',
        'Có một điều ngoài đời anh hay ngại nói thành lời...',
        'Cảm ơn em vì đã trở thành bình yên lớn nhất trong cuộc đời anh.',
      ],
      giftVoucher: {
        id: 'vch-demo-love',
        title: '01 Chuyến đi Đà Lạt 2 Ngày 1 Đêm',
        description: 'Đặc quyền riêng của Minh Anh — Chọn bất kỳ cuối tuần nào em thích, anh lo trọn gói!',
        code: 'DALAT-365',
      },
      musicTrackId: 'moonlight_rose',
      addons: ['vanity_url'],
      status: 'published',
      isPaid: true,
      viewCount: 128,
      storageBytes: 1_850_000,
      createdAt: now,
      publishedAt: now,
      expiresAt: nextYear,
      reactions: [
        {
          id: 'r-1',
          senderLabel: 'Minh Anh',
          emotionEmoji: '🥹',
          message: 'Em xem mà rưng rưng luôn, cảm ơn anh nhiều lắm!',
          createdAt: now,
        },
      ],
      isDemo: true,
      scenes: [
        {
          id: 'dl-1',
          sortOrder: 0,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('First Encounter', 'CHAPTER 01 • OCTOBER', '#2d0f22', '#120814', '#f6d3a0', '✦'),
          layoutStyle: 'ken_burns',
          chapterTitle: 'Chương I — Lần đầu chạm mắt',
          caption: 'Buổi chiều mưa nhỏ hôm ấy, anh không ngờ một lời chào lại mở ra cả bầu trời thương nhớ.',
          dateLabel: '14.10.2025',
        },
        {
          id: 'dl-2',
          sortOrder: 1,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Midnight Roadtrip', 'CHAPTER 02 • DA LAT', '#1f102b', '#0d0917', '#f472b6', '♡'),
          layoutStyle: 'polaroid',
          chapterTitle: 'Chương II — Chuyến đi trong sương',
          caption: 'Hai ly cacao nóng giữa trời 15 độ và tiếng cười vang suốt con dốc thông.',
          dateLabel: '22.02.2026',
        },
        {
          id: 'dl-3',
          sortOrder: 2,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Starlit Balcony', 'CHAPTER 03 • SUMMER NIGHT', '#241028', '#0f0815', '#c084fc', '★'),
          layoutStyle: 'coverflow',
          chapterTitle: 'Chương III — Đêm ngắm sao trời',
          caption: 'Những câu chuyện không hồi kết và lời hứa đi cùng nhau qua mọi mùa mưa nắng.',
          dateLabel: '18.06.2026',
        },
        {
          id: 'dl-4',
          sortOrder: 3,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Always & Forever', 'CHAPTER 04 • OUR PROMISE', '#2a121c', '#10080e', '#fda4af', '✧'),
          layoutStyle: 'cinematic_wide',
          chapterTitle: 'Chương IV — Lời hứa bí mật phía trước',
          caption: 'Lau nhẹ lớp nhũ vàng trên màn hình để mở khóa khoảnh khắc bí mật cuối cùng trước khi đọc thư nhé!',
          dateLabel: '14.10.2026',
          isSecretScratch: true,
        },
      ],
    },
    {
      id: 'demo-birthday',
      slug: 'demo-birthday',
      locale: 'en',
      themeId: 'birthday',
      planTier: 'memory_1y',
      title: 'Twenty-Five & Golden',
      recipientName: 'Sophia',
      senderName: 'Liam',
      openingQuote: 'Make a wish — the whole universe is celebrating you tonight.',
      letterContent:
        'Dearest Sophia,\n\nHappy 25th Birthday! Watching you chase your dreams with such warmth and grace is my greatest joy. I gathered our favorite moments here so you can always remember how deeply loved you are.\n\nHere is to your most radiant chapter yet!',
      openingRitual: 'blow_candle',
      ambientEffect: 'fireflies',
      whisperLines: [
        'Close your eyes for a moment, Sophia...',
        'Every wish you blew into the starlight tonight is already on its way to you.',
        'Thank you for bringing warmth into every single room you enter.',
      ],
      giftVoucher: {
        id: 'vch-demo-bday',
        title: '01 Candlelight Dinner Anywhere You Choose',
        description: 'Redeemable anytime this year — zero dishes, 100% celebration.',
        code: 'WISH-25',
      },
      musicTrackId: 'golden_wish',
      addons: [],
      status: 'published',
      isPaid: true,
      viewCount: 84,
      storageBytes: 1_200_000,
      createdAt: now,
      publishedAt: now,
      expiresAt: nextYear,
      reactions: [],
      isDemo: true,
      scenes: [
        {
          id: 'db-1',
          sortOrder: 0,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Golden Hour', 'CHAPTER 01 • SUNSET', '#2b1e0a', '#120d0a', '#fcd34d', '☀'),
          layoutStyle: 'ken_burns',
          chapterTitle: 'Chapter I — Your Light',
          caption: 'Every room gets warmer the second you walk in with that smile.',
          dateLabel: 'SPRING 2026',
        },
        {
          id: 'db-2',
          sortOrder: 1,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Make A Wish', 'CHAPTER 02 • CELEBRATION', '#27151a', '#0f0a0e', '#fbbf24', '★'),
          layoutStyle: 'coverflow',
          chapterTitle: 'Chapter II — Wishes Take Flight',
          caption: 'May every candle you blow out tonight turn into a memory tomorrow.',
          dateLabel: 'TODAY',
        },
      ],
    },
    {
      id: 'demo-family',
      slug: 'demo-family',
      locale: 'vi',
      themeId: 'family',
      planTier: 'forever_5y',
      title: 'Cảm Ơn Mẹ — Ngọn Đèn Của Nhà',
      recipientName: 'Mẹ Yêu',
      senderName: 'Con Gái Nhỏ',
      openingQuote: 'Đi khắp thế gian không nơi nào ấm bằng vòng tay Mẹ.',
      letterContent:
        'Mẹ yêu của con,\n\nCon biết mình hiếm khi nói lời ngọt ngào, nhưng từng bữa cơm nóng, từng cuộc gọi hỏi thăm mỗi tối đều là điểm tựa lớn nhất của con. Chúc Mẹ luôn mạnh khỏe, an vui và cười thật nhiều nhé!',
      musicTrackId: 'warm_hearth',
      addons: ['vanity_url'],
      status: 'published',
      isPaid: true,
      viewCount: 61,
      storageBytes: 980_000,
      createdAt: now,
      publishedAt: now,
      expiresAt: nextYear,
      reactions: [],
      isDemo: true,
      scenes: [
        {
          id: 'df-1',
          sortOrder: 0,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Home Is You', 'CHAPTER 01 • WARMTH', '#2b180b', '#120c08', '#fb923c', '❦'),
          layoutStyle: 'polaroid',
          chapterTitle: 'Chương I — Bữa cơm nhà',
          caption: 'Hương vị bình yên nhất cuộc đời luôn là mâm cơm Mẹ nấu.',
          dateLabel: 'KÝ ỨC GIA ĐÌNH',
        },
        {
          id: 'df-2',
          sortOrder: 1,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Endless Gratitude', 'CHAPTER 02 • ALWAYS', '#24170c', '#0e0a08', '#fde68a', '✦'),
          layoutStyle: 'ken_burns',
          chapterTitle: 'Chương II — Bình an bên nhau',
          caption: 'Chỉ mong thời gian trôi thật chậm để con được đi du lịch cùng Bố Mẹ thật nhiều.',
          dateLabel: '2026',
        },
      ],
    },
    {
      id: 'demo-gratitude',
      slug: 'demo-gratitude',
      locale: 'vi',
      themeId: 'gratitude',
      planTier: 'memory_1y',
      title: 'Lời Tri Ân Gửi Người Dẫn Đường',
      recipientName: 'Thầy Minh Tuấn',
      senderName: 'Tập Thể Lớp 12A1',
      openingQuote: 'Một người thầy tận tâm thắp sáng cả một thế hệ.',
      letterContent:
        'Kính gửi Thầy Minh Tuấn,\n\nCảm ơn Thầy vì những bài giảng tâm huyết và sự kiên nhẫn vô bờ bến dành cho 42 cô cậu học trò. Dù sau này mỗi đứa đi một phương trời, chúng em vẫn luôn tự hào vì từng là học trò của Thầy.',
      musicTrackId: 'emerald_serene',
      addons: [],
      status: 'published',
      isPaid: true,
      viewCount: 95,
      storageBytes: 1_050_000,
      createdAt: now,
      publishedAt: now,
      expiresAt: nextYear,
      reactions: [],
      isDemo: true,
      scenes: [
        {
          id: 'dg-1',
          sortOrder: 0,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Guiding Light', 'CHAPTER 01 • MENTORSHIP', '#08241d', '#091112', '#6ee7b7', '❖'),
          layoutStyle: 'cinematic_wide',
          chapterTitle: 'Chương I — Ánh sáng tri thức',
          caption: 'Những giờ học đầy cảm hứng đã thay đổi cách chúng em nhìn thế giới.',
          dateLabel: '20.11',
        },
      ],
    },
    {
      id: 'demo-graduation',
      slug: 'demo-graduation',
      locale: 'en',
      themeId: 'graduation',
      planTier: 'memory_1y',
      title: 'Class of 2026 — Starlight Horizon',
      recipientName: 'Our Squad',
      senderName: 'Daniel & Friends',
      openingQuote: 'Four unforgettable years, one infinite sky ahead.',
      letterContent:
        'To the best crew anyone could ask for,\n\nFrom 2 AM finals panic to sunset rooftop talks, thank you for making college feel like a movie. Wherever our paths lead next, this starlight vault will always hold our youth.',
      musicTrackId: 'starlight_horizon',
      addons: [],
      status: 'published',
      isPaid: true,
      viewCount: 112,
      storageBytes: 1_100_000,
      createdAt: now,
      publishedAt: now,
      expiresAt: nextYear,
      reactions: [],
      isDemo: true,
      scenes: [
        {
          id: 'dgr-1',
          sortOrder: 0,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Class of 2026', 'CHAPTER 01 • NEW HORIZON', '#0e1b3a', '#090b16', '#93c5fd', '✧'),
          layoutStyle: 'ken_burns',
          chapterTitle: 'Chapter I — Caps in the Sky',
          caption: 'We started as strangers and graduated as family.',
          dateLabel: 'JUNE 2026',
        },
      ],
    },
    {
      id: 'demo-timeline',
      slug: 'demo-timeline',
      locale: 'vi',
      themeId: 'timeline',
      planTier: 'forever_5y',
      title: 'Cây Thời Gian: Từ Ngày Đầu Tới Hôm Nay',
      recipientName: 'Khánh Linh',
      senderName: 'Đức Minh',
      openingQuote: 'Cuộn nhẹ hoặc thả tay để dòng thời gian tự trôi từ quá khứ về hiện tại.',
      letterContent:
        'Khánh Linh thân thương,\n\nHơn bốn năm trôi qua nhanh như một cái chớp mắt, nhưng từng bức ảnh trên cây thời gian này vẫn còn nguyên vẹn cảm xúc của ngày đầu tiên.\n\nCảm ơn em vì đã cùng anh lớn lên từ năm 2022 đến tận hôm nay — và hãy tiếp tục viết thêm thật nhiều nhánh mới cho cây thời gian của chúng ta nhé!',
      openingRitual: 'heartbeat_sync',
      ambientEffect: 'petals',
      whisperLines: [
        'Từ mùa thu năm 2022 đến tận giây phút này...',
        'Mỗi nhánh ảnh trên cây thời gian đều là một lần chúng ta chọn nắm chặt tay nhau.',
        'Cảm ơn em vì đã lớn lên cùng anh.',
      ],
      giftVoucher: {
        id: 'vch-demo-timeline',
        title: '01 Bữa tối anh tự tay nấu + 1 bó hoa em thích',
        description: 'Chạm để đóng dấu nhận vé bất kỳ buổi tối nào em muốn nghỉ ngơi!',
        code: 'TIME-2026',
      },
      musicTrackId: 'starlight_horizon',
      allowGroupContributions: true,
      addons: ['vanity_url'],
      status: 'published',
      isPaid: true,
      viewCount: 156,
      storageBytes: 2_100_000,
      createdAt: now,
      publishedAt: now,
      expiresAt: nextYear,
      reactions: [],
      isDemo: true,
      scenes: [
        {
          id: 'dt-1',
          sortOrder: 0,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('2022 · First Spark', 'PAST • SEPTEMBER 2022', '#1d1030', '#0c0916', '#f6d3a0', '✦'),
          layoutStyle: 'ken_burns',
          chapterTitle: 'Mùa thu năm 2022',
          caption: 'Lần đầu gặp nhau dưới hàng cây — tấm ảnh đầu tiên mở ra cả hành trình.',
          dateLabel: '09.2022',
        },
        {
          id: 'dt-2',
          sortOrder: 1,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('2023 · Coastal Road', 'MAY 2023', '#0e2238', '#090d19', '#38bdf8', '◌'),
          layoutStyle: 'cinematic_wide',
          chapterTitle: 'Chuyến đi biển đầu tiên',
          caption: '',
          dateLabel: '05.2023',
        },
        {
          id: 'dt-3',
          sortOrder: 2,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('2024 · Winter Lights', 'NOVEMBER 2024', '#2a1126', '#100814', '#f472b6', '✧'),
          layoutStyle: 'polaroid',
          chapterTitle: 'Mùa đông phố núi',
          caption: 'Khoảnh khắc hai đứa đứng giữa biển mây và hứa sẽ quay lại nhiều lần nữa.',
          dateLabel: '11.2024',
        },
        {
          id: 'dt-4',
          sortOrder: 3,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('2025 · New Home', 'AUGUST 2025', '#27170d', '#110a08', '#fbbf24', '❖'),
          layoutStyle: 'coverflow',
          chapterTitle: 'Cột mốc trưởng thành',
          caption: '',
          dateLabel: '08.2025',
        },
        {
          id: 'dt-5',
          sortOrder: 4,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('2026 · Right Here', 'PRESENT • TODAY', '#2d0f22', '#120814', '#fda4af', '♡'),
          layoutStyle: 'cinematic_wide',
          chapterTitle: 'Hiện tại — Ngay lúc này',
          caption: 'Và câu chuyện đẹp nhất của chúng ta vẫn đang tiếp tục được viết mỗi ngày.',
          dateLabel: '12.2026',
        },
      ],
    },
    {
      id: 'demo-globe',
      slug: 'demo-globe',
      locale: 'vi',
      themeId: 'globe',
      planTier: 'forever_5y',
      title: 'Bản Đồ Tình Yêu: Vượt Nghìn Cây Số',
      recipientName: 'Thu Hà',
      senderName: 'Quang Huy',
      openingQuote: 'Mỗi tọa độ sáng trên quả địa cầu là một lần trái tim tìm thấy nhau.',
      letterContent:
        'Thu Hà thân yêu,\n\nTừ buổi tối gặp nhau ở Hà Nội, chuyến trốn nắng ở Đà Lạt, hoàng hôn Phú Quốc cho tới chuyến bay sang Tokyo thăm em — khoảng cách chưa bao giờ làm tình yêu của chúng ta nhỏ lại.\n\nCảm ơn em vì đã luôn chờ anh ở đầu kia sợi dây ánh sáng!',
      openingRitual: 'wax_bloom',
      ambientEffect: 'fireflies',
      whisperLines: [
        'Hà Nội cách Tokyo 3.670 cây số...',
        'Nhưng chỉ mất đúng 1 giây để anh nhớ tới em.',
      ],
      giftVoucher: {
        id: 'vch-globe',
        title: '01 Vé máy bay khứ hồi cho chuyến đi tiếp theo',
        description: 'Chọn bất kỳ tọa độ nào em muốn ghi thêm lên Quả Địa Cầu của hai đứa!',
        code: 'FLY-LOVE',
      },
      musicTrackId: 'starlight_horizon',
      addons: ['vanity_url'],
      status: 'published',
      isPaid: true,
      viewCount: 142,
      storageBytes: 1_900_000,
      createdAt: now,
      publishedAt: now,
      expiresAt: nextYear,
      reactions: [],
      isDemo: true,
      scenes: [
        {
          id: 'dgl-1',
          sortOrder: 0,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Ha Noi · Origin', '21.03°N, 105.85°E', '#0d1f3a', '#080c18', '#38bdf8', '✦'),
          layoutStyle: 'ken_burns',
          chapterTitle: 'Hà Nội — Nơi bắt đầu',
          caption: 'Quán trà chanh ven Hồ Tây tối thu năm ấy, nơi hai đường thẳng cắt nhau.',
          dateLabel: '10.2024',
          locationName: 'Hà Nội, VN',
          lat: 21.0285,
          lng: 105.8542,
        },
        {
          id: 'dgl-2',
          sortOrder: 1,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Da Lat · Pine Mist', '11.94°N, 108.46°E', '#21122e', '#0c0916', '#f472b6', '♡'),
          layoutStyle: 'polaroid',
          chapterTitle: 'Đà Lạt — Chuyến đi đầu tiên',
          caption: 'Săn mây Cầu Đất lúc 5 giờ sáng và cái nắm tay ấm nhất mùa đông.',
          dateLabel: '02.2025',
          locationName: 'Đà Lạt, VN',
          lat: 11.9404,
          lng: 108.4583,
        },
        {
          id: 'dgl-3',
          sortOrder: 2,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Phu Quoc · Sunset', '10.29°N, 103.98°E', '#2b190d', '#110b09', '#fbbf24', '☀'),
          layoutStyle: 'cinematic_wide',
          chapterTitle: 'Phú Quốc — Hoàng hôn tím',
          caption: 'Ngồi nghe sóng vỗ và kể nhau nghe mọi dự định cho 5 năm tới.',
          dateLabel: '07.2025',
          locationName: 'Phú Quốc, VN',
          lat: 10.2899,
          lng: 103.984,
        },
        {
          id: 'dgl-4',
          sortOrder: 3,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Tokyo · Reunion', '35.68°N, 139.65°E', '#291026', '#0d0918', '#fda4af', '🌸'),
          layoutStyle: 'coverflow',
          chapterTitle: 'Tokyo — Ngày hội ngộ',
          caption: '3.670 km khép lại trong một cái ôm thật chặt tại sân bay Haneda.',
          dateLabel: '04.2026',
          locationName: 'Tokyo, JP',
          lat: 35.6762,
          lng: 139.6503,
        },
      ],
    },
    {
      id: 'demo-starmap',
      slug: 'demo-starmap',
      locale: 'en',
      themeId: 'starmap',
      planTier: 'forever_5y',
      title: 'The Sky The Night We Met',
      recipientName: 'Claire',
      senderName: 'Ethan',
      openingQuote: 'Every constellation above Paris on October 14, 2024 aligned for us.',
      letterContent:
        'Dearest Claire,\n\nI mapped the exact stars shining above us at 9:30 PM on the night we first met. Even if a thousand years pass, that exact celestial alignment belongs solely to our beginning.\n\nDownload the high-resolution star map poster below to frame on our wall.',
      openingRitual: 'heartbeat_sync',
      ambientEffect: 'snow',
      whisperLines: [
        'Look up at the exact sky from October 14, 2024...',
        'Orion was rising over the eastern horizon just as you smiled.',
      ],
      starMapConfig: {
        dateIso: '2024-10-14T21:30:00Z',
        locationName: 'Paris, FR',
        lat: 48.8566,
        lng: 2.3522,
      },
      musicTrackId: 'moonlight_rose',
      addons: ['vanity_url'],
      status: 'published',
      isPaid: true,
      viewCount: 118,
      storageBytes: 1_200_000,
      createdAt: now,
      publishedAt: now,
      expiresAt: nextYear,
      reactions: [],
      isDemo: true,
      scenes: [
        {
          id: 'dsm-1',
          sortOrder: 0,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Oct 14, 2024', '48.86°N, 2.35°E • PARIS', '#0a1030', '#070812', '#f6d3a0', '✧'),
          layoutStyle: 'ken_burns',
          chapterTitle: 'Under The Autumn Constellations',
          caption: 'The exact alignment of Orion, Cassiopeia, and Cygnus when our story began.',
          dateLabel: '14.10.2024',
        },
      ],
    },
    {
      id: 'demo-baby',
      slug: 'demo-baby',
      locale: 'vi',
      themeId: 'baby',
      planTier: 'forever_5y',
      title: 'Gửi Bé Mây — Hành Trình Đầu Đời (Mở Năm 18 Tuổi)',
      recipientName: 'Bé Mây Nhỏ',
      senderName: 'Bố & Mẹ',
      openingQuote: 'Mỗi bức ảnh là một phép màu từ ngày đầu con đến với thế giới.',
      letterContent:
        'Bé Mây yêu quý của Bố Mẹ,\n\nHôm nay con vừa tròn 1 tuổi, chập chững những bước đi đầu tiên và cười toe toét mỗi khi Bố làm trò. Bố Mẹ tạo hộp ký ức này để mỗi năm sinh nhật lại gắn thêm một nhánh ảnh mới, giữ trọn tuổi thơ của con đến tận năm con 18 tuổi.\n\nYêu con hơn cả bầu trời!',
      openingRitual: 'heartbeat_sync',
      ambientEffect: 'petals',
      whisperLines: [
        'Con yêu à, đây là tiếng đập tim đầu tiên của con trên màn hình siêu âm...',
        'Và đây là hành trình Bố Mẹ lưu giữ riêng cho con.',
      ],
      allowGroupContributions: true,
      musicTrackId: 'warm_hearth',
      addons: ['vanity_url'],
      status: 'published',
      isPaid: true,
      viewCount: 73,
      storageBytes: 1_450_000,
      createdAt: now,
      publishedAt: now,
      expiresAt: nextYear,
      reactions: [],
      isDemo: true,
      scenes: [
        {
          id: 'dby-1',
          sortOrder: 0,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('First Heartbeat', 'MONTH 0 • ULTRASOUND', '#2c1524', '#130a12', '#f9a8d4', '♡'),
          layoutStyle: 'polaroid',
          chapterTitle: 'Nhịp tim đầu tiên',
          caption: 'Ngày Bố Mẹ nghe tiếng tim con đập rõ mồn một — cả phòng khám đều vỡ òa.',
          dateLabel: 'THÁNG 0',
        },
        {
          id: 'dby-2',
          sortOrder: 1,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Hello World', 'DAY 01 • WELCOME', '#281811', '#120c0a', '#fde68a', '✨'),
          layoutStyle: 'ken_burns',
          chapterTitle: 'Chào thế giới!',
          caption: '3,3 kg và tiếng khóc vang nhất bệnh viện lúc 6:15 sáng.',
          dateLabel: 'NGÀY 01',
        },
        {
          id: 'dby-3',
          sortOrder: 2,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('First Steps', 'MONTH 12 • 1ST BIRTHDAY', '#231325', '#0f0914', '#fbcfe8', '👣'),
          layoutStyle: 'cinematic_wide',
          chapterTitle: 'Bước chân đầu đời',
          caption: 'Chúc mừng sinh nhật đầu tiên của công chúa nhỏ!',
          dateLabel: '1 TUỔI',
        },
      ],
    },
    {
      id: 'demo-memorial',
      slug: 'demo-memorial',
      locale: 'vi',
      themeId: 'memorial',
      planTier: 'forever_5y',
      title: 'Ký Ức Ấm Áp Về Ông Nội Kính Yêu',
      recipientName: 'Ông Nội Kính Yêu',
      senderName: 'Con Cháu Trong Gia Đình',
      openingQuote: 'Người thân yêu không bao giờ rời đi — họ sống mãi trong ánh nến ký ức của chúng ta.',
      letterContent:
        'Ông Nội kính yêu,\n\nCon cháu lập góc ký ức tĩnh lặng này để lưu giữ nụ cười hiền hậu, những câu chuyện chiều hè ngoài hiên và giọng nói ấm áp của Ông. Mỗi dịp giỗ hay khi nhớ Ông, cả nhà đều có thể vào đây thắp một ngọn nến sáng.\n\nMãi nhớ thương và biết ơn Ông!',
      openingRitual: 'wax_bloom',
      ambientEffect: 'fireflies',
      whisperLines: [
        'Hãy dành một phút tĩnh lặng để nhớ về những nụ cười ấm áp nhất...',
      ],
      memorialCandles: [
        {
          id: 'cnd-1',
          lighterName: 'Cháu Minh Anh',
          note: 'Cháu luôn nhớ những buổi chiều Ông kể chuyện xưa ngoài hiên nhà.',
          createdAt: now,
        },
        {
          id: 'cnd-2',
          lighterName: 'Con trai cả',
          note: 'Cầu mong Ba luôn bình an nơi miền mây trắng.',
          createdAt: now,
        },
      ],
      allowGroupContributions: true,
      musicTrackId: 'emerald_serene',
      addons: ['vanity_url'],
      status: 'published',
      isPaid: true,
      viewCount: 64,
      storageBytes: 1_100_000,
      createdAt: now,
      publishedAt: now,
      expiresAt: nextYear,
      reactions: [],
      isDemo: true,
      scenes: [
        {
          id: 'dm-1',
          sortOrder: 0,
          mediaType: 'image',
          mediaUrl: makeEditorialSvgDataUri('Forever Warmth', 'IN LOVING MEMORY', '#1e1b18', '#0c0b0d', '#fde68a', '🕯️'),
          layoutStyle: 'ken_burns',
          chapterTitle: 'Nụ cười hiền hậu',
          caption: 'Ánh mắt luôn tràn đầy yêu thương và sự bao dung dành cho con cháu.',
          dateLabel: 'MÃI GHI NHỚ',
        },
      ],
    },
  ];
}
