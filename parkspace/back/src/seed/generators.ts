import bcrypt from 'bcryptjs';
import { ASTANA_STREETS, LANDMARKS } from './streets';

// Детерминированный random на основе индекса
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
}

const FIRST_NAMES = ['Aigerim','Nurlan','Saule','Timur','Bakhytzhan','Aida','Daulet','Asel','Yerlan','Madina','Sanzhar','Gulnara','Talgat','Zhuldyz','Kanat','Aliya','Bauyrzhan','Dana','Marat','Nazgul','Olzhas','Perizat','Ruslan','Saltanat','Zhanibek'];
const LAST_NAMES  = ['Nurova','Kassymov','Beketova','Rakhimov','Aubakirov','Kenzhalin','Tokayeva','Daulet','Iskakov','Mukhametzhan','Sagatov','Yessenova','Bekzhan','Aliyeva','Tursynbek'];

export interface GeneratedUser {
  name: string;
  email: string;
  passwordHash: string;
  isOwner: boolean;
  avatar: string;
  phone?: string;
  bio?: string;
  responseRate?: number;
  responseTimeMins?: number;
}

const OWNER_BIOS = [
  'Сдаю парковочные места в центре Астаны более трёх лет. Всегда на связи, помогаю с заездом и выездом.',
  'Владелец нескольких мест в закрытых дворах. Отвечаю быстро, ценю порядок и аккуратных арендаторов.',
  'Местный житель, сдаю своё место рядом с домом, когда уезжаю. Тихий двор, удобный доступ.',
  'Управляю паркингом в бизнес-центре. Подходит для долгой и почасовой аренды, есть охрана.',
  'Сдаю крытую парковку круглый год. Зимой чищу снег, летом всегда свободный заезд.',
  'Несколько мест в новых ЖК Есильского района. Видеонаблюдение, шлагбаум, всё официально.',
  'Помогаю гостям столицы с парковкой возле достопримечательностей. Подскажу лучший маршрут к месту.',
  'Сдаю подземный паркинг с тёплым полом. Идеально для тех, кто бережёт авто зимой.',
];

export async function generateUsers(): Promise<GeneratedUser[]> {
  const hash = await bcrypt.hash('password123', 12);
  const users: GeneratedUser[] = [];
  for (let i = 0; i < 25; i++) {
    const r = seededRandom(1000 + i);
    const fn = FIRST_NAMES[i % FIRST_NAMES.length];
    const ln = LAST_NAMES[Math.floor(r() * LAST_NAMES.length)];
    const isOwner = i < 8;
    users.push({
      name: `${fn} ${ln}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@parkspace.test`,
      passwordHash: hash,
      isOwner,
      avatar: `https://i.pravatar.cc/200?img=${(i % 70) + 1}`,
      ...(isOwner
        ? {
            phone: `+7 (7${String(1 + (i % 9))}${String(2 + (i % 7))}) ${String(100 + i * 7).slice(0, 3)}-${String(10 + i)}-${String(20 + i)}`,
            bio: OWNER_BIOS[i % OWNER_BIOS.length],
            responseRate: 90 + Math.floor(r() * 10), // 90–99%
            responseTimeMins: [10, 15, 20, 30, 45, 60][Math.floor(r() * 6)],
          }
        : {}),
    });
  }
  return users;
}

const DESCRIPTIONS = [
  'Закрытая парковка во внутреннем дворе. Тихий въезд, охрана 24/7, удобный лифт к лобби.',
  'Открытая парковка у бизнес-центра. Близко к остановкам общественного транспорта.',
  'Подземная парковка с видеонаблюдением. Высота заезда 2.0 м, перпендикулярная разметка.',
  'Уличное место с навесом, защищено от снега и дождя. Хорошо подходит для седанов.',
  'Парковка возле жилого комплекса. Спокойное место, минимум проходимости.',
  'Крытая парковка с тёплым полом зимой. Отличный вариант для длительной аренды.',
  'Удобная парковка рядом с торговым центром. Подходит для коротких визитов.',
  'Парковка во дворе элитного ЖК. Контроль доступа, ухоженная территория.',
];

const RULES_POOL = [
  'Парковка только для одного авто',
  'Без хранения вещей в авто',
  'Без курения на территории',
  'Опоздание до 15 минут — бесплатно',
  'Подходит для седанов и кроссоверов',
  'Максимальная высота авто 2.1 м',
  'Только легковые автомобили',
  'Нельзя оставлять автомобиль на ночь без предупреждения',
  'Парковка перпендикулярная, по разметке',
  'При уходе закрыть шлагбаум',
];

const SPOT_TYPES = ['Крытая', 'Открытая', 'Подземная', 'С навесом', 'С охраной'] as const;

// Реальные фотографии домов и жилых районов Астаны (Wikimedia Commons, лицензии CC).
// Special:FilePath отдаёт изображение напрямую и поддерживает параметр width.
const wiki = (file: string): string =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=1000`;

const HOUSE_IMAGES = [
  wiki('SaraishykDistrictAstana.jpg'),
  wiki('Kazakhstan, Aqmola, Astana - Chubary microdistrict WMID8669636.jpg'),
  wiki('Astana Wohnstr.JPG'),
  wiki('Astana Geschaeftsstr.JPG'),
  wiki('210719 View from Palace of Peace and Reconciliation to Skyline.jpg'),
  wiki('Astana - 190217 DSC 3615.jpg'),
  wiki('Astana - 190217 DSC 3949.jpg'),
  wiki('Astana, Kazakhstan (53607932302).jpg'),
  wiki('Astana-2021-10 - 18.jpg'),
  wiki('220510 Astana 2010.JPG'),
  wiki('Astana, Kazakhstan.jpg'),
  wiki('Astana10-1k-rev.jpg'),
  wiki('Astana SAM 0113 (14934395927).jpg'),
  wiki('Astana SAM 0120 (14934410818).jpg'),
  wiki('Trip to Astana (2015-10-24) 03.jpg'),
];

// Реальные фотографии парковочных мест и паркингов.
const PARKING_IMAGES = [
  'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=1000&h=700&fit=crop',
  'https://images.unsplash.com/photo-1545179605-1296651e9d43?w=1000&h=700&fit=crop',
  'https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?w=1000&h=700&fit=crop',
  'https://images.unsplash.com/photo-1604004552199-c47b50a7f2ce?w=1000&h=700&fit=crop',
  'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1000&h=700&fit=crop',
  'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1000&h=700&fit=crop',
  'https://images.unsplash.com/photo-1470224114660-3f6686c562eb?w=1000&h=700&fit=crop',
  'https://images.unsplash.com/photo-1573500883495-c8d1c5b3d3e3?w=1000&h=700&fit=crop',
];

const HEIGHTS = ['1.9 м', '2.0 м', '2.1 м', '2.2 м', 'Без ограничений'];
const SECURITY = ['Охрана 24/7', 'Видеонаблюдение', 'Консьерж', 'Шлагбаум', 'Патруль'];
const ENTRY = ['По пропуску', 'По коду', 'Свободный въезд', 'Через шлагбаум', 'Магнитный ключ'];

export interface SpotFeaturesShape {
  type: string;
  height: string;
  security: string;
  entry: string;
}

export interface GeneratedSpotShape {
  _ownerIdx: number;
  address: string;
  lat: number;
  lng: number;
  pricePerHour: number;
  description: string;
  rules: string[];
  images: string[];
  availability: { dayOfWeek: number; startTime: string; endTime: string }[];
  features: SpotFeaturesShape;
  isActive: boolean;
}

export function generateSpots(ownerIds: string[]): GeneratedSpotShape[] {
  const result: GeneratedSpotShape[] = [];
  for (let i = 0; i < 100; i++) {
    const r = seededRandom(2000 + i);
    const street = ASTANA_STREETS[Math.floor(r() * ASTANA_STREETS.length)];
    const houseNum = Math.floor(r() * 90) + 1;
    const landmark = r() > 0.4 ? `, ${LANDMARKS[Math.floor(r() * LANDMARKS.length)]}` : '';
    const lat = street.center[0] + (r() - 0.5) * 0.012;
    const lng = street.center[1] + (r() - 0.5) * 0.014;
    const price = Math.round((200 + r() * 700) / 50) * 50;
    const desc = DESCRIPTIONS[Math.floor(r() * DESCRIPTIONS.length)];
    const rulesCount = 3 + Math.floor(r() * 3);
    const rules: string[] = [];
    const pool = [...RULES_POOL];
    for (let k = 0; k < rulesCount; k++) {
      const idx = Math.floor(r() * pool.length);
      rules.push(pool.splice(idx, 1)[0]);
    }
    const type = SPOT_TYPES[Math.floor(r() * SPOT_TYPES.length)];
    // Чередуем реальные фото дома Астаны и фото паркинга, чтобы в объявлении было и то, и другое.
    const house1 = HOUSE_IMAGES[i % HOUSE_IMAGES.length];
    const house2 = HOUSE_IMAGES[(i + 5) % HOUSE_IMAGES.length];
    const park1 = PARKING_IMAGES[i % PARKING_IMAGES.length];
    const park2 = PARKING_IMAGES[(i + 3) % PARKING_IMAGES.length];
    const images = [house1, park1, house2, park2];
    const isOpen = type === 'Открытая' || type === 'С навесом';
    const features: SpotFeaturesShape = {
      type,
      height: isOpen ? 'Без ограничений' : HEIGHTS[Math.floor(r() * HEIGHTS.length)],
      security: SECURITY[Math.floor(r() * SECURITY.length)],
      entry: ENTRY[Math.floor(r() * ENTRY.length)],
    };
    const everyday = r() < 0.4;
    const availability = (everyday ? [0,1,2,3,4,5,6] : [1,2,3,4,5]).map((d) => ({
      dayOfWeek: d,
      startTime: '08:00',
      endTime: everyday ? '22:00' : '20:00',
    }));
    result.push({
      _ownerIdx: i % ownerIds.length,
      address: `${street.name} ${houseNum}, ${street.district}${landmark} (${type})`,
      lat,
      lng,
      pricePerHour: price,
      description: desc,
      rules,
      images,
      availability,
      features,
      isActive: r() > 0.05,
    });
  }
  return result;
}

export interface GeneratedBooking {
  spotId: string;
  userId: string;
  date: Date;
  timeStart: string;
  timeEnd: string;
  totalPrice: number;
  status: 'confirmed' | 'completed' | 'cancelled';
  code: string;
}

const CODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function makeCode(rng: () => number): string {
  return 'PS-' + Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(rng() * CODE_CHARS.length)]).join('');
}

export function generateBookings(
  spotsWithPrice: { id: string; pricePerHour: number }[],
  buyerIds: string[]
): GeneratedBooking[] {
  const result: GeneratedBooking[] = [];
  const today = new Date();
  for (let i = 0; i < 300; i++) {
    const r = seededRandom(3000 + i);
    const spotIdx = r() < 0.5
      ? Math.floor(r() * Math.min(20, spotsWithPrice.length))
      : Math.floor(r() * spotsWithPrice.length);
    const spot = spotsWithPrice[spotIdx];
    const buyerId = buyerIds[Math.floor(r() * buyerIds.length)];
    const offsetDays = Math.floor(r() * 90) - 60;
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offsetDays);
    const startHour = 8 + Math.floor(r() * 12);
    const hours = 1 + Math.floor(r() * 6);
    const endHour = Math.min(startHour + hours, 22);
    const status: GeneratedBooking['status'] =
      offsetDays < 0
        ? r() < 0.85 ? 'completed' : 'cancelled'
        : r() < 0.9 ? 'confirmed' : 'cancelled';
    result.push({
      spotId: spot.id,
      userId: buyerId,
      date,
      timeStart: `${String(startHour).padStart(2, '0')}:00`,
      timeEnd: `${String(endHour).padStart(2, '0')}:00`,
      totalPrice: spot.pricePerHour * (endHour - startHour),
      status,
      code: makeCode(r),
    });
  }
  return result;
}

const REVIEW_BODIES = [
  'Отличное место, заехал без проблем. Владелец всё подробно объяснил, рекомендую.',
  'Удобный заезд, рядом с домом. Чисто и есть охрана — оставлял машину спокойно.',
  'Хорошая парковка за свои деньги. Немного узковато, но в целом всё понравилось.',
  'Бронировал на весь день, всё прошло гладко. Код для въезда пришёл вовремя.',
  'Место как на фото, всё соответствует описанию. Буду пользоваться ещё.',
  'Тихий двор, машину никто не трогает. Владелец быстро отвечает на сообщения.',
  'Зимой чищут снег, заезд свободный. Очень доволен, спасибо!',
  'Близко к центру, цена адекватная. Единственное — въезд найти не сразу.',
  'Подземный паркинг, тепло и сухо. Идеально для долгой аренды.',
  'Всё отлично, охрана на месте, видеонаблюдение работает. Спокойно за авто.',
  'Парковка удобная, но в час пик бывает занято. В остальном претензий нет.',
  'Брал почасово возле ТРЦ — выручило. Оформление за пару минут.',
];

export interface GeneratedReview {
  spotId: string;
  userId: string;
  authorName: string;
  rating: number;
  body: string;
  createdAt: Date;
}

export interface ReviewSeedResult {
  reviews: GeneratedReview[];
  // Агрегаты по каждому месту: средняя оценка и количество отзывов.
  aggregates: Record<string, { rating: number; reviewCount: number }>;
}

export function generateReviews(
  spotIds: string[],
  buyers: { id: string; name: string }[]
): ReviewSeedResult {
  const reviews: GeneratedReview[] = [];
  const aggregates: Record<string, { rating: number; reviewCount: number }> = {};
  const today = new Date();

  spotIds.forEach((spotId, i) => {
    const r = seededRandom(5000 + i);
    // У популярных мест (первые 20) отзывов больше.
    const count = i < 20 ? 4 + Math.floor(r() * 6) : Math.floor(r() * 6);
    if (count === 0) {
      aggregates[spotId] = { rating: 0, reviewCount: 0 };
      return;
    }
    let sum = 0;
    for (let k = 0; k < count; k++) {
      const buyer = buyers[Math.floor(r() * buyers.length)];
      // Оценки смещены к высоким: 3–5, чаще 4–5.
      const rating = r() < 0.7 ? (r() < 0.5 ? 5 : 4) : 3 + Math.floor(r() * 3);
      const clamped = Math.min(5, rating);
      sum += clamped;
      const daysAgo = 1 + Math.floor(r() * 180);
      reviews.push({
        spotId,
        userId: buyer.id,
        authorName: buyer.name,
        rating: clamped,
        body: REVIEW_BODIES[Math.floor(r() * REVIEW_BODIES.length)],
        createdAt: new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo),
      });
    }
    aggregates[spotId] = {
      rating: Math.round((sum / count) * 10) / 10,
      reviewCount: count,
    };
  });

  return { reviews, aggregates };
}
