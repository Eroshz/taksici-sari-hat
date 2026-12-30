import type {
  DailyMission,
  DistrictId,
  DistrictSpec,
  HornType,
  OrnamentType,
  PassengerArchetype,
  PassengerPalette,
  RankSpec,
  ShiftTime,
  TaxiModelId,
  TaxiModelSpec,
  UpgradeKey,
} from '../types/game';

export const LANE_CENTERS = [-3.6, 0, 3.6] as const;
export const ROAD_HALF_WIDTH = 5.7;
export const CURB_X = 5.85;
export const MAX_VEHICLE_X = 5.2;

export const TARIFF_CONFIG = {
  day: {
    label: 'GÜNDÜZ',
    opening: 30,
    per100m: 4.5,
    waitPerSec: 1.15,
    multiplier: 1.0,
  },
  sunset: {
    label: 'AKŞAM',
    opening: 30,
    per100m: 4.5,
    waitPerSec: 1.15,
    multiplier: 1.1,
  },
  night: {
    label: 'GECE +30%',
    opening: 39,
    per100m: 5.85,
    waitPerSec: 1.5,
    multiplier: 1.3,
  },
} as const;

export const TAXI_MODELS: TaxiModelSpec[] = [
  {
    id: 'klasik',
    name: 'Klasik Kuş',
    tagline: '90’ların efsane kutu taksisi, kolay ve sadık',
    price: 0,
    bodyColor: '#FACC15',
    accentColor: '#1E293B',
    topSpeedKmh: 118,
    accel: 10.5,
    brakePower: 18.0,
    handling: 1.0,
    comfort: 0.9,
    fuelEfficiency: 1.0,
    tankCapacity: 52,
    fareMultiplier: 1.0,
    isVip: false,
    hasSpoiler: false,
    hasStripe: false,
    hasTurbo: false,
  },
  {
    id: 'sedan',
    name: 'Şehir Sedanı',
    tagline: 'Modern, az yakan ve yumuşak frenli kent taksisi',
    price: 1200,
    bodyColor: '#FDE047',
    accentColor: '#0F172A',
    topSpeedKmh: 136,
    accel: 12.6,
    brakePower: 22.0,
    handling: 1.14,
    comfort: 1.15,
    fuelEfficiency: 1.25,
    tankCapacity: 58,
    fareMultiplier: 1.1,
    isVip: false,
    hasSpoiler: false,
    hasStripe: false,
    hasTurbo: false,
  },
  {
    id: 'turkuaz',
    name: 'Turkuaz Konfor',
    tagline: 'Lüks VIP çağrıları açar, +%40 yüksek tarife',
    price: 2800,
    bodyColor: '#06B6D4',
    accentColor: '#ECFEFF',
    topSpeedKmh: 146,
    accel: 13.8,
    brakePower: 24.5,
    handling: 1.22,
    comfort: 1.45,
    fuelEfficiency: 1.18,
    tankCapacity: 66,
    fareMultiplier: 1.4,
    isVip: true,
    hasSpoiler: false,
    hasStripe: false,
    hasTurbo: false,
  },
  {
    id: 'turbo',
    name: 'Sarı Fırtına Turbo',
    tagline: 'Acil havalimanı koşuları için turbo roket',
    price: 5000,
    bodyColor: '#EAB308',
    accentColor: '#111827',
    topSpeedKmh: 162,
    accel: 16.5,
    brakePower: 26.5,
    handling: 1.32,
    comfort: 1.25,
    fuelEfficiency: 0.96,
    tankCapacity: 62,
    fareMultiplier: 1.25,
    isVip: true,
    hasSpoiler: true,
    hasStripe: true,
    hasTurbo: true,
  },
];

export const TAXI_BY_ID: Record<TaxiModelId, TaxiModelSpec> = TAXI_MODELS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<TaxiModelId, TaxiModelSpec>,
);

export const UPGRADE_META: Record<
  UpgradeKey,
  { name: string; unit: string; costs: [number, number, number]; bonusPerLevel: string }
> = {
  engine: {
    name: 'Motor',
    unit: 'Güç',
    costs: [350, 750, 1400],
    bonusPerLevel: '+%8 Hız & İvme',
  },
  brakes: {
    name: 'Fren',
    unit: 'Tutuş',
    costs: [300, 650, 1200],
    bonusPerLevel: '+%10 Fren & Konfor',
  },
  tank: {
    name: 'Depo',
    unit: 'Kapasite',
    costs: [280, 600, 1100],
    bonusPerLevel: '+%18 Yakıt',
  },
};

export const ORNAMENTS: { id: OrnamentType; label: string; cost: number; icon: string }[] = [
  { id: 'nazar', label: 'Nazar Boncuğu', cost: 0, icon: '🧿' },
  { id: 'tesbih', label: 'Kehribar Tesbih', cost: 250, icon: '📿' },
  { id: 'dice', label: 'Damalı Zar', cost: 350, icon: '🎲' },
  { id: 'none', label: 'Sade', cost: 0, icon: '—' },
];

export const HORNS: { id: HornType; label: string; cost: number }[] = [
  { id: 'standard', label: 'Klasik Bip', cost: 0 },
  { id: 'dual', label: 'Çift Ton', cost: 280 },
  { id: 'air', label: 'Havalı Şehir', cost: 520 },
];

export const DISTRICTS: DistrictSpec[] = [
  {
    id: 'carsi',
    name: 'Çarşı Meydanı',
    shortName: 'ÇARŞI',
    signColor: '#0284C7',
    speedLimit: 70,
    landmarks: ['Kapalı Çarşı', 'Büyük Fırın', 'Merkez Hastanesi', 'Kültür Meydanı', 'Belediye Durağı'],
  },
  {
    id: 'sahil',
    name: 'Sahil Bulvarı',
    shortName: 'SAHİL',
    signColor: '#0EA5E9',
    speedLimit: 80,
    landmarks: ['Vapur İskelesi', 'Balıkçılar Çarşısı', 'Çay Bahçesi', 'Marina Oteli', 'Deniz Feneri'],
  },
  {
    id: 'tunel',
    name: 'Viyadük & Tünel',
    shortName: 'TÜNEL',
    signColor: '#1D4ED8',
    speedLimit: 70,
    landmarks: ['Tünel Çıkışı', 'Çevre Kavşağı', 'Metro Aktarma', 'Teknokent Köprüsü', 'Gişeler'],
  },
  {
    id: 'havalimani',
    name: 'Havalimanı Yolu',
    shortName: 'HAVALİMANI',
    signColor: '#0369A1',
    speedLimit: 90,
    landmarks: ['Terminal A', 'Dış Hatlar', 'Fuar Merkezi', 'Kule Plaza', 'Hızlı Tren Garı'],
  },
];

export const DISTRICT_BY_ID: Record<DistrictId, DistrictSpec> = DISTRICTS.reduce(
  (acc, d) => {
    acc[d.id] = d;
    return acc;
  },
  {} as Record<DistrictId, DistrictSpec>,
);

export const RANKS: RankSpec[] = [
  { id: 'yevmiyeci', title: 'Yevmiyeci', minEarnings: 0, color: '#94A3B8' },
  { id: 'durak', title: 'Durak Şoförü', minEarnings: 800, color: '#38BDF8' },
  { id: 'gece', title: 'Gece Kuşu', minEarnings: 2200, color: '#A78BFA' },
  { id: 'usta', title: 'Usta Taksici', minEarnings: 5000, color: '#FACC15' },
  { id: 'plaka', title: 'Plaka Sahibi', minEarnings: 10000, color: '#34D399' },
];

export const SHIFT_META: Record<ShiftTime, { label: string; badge: string; desc: string }> = {
  day: { label: 'Sabah', badge: '☀️', desc: 'Canlı şehir, normal tarife' },
  sunset: { label: 'Akşamüstü', badge: '🌇', desc: 'Altın ışık, +%10 yoğunluk' },
  night: { label: 'Gece', badge: '🌙', desc: 'Far & lamba, +%30 tarife' },
};

export const PASSENGER_NAMES: Record<PassengerArchetype, string[]> = {
  rush: ['Mert (Toplantı)', 'Seda (Sınav)', 'Burak (Uçuş)', 'Kaan (Kurye)', 'Elif (Acil)'],
  fragile: ['Nuran Teyze (Pasta)', 'Kemal Usta (Cam)', 'Zehra (Çiçek)', 'Haluk Bey (Tablo)'],
  chatty: ['Osman Abi', 'Dilek Hanım', 'Yavuz Amca', 'Tülay Abla', 'Filozof Rıfat'],
  tourist: ['Lucas (Turist)', 'Sofia (Turist)', 'Kenji (Turist)', 'Hannah (Turist)'],
};

export const PASSENGER_PALETTES: PassengerPalette[] = [
  { shirt: '#EF4444', pants: '#1E293B', hair: '#292524', skin: '#FDBA74' },
  { shirt: '#3B82F6', pants: '#334155', hair: '#451A03', skin: '#FCD34D' },
  { shirt: '#10B981', pants: '#1F2937', hair: '#1C1917', skin: '#FED7AA' },
  { shirt: '#EC4899', pants: '#312E81', hair: '#78350F', skin: '#FDE68A' },
  { shirt: '#F97316', pants: '#0F172A', hair: '#3F3F46', skin: '#FDBA74', hat: '#FEF08A' },
  { shirt: '#8B5CF6', pants: '#1E293B', hair: '#9A3412', skin: '#FED7AA' },
  { shirt: '#14B8A6', pants: '#334155', hair: '#111827', skin: '#FCD34D', hat: '#FFFFFF' },
];

export const ARCHETYPE_INFO: Record<PassengerArchetype, { label: string; icon: string; color: string }> = {
  rush: { label: 'Aceleci', icon: '⚡', color: '#F97316' },
  fragile: { label: 'Hassas', icon: '🎂', color: '#EC4899' },
  chatty: { label: 'Sohbetçi', icon: '💬', color: '#38BDF8' },
  tourist: { label: 'Turist', icon: '📸', color: '#10B981' },
};

export const PASSENGER_GREETINGS: Record<PassengerArchetype, string[]> = {
  rush: [
    'Usta yetişmem lazım, gaza bas!',
    'Uçağa son 20 dakika, senden iyisini bilmem!',
    'Patron beni bekliyor, akalım lütfen!',
    'Sınav başlıyor, kırmızıya kalmayalım!',
  ],
  fragile: [
    'Elimde yaş pasta var, lütfen yumuşak sür.',
    'Sert fren yapma evladım, tabak kırılır!',
    'Kızımın nişan buketi var, sarsmadan gidelim.',
    'Cam tablo taşıyorum, makas atmayalım lütfen.',
  ],
  chatty: [
    'Selamın aleyküm usta, işler nasıl?',
    'Bugün hava bi acayip, trafik de maşallah!',
    'Kaç yıldır bu duraktasın kaptan?',
    'Sarı taksin tertemizmiş, eline sağlık.',
  ],
  tourist: [
    'Merhaba! Sahile gidebilir miyiz? Very nice taxi!',
    'Hello! Taksimetre var değil mi?',
    'Istanbul çok güzel! Fotoğraf çekeceğim.',
    'Hey driver, airport road please!',
  ],
};

export const PASSENGER_REACTION_LINES = {
  collision: [
    'Eyvah! Ne yaptın kaptan?!',
    'Aman aman, dikkat et!',
    'Belim ağrıdı, biraz yavaş!',
    'Taksinin aynası gitti galiba!',
  ],
  hardBrake: [
    'Kemerim yoktu usta, yavaş!',
    'Pastayı yakaladım zorla!',
    'Frene biraz nazik basalım lütfen.',
    'Önümüze fırladım neredeyse!',
  ],
  makasRush: [
    'Helal usta, tam aradan geçtik!',
    'İşte bu! Zamanında varacağız!',
    'Süpersin kaptan, devam!',
  ],
  makasScared: [
    'Ay! Kalbim ağzıma geldi!',
    'Dur dur, yarışta değiliz!',
    'Lütfen makas atma usta!',
  ],
  radarFine: [
    'Eyvah, radar çekti galiba!',
    'Hız tabelasını kaçırdık kaptan!',
    'Bize de yazar mı o ceza?',
  ],
  smooth: [
    'Ne güzel kullanıyorsun, uyuyacağım.',
    'Böyle şoför zor bulunur!',
    'Yolculuk yağ gibi akıyor.',
  ],
  goodDropoff: [
    'Eline sağlık usta, üstü kalsın!',
    'Beş yıldızı hak ettin kaptan!',
    'Harika sürüş, teşekkürler!',
    'Allah bereket versin, bol kazançlar!',
  ],
  badDropoff: [
    'Bir daha kolay kolay binmem...',
    'Çok sarsıldık, yıldız kırdım.',
    'Eh işte, sağ salim geldik bari.',
  ],
};

export interface DialogueTemplate {
  id: string;
  archetypes: PassengerArchetype[];
  question: string;
  options: {
    id: string;
    label: string;
    moodDelta: number;
    tipDelta: number;
    reply: string;
  }[];
}

export const DIALOGUE_TEMPLATES: DialogueTemplate[] = [
  {
    id: 'ac_choice',
    archetypes: ['chatty', 'fragile', 'tourist'],
    question: 'Kaptan biraz sıcak oldu, ne yapalım?',
    options: [
      { id: 'ac', label: 'Klimayı Aç', moodDelta: 10, tipDelta: 22, reply: 'Oh be, ferahladık vallahi!' },
      { id: 'win', label: 'Camı Arala', moodDelta: 4, tipDelta: 10, reply: 'Temiz hava da iyi geldi.' },
    ],
  },
  {
    id: 'radio_choice',
    archetypes: ['chatty', 'tourist', 'rush'],
    question: 'Radyoyu değiştireyim mi abi?',
    options: [
      { id: 'pop', label: 'Türkçe Pop', moodDelta: 9, tipDelta: 18, reply: 'Hah işte bu şarkı harika!' },
      { id: 'nostalji', label: 'Nostalji', moodDelta: 11, tipDelta: 24, reply: 'Eskilerin tadı başka be!' },
      { id: 'mute', label: 'Sessiz', moodDelta: 6, tipDelta: 12, reply: 'Kafa dinlemek iyi oldu.' },
    ],
  },
  {
    id: 'route_choice',
    archetypes: ['rush', 'chatty'],
    question: 'Trafik açılıyor, hangi yoldan gidelim?',
    options: [
      { id: 'fast', label: 'Hızlı Şerit', moodDelta: 12, tipDelta: 30, reply: 'Aynen usta, sağa sola bakmadan yardır!' },
      { id: 'safe', label: 'Sakin Bulvar', moodDelta: 6, tipDelta: 14, reply: 'Haklısın, sağ salim varalım.' },
    ],
  },
  {
    id: 'cake_care',
    archetypes: ['fragile'],
    question: 'Köprüde rüzgâr var, pasta kaymasın!',
    options: [
      { id: 'slow', label: 'Hızı Düşür', moodDelta: 14, tipDelta: 35, reply: 'Çok düşüncelisin evladım, sağ olasın!' },
      { id: 'ok', label: 'Merak Etme', moodDelta: 5, tipDelta: 10, reply: 'Gözüm koltukta, aman dikkat.' },
    ],
  },
  {
    id: 'tourist_tip',
    archetypes: ['tourist'],
    question: 'Boğaz köprüsünden geçiyor muyuz?',
    options: [
      { id: 'info', label: 'Manzarayı Anlat', moodDelta: 15, tipDelta: 40, reply: 'Wow thank you! Five stars for you!' },
      { id: 'smile', label: 'El Salla & Gül', moodDelta: 8, tipDelta: 18, reply: 'Hahaha Turkish hospitality!' },
    ],
  },
  {
    id: 'football_talk',
    archetypes: ['chatty'],
    question: 'Sence bu akşamki derbiyi kim alır?',
    options: [
      { id: 'draw', label: 'Berabere Biter', moodDelta: 8, tipDelta: 15, reply: 'Mantıklı, kimse üzülmesin!' },
      { id: 'goals', label: 'Bol Gollü Olur', moodDelta: 12, tipDelta: 25, reply: 'İşte gerçek futbolsever kaptan!' },
    ],
  },
  {
    id: 'tea_break',
    archetypes: ['chatty', 'fragile'],
    question: 'Nöbetten sonra çay içebiliyor musun?',
    options: [
      { id: 'yes', label: 'Durakta Çay Şart', moodDelta: 10, tipDelta: 22, reply: 'Afiyet olsun, çay bahşişi benden!' },
      { id: 'grind', label: 'Ekmek Parası', moodDelta: 12, tipDelta: 28, reply: 'Allah yardımcın olsun usta!' },
    ],
  },
  {
    id: 'flight_check',
    archetypes: ['rush'],
    question: 'Yetişiriz değil mi? Kapı kapanacak!',
    options: [
      { id: 'trust', label: 'Bana Güven', moodDelta: 10, tipDelta: 26, reply: 'Güvendim kaptan, tam gaz!' },
      { id: 'honest', label: 'Radarlara Dikkat', moodDelta: 8, tipDelta: 20, reply: 'Doğru, ceza yemeyelim şimdi.' },
    ],
  },
];

export const DAILY_MISSION_POOL: Omit<DailyMission, 'progress' | 'claimed'>[] = [
  {
    id: 'm_rides_3',
    title: '3 Yolcu Bırak',
    description: 'Şehirde 3 seferi tamamla',
    metric: 'rides',
    target: 3,
    reward: 240,
  },
  {
    id: 'm_earn_500',
    title: '500 ₺ Kasa Yap',
    description: 'Seferlerden toplam 500 ₺ kazan',
    metric: 'earnings',
    target: 500,
    reward: 280,
  },
  {
    id: 'm_makas_5',
    title: '5 Makas At',
    description: 'Trafikte kıl payı 5 geçiş yap',
    metric: 'nearmiss',
    target: 5,
    reward: 220,
  },
  {
    id: 'm_perfect_2',
    title: '2 Kusursuz Sefer',
    description: '4.5★ üzeri 2 yolculuk bitir',
    metric: 'perfect_rides',
    target: 2,
    reward: 320,
  },
  {
    id: 'm_dist_5',
    title: '5 km Yol Yap',
    description: 'Yolcu ile toplam 5 km sür',
    metric: 'distance_km',
    target: 5,
    reward: 260,
  },
  {
    id: 'm_night_2',
    title: '2 Gece Seferi',
    description: 'Gece tarifesinde 2 yolcu bırak',
    metric: 'night_rides',
    target: 2,
    reward: 350,
  },
];
