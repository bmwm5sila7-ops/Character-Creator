export type HairStyle =
  | 'short'
  | 'spiky'
  | 'long'
  | 'bob'
  | 'ponytail'
  | 'mohawk'
  | 'bald';

export type EyebrowStyle = 'neutral' | 'determined' | 'cheerful' | 'surprised';
export type MouthStyle = 'smile' | 'neutral' | 'smirk' | 'open';

export type TopStyle = 'tshirt' | 'hoodie' | 'jacket' | 'armor' | 'coat';
export type BottomStyle = 'jeans' | 'cargo' | 'shorts' | 'skirt';
export type ShoeStyle = 'sneakers' | 'boots' | 'cyberboots' | 'loafers';

export type HeadwearStyle = 'none' | 'cap' | 'beanie' | 'headphones' | 'crown';
export type EyewearStyle = 'none' | 'glasses' | 'sunglasses' | 'visor';
export type BackGearStyle = 'none' | 'backpack' | 'cape' | 'jetpack';

export type LightingPreset = 'studio' | 'golden' | 'neon' | 'daylight';
export type BackgroundPreset = 'obsidian' | 'cybergrid' | 'slate' | 'midnight' | 'lightstudio';
export type CameraViewPreset = 'full' | 'front' | 'side' | 'back' | 'portrait';

export interface AvatarConfig {
  templateId: string;
  // Head & Face
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  eyeColor: string;
  eyeScale: number; // 0.75 - 1.30
  eyebrowStyle: EyebrowStyle;
  noseScale: number; // 0.75 - 1.30
  mouthStyle: MouthStyle;
  jawWidth: number; // 0.85 - 1.15

  // Proportions (safe anatomical ranges)
  height: number; // 0.85 - 1.18
  torsoWidth: number; // 0.82 - 1.22
  limbScale: number; // 0.85 - 1.20
  headScale: number; // 0.88 - 1.15

  // Clothing & Shoes
  topStyle: TopStyle;
  topColor: string;
  topAccentColor: string;
  bottomStyle: BottomStyle;
  bottomColor: string;
  shoeStyle: ShoeStyle;
  shoeColor: string;

  // Accessories
  headwear: HeadwearStyle;
  eyewear: EyewearStyle;
  backGear: BackGearStyle;
  accessoryColor: string;

  // Scene & Atmosphere
  lightingPreset: LightingPreset;
  backgroundPreset: BackgroundPreset;
  keyLightIntensity: number; // 0.5 - 2.2
  rimLightIntensity: number; // 0.2 - 2.2
  lightAngle: number; // 0 - 360 deg
}

export interface SavedProject {
  id: string;
  name: string;
  updatedAt: string;
  config: AvatarConfig;
}

export interface CharacterTemplate {
  id: string;
  name: string;
  subtitle: string;
  config: AvatarConfig;
}

export interface OutfitSet {
  id: string;
  name: string;
  subtitle: string;
  patch: Pick<
    AvatarConfig,
    | 'topStyle'
    | 'topColor'
    | 'topAccentColor'
    | 'bottomStyle'
    | 'bottomColor'
    | 'shoeStyle'
    | 'shoeColor'
    | 'headwear'
    | 'eyewear'
    | 'backGear'
    | 'accessoryColor'
  >;
}

export const SAFE_RANGES = {
  height: { min: 0.85, max: 1.18, step: 0.01 },
  torsoWidth: { min: 0.82, max: 1.22, step: 0.01 },
  limbScale: { min: 0.85, max: 1.2, step: 0.01 },
  headScale: { min: 0.88, max: 1.15, step: 0.01 },
  eyeScale: { min: 0.75, max: 1.3, step: 0.01 },
  noseScale: { min: 0.75, max: 1.3, step: 0.01 },
  jawWidth: { min: 0.85, max: 1.15, step: 0.01 },
  keyLightIntensity: { min: 0.5, max: 2.2, step: 0.05 },
  rimLightIntensity: { min: 0.2, max: 2.2, step: 0.05 },
  lightAngle: { min: 0, max: 360, step: 1 },
} as const;

export const SKIN_COLORS = [
  { label: 'Ochiq chinni', hex: '#f6d5be' },
  { label: 'Iliq bug‘doy', hex: '#e8b896' },
  { label: 'O‘rtacha zaytun', hex: '#d39b74' },
  { label: 'Oltin bronza', hex: '#b57b52' },
  { label: 'To‘q kashtan', hex: '#865336' },
  { label: 'Chuqur eben', hex: '#543324' },
];

export const HAIR_COLORS = [
  { label: 'Qora qarg‘a', hex: '#1c1e24' },
  { label: 'To‘q kashtan', hex: '#4a3123' },
  { label: 'Oltin sariq', hex: '#d6a24c' },
  { label: 'Mis qizil', hex: '#a8432b' },
  { label: 'Kumush oq', hex: '#d8dee9' },
  { label: 'Kiber ko‘k', hex: '#06b6d4' },
  { label: 'Binafsha', hex: '#8b5cf6' },
  { label: 'Zumrad', hex: '#10b981' },
];

export const EYE_COLORS = [
  { label: 'To‘q jigarrang', hex: '#4b3022' },
  { label: 'Moviy osmon', hex: '#2563eb' },
  { label: 'Zumrad yashil', hex: '#059669' },
  { label: 'Qahrabo', hex: '#d97706' },
  { label: 'Kumush kulrang', hex: '#64748b' },
  { label: 'Neon firuza', hex: '#06b6d4' },
  { label: 'Yoqut qizil', hex: '#dc2626' },
];

export const CLOTHING_COLORS = [
  { label: 'Grafit qora', hex: '#1e2430' },
  { label: 'Po‘lat kulrang', hex: '#475569' },
  { label: 'Oq bulut', hex: '#e2e8f0' },
  { label: 'Kiber firuza', hex: '#0891b2' },
  { label: 'Qahrabo oltin', hex: '#d97706' },
  { label: 'Alvon qizil', hex: '#dc2626' },
  { label: 'Tungi ko‘k', hex: '#1d4ed8' },
  { label: 'Zumrad yashil', hex: '#047857' },
  { label: 'Binafsha', hex: '#7c3aed' },
  { label: 'Qum xaki', hex: '#78716c' },
];

export const HAIR_OPTIONS: { id: HairStyle; label: string }[] = [
  { id: 'short', label: 'Qisqa klassik' },
  { id: 'spiky', label: 'Tikanli' },
  { id: 'long', label: 'Uzun to‘lqinli' },
  { id: 'bob', label: 'Kare' },
  { id: 'ponytail', label: 'Quyruq' },
  { id: 'mohawk', label: 'Irokez' },
  { id: 'bald', label: 'Sochsiz' },
];

export const EYEBROW_OPTIONS: { id: EyebrowStyle; label: string }[] = [
  { id: 'neutral', label: 'Neytral' },
  { id: 'determined', label: 'Jiddiy' },
  { id: 'cheerful', label: 'Quvnoq' },
  { id: 'surprised', label: 'Hayron' },
];

export const MOUTH_OPTIONS: { id: MouthStyle; label: string }[] = [
  { id: 'smile', label: 'Tabassum' },
  { id: 'neutral', label: 'Sokin' },
  { id: 'smirk', label: 'Ishonchli' },
  { id: 'open', label: 'Hayrat' },
];

export const TOP_OPTIONS: { id: TopStyle; label: string }[] = [
  { id: 'tshirt', label: 'Futbolka' },
  { id: 'hoodie', label: 'Xudi' },
  { id: 'jacket', label: 'Kurtka' },
  { id: 'armor', label: 'Kiber-zirh' },
  { id: 'coat', label: 'Uzun plash' },
];

export const BOTTOM_OPTIONS: { id: BottomStyle; label: string }[] = [
  { id: 'jeans', label: 'Jinsi shim' },
  { id: 'cargo', label: 'Kargo shim' },
  { id: 'shorts', label: 'Shorti' },
  { id: 'skirt', label: 'Plisse yubka' },
];

export const SHOE_OPTIONS: { id: ShoeStyle; label: string }[] = [
  { id: 'sneakers', label: 'Krossovka' },
  { id: 'boots', label: 'Etik' },
  { id: 'cyberboots', label: 'Kiber-etik' },
  { id: 'loafers', label: 'Klassik tufli' },
];

export const HEADWEAR_OPTIONS: { id: HeadwearStyle; label: string }[] = [
  { id: 'none', label: 'Yo‘q' },
  { id: 'cap', label: 'Kepka' },
  { id: 'beanie', label: 'Bini qalpoq' },
  { id: 'headphones', label: 'Quloqchin' },
  { id: 'crown', label: 'Toj' },
];

export const EYEWEAR_OPTIONS: { id: EyewearStyle; label: string }[] = [
  { id: 'none', label: 'Yo‘q' },
  { id: 'glasses', label: 'Ko‘zoynak' },
  { id: 'sunglasses', label: 'Quyosh ko‘zoynagi' },
  { id: 'visor', label: 'Kiber-vizor' },
];

export const BACKGEAR_OPTIONS: { id: BackGearStyle; label: string }[] = [
  { id: 'none', label: 'Yo‘q' },
  { id: 'backpack', label: 'Ryukzak' },
  { id: 'cape', label: 'Yopinchiq' },
  { id: 'jetpack', label: 'Reaktiv ranets' },
];

export const LIGHTING_OPTIONS: { id: LightingPreset; label: string; desc: string }[] = [
  { id: 'studio', label: 'Studiya', desc: 'Muvozanatli 3 nuqtali nur' },
  { id: 'golden', label: 'Oltin soat', desc: 'Iliq quyosh va uzun soya' },
  { id: 'neon', label: 'Neon tun', desc: 'Sovuq firuza va dramatik kontur' },
  { id: 'daylight', label: 'Kunduzgi', desc: 'Yorqin neytral kunduz nuri' },
];

export const BACKGROUND_OPTIONS: {
  id: BackgroundPreset;
  label: string;
  color: string;
  fogColor: string;
  ringColor: string;
  isLight?: boolean;
}[] = [
  {
    id: 'obsidian',
    label: 'Obsidian',
    color: '#0b0e14',
    fogColor: '#0b0e14',
    ringColor: '#f59e0b',
  },
  {
    id: 'cybergrid',
    label: 'Kiber-Tor',
    color: '#09111e',
    fogColor: '#09111e',
    ringColor: '#06b6d4',
  },
  {
    id: 'slate',
    label: 'Grafit',
    color: '#1b2230',
    fogColor: '#1b2230',
    ringColor: '#94a3b8',
  },
  {
    id: 'midnight',
    label: 'Tungi osmon',
    color: '#120f24',
    fogColor: '#120f24',
    ringColor: '#8b5cf6',
  },
  {
    id: 'lightstudio',
    label: 'Yorug‘ studiya',
    color: '#d4dce7',
    fogColor: '#d4dce7',
    ringColor: '#334155',
    isLight: true,
  },
];

export const CHARACTER_TEMPLATES: CharacterTemplate[] = [
  {
    id: 'cyber-scout',
    name: 'Kiber-Razvedkachi',
    subtitle: 'Taktik kurtka va vizor',
    config: {
      templateId: 'cyber-scout',
      skinColor: '#e8b896',
      hairStyle: 'spiky',
      hairColor: '#1c1e24',
      eyeColor: '#06b6d4',
      eyeScale: 1.04,
      eyebrowStyle: 'determined',
      noseScale: 0.96,
      mouthStyle: 'smirk',
      jawWidth: 1.0,
      height: 1.02,
      torsoWidth: 1.04,
      limbScale: 1.0,
      headScale: 1.0,
      topStyle: 'jacket',
      topColor: '#1e2430',
      topAccentColor: '#0891b2',
      bottomStyle: 'cargo',
      bottomColor: '#293241',
      shoeStyle: 'cyberboots',
      shoeColor: '#1e2430',
      headwear: 'none',
      eyewear: 'visor',
      backGear: 'jetpack',
      accessoryColor: '#06b6d4',
      lightingPreset: 'neon',
      backgroundPreset: 'cybergrid',
      keyLightIntensity: 1.35,
      rimLightIntensity: 1.45,
      lightAngle: 42,
    },
  },
  {
    id: 'forest-ranger',
    name: 'O‘rmon Posboni',
    subtitle: 'Yopinchiq va sayohat jihozlari',
    config: {
      templateId: 'forest-ranger',
      skinColor: '#d39b74',
      hairStyle: 'long',
      hairColor: '#4a3123',
      eyeColor: '#059669',
      eyeScale: 1.0,
      eyebrowStyle: 'neutral',
      noseScale: 1.0,
      mouthStyle: 'smile',
      jawWidth: 0.96,
      height: 1.0,
      torsoWidth: 0.98,
      limbScale: 0.96,
      headScale: 1.0,
      topStyle: 'coat',
      topColor: '#047857',
      topAccentColor: '#d97706',
      bottomStyle: 'jeans',
      bottomColor: '#3f352c',
      shoeStyle: 'boots',
      shoeColor: '#5c3a21',
      headwear: 'none',
      eyewear: 'none',
      backGear: 'cape',
      accessoryColor: '#065f46',
      lightingPreset: 'golden',
      backgroundPreset: 'obsidian',
      keyLightIntensity: 1.4,
      rimLightIntensity: 1.0,
      lightAngle: 55,
    },
  },
  {
    id: 'astro-pilot',
    name: 'Koinot Uchuvchisi',
    subtitle: 'Zirhlangan uchish kostyumi',
    config: {
      templateId: 'astro-pilot',
      skinColor: '#b57b52',
      hairStyle: 'short',
      hairColor: '#1c1e24',
      eyeColor: '#d97706',
      eyeScale: 1.02,
      eyebrowStyle: 'determined',
      noseScale: 1.02,
      mouthStyle: 'neutral',
      jawWidth: 1.05,
      height: 1.05,
      torsoWidth: 1.08,
      limbScale: 1.05,
      headScale: 0.98,
      topStyle: 'armor',
      topColor: '#e2e8f0',
      topAccentColor: '#d97706',
      bottomStyle: 'cargo',
      bottomColor: '#475569',
      shoeStyle: 'cyberboots',
      shoeColor: '#e2e8f0',
      headwear: 'headphones',
      eyewear: 'none',
      backGear: 'jetpack',
      accessoryColor: '#f59e0b',
      lightingPreset: 'studio',
      backgroundPreset: 'slate',
      keyLightIntensity: 1.35,
      rimLightIntensity: 1.1,
      lightAngle: 35,
    },
  },
  {
    id: 'street-artist',
    name: 'Ko‘cha Rassomi',
    subtitle: 'Keng xudi va krossovka',
    config: {
      templateId: 'street-artist',
      skinColor: '#f6d5be',
      hairStyle: 'bob',
      hairColor: '#a8432b',
      eyeColor: '#2563eb',
      eyeScale: 1.08,
      eyebrowStyle: 'cheerful',
      noseScale: 0.92,
      mouthStyle: 'smile',
      jawWidth: 0.92,
      height: 0.97,
      torsoWidth: 0.95,
      limbScale: 0.96,
      headScale: 1.03,
      topStyle: 'hoodie',
      topColor: '#dc2626',
      topAccentColor: '#e2e8f0',
      bottomStyle: 'jeans',
      bottomColor: '#1e2430',
      shoeStyle: 'sneakers',
      shoeColor: '#e2e8f0',
      headwear: 'cap',
      eyewear: 'sunglasses',
      backGear: 'backpack',
      accessoryColor: '#f59e0b',
      lightingPreset: 'daylight',
      backgroundPreset: 'obsidian',
      keyLightIntensity: 1.25,
      rimLightIntensity: 0.95,
      lightAngle: 48,
    },
  },
  {
    id: 'academy-mage',
    name: 'Akademiya Sehrgari',
    subtitle: 'Plash, ko‘zoynak va toj',
    config: {
      templateId: 'academy-mage',
      skinColor: '#865336',
      hairStyle: 'ponytail',
      hairColor: '#d8dee9',
      eyeColor: '#8b5cf6',
      eyeScale: 1.05,
      eyebrowStyle: 'cheerful',
      noseScale: 0.95,
      mouthStyle: 'smirk',
      jawWidth: 0.95,
      height: 1.01,
      torsoWidth: 0.96,
      limbScale: 0.95,
      headScale: 1.0,
      topStyle: 'coat',
      topColor: '#1d4ed8',
      topAccentColor: '#f59e0b',
      bottomStyle: 'skirt',
      bottomColor: '#1e2430',
      shoeStyle: 'loafers',
      shoeColor: '#1e2430',
      headwear: 'crown',
      eyewear: 'glasses',
      backGear: 'cape',
      accessoryColor: '#f59e0b',
      lightingPreset: 'studio',
      backgroundPreset: 'midnight',
      keyLightIntensity: 1.3,
      rimLightIntensity: 1.25,
      lightAngle: 40,
    },
  },
];

export const OUTFIT_SETS: OutfitSet[] = [
  {
    id: 'casual-sport',
    name: 'Kundalik Sport',
    subtitle: 'Xudi, jinsi va krossovka',
    patch: {
      topStyle: 'hoodie',
      topColor: '#1d4ed8',
      topAccentColor: '#e2e8f0',
      bottomStyle: 'jeans',
      bottomColor: '#1e2430',
      shoeStyle: 'sneakers',
      shoeColor: '#e2e8f0',
      headwear: 'cap',
      eyewear: 'none',
      backGear: 'backpack',
      accessoryColor: '#f59e0b',
    },
  },
  {
    id: 'cyber-tactical',
    name: 'Kiber-Taktik',
    subtitle: 'Zirh, kargo va vizor',
    patch: {
      topStyle: 'armor',
      topColor: '#1e2430',
      topAccentColor: '#06b6d4',
      bottomStyle: 'cargo',
      bottomColor: '#1e2430',
      shoeStyle: 'cyberboots',
      shoeColor: '#0f172a',
      headwear: 'none',
      eyewear: 'visor',
      backGear: 'jetpack',
      accessoryColor: '#06b6d4',
    },
  },
  {
    id: 'expedition',
    name: 'Sayohat To‘plami',
    subtitle: 'Kurtka, kargo va etik',
    patch: {
      topStyle: 'jacket',
      topColor: '#78716c',
      topAccentColor: '#d97706',
      bottomStyle: 'cargo',
      bottomColor: '#3f352c',
      shoeStyle: 'boots',
      shoeColor: '#4a3123',
      headwear: 'beanie',
      eyewear: 'sunglasses',
      backGear: 'backpack',
      accessoryColor: '#d97706',
    },
  },
  {
    id: 'classic-formal',
    name: 'Klassik Akademik',
    subtitle: 'Uzun plash va tufli',
    patch: {
      topStyle: 'coat',
      topColor: '#1e2430',
      topAccentColor: '#d97706',
      bottomStyle: 'jeans',
      bottomColor: '#111827',
      shoeStyle: 'loafers',
      shoeColor: '#1c1917',
      headwear: 'none',
      eyewear: 'glasses',
      backGear: 'none',
      accessoryColor: '#d97706',
    },
  },
  {
    id: 'summer-vibe',
    name: 'Yozgi Erkinlik',
    subtitle: 'Futbolka, shorti va quloqchin',
    patch: {
      topStyle: 'tshirt',
      topColor: '#0891b2',
      topAccentColor: '#f8fafc',
      bottomStyle: 'shorts',
      bottomColor: '#475569',
      shoeStyle: 'sneakers',
      shoeColor: '#f8fafc',
      headwear: 'headphones',
      eyewear: 'sunglasses',
      backGear: 'none',
      accessoryColor: '#06b6d4',
    },
  },
];

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = structuredClone(
  CHARACTER_TEMPLATES[0].config,
);

function clamp(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.min(max, Math.max(min, n));
}

function pickEnum<T extends string>(
  val: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof val === 'string' && (allowed as readonly string[]).includes(val)
    ? (val as T)
    : fallback;
}

function pickHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())) {
    return val.trim().toLowerCase();
  }
  return fallback;
}

export function sanitizeAvatarConfig(raw: unknown): AvatarConfig {
  const d = DEFAULT_AVATAR_CONFIG;
  if (!raw || typeof raw !== 'object') {
    return structuredClone(d);
  }
  const obj = raw as Record<string, unknown>;

  return {
    templateId: typeof obj.templateId === 'string' ? obj.templateId : d.templateId,
    skinColor: pickHex(obj.skinColor, d.skinColor),
    hairStyle: pickEnum(
      obj.hairStyle,
      ['short', 'spiky', 'long', 'bob', 'ponytail', 'mohawk', 'bald'],
      d.hairStyle,
    ),
    hairColor: pickHex(obj.hairColor, d.hairColor),
    eyeColor: pickHex(obj.eyeColor, d.eyeColor),
    eyeScale: clamp(obj.eyeScale, SAFE_RANGES.eyeScale.min, SAFE_RANGES.eyeScale.max, d.eyeScale),
    eyebrowStyle: pickEnum(
      obj.eyebrowStyle,
      ['neutral', 'determined', 'cheerful', 'surprised'],
      d.eyebrowStyle,
    ),
    noseScale: clamp(
      obj.noseScale,
      SAFE_RANGES.noseScale.min,
      SAFE_RANGES.noseScale.max,
      d.noseScale,
    ),
    mouthStyle: pickEnum(
      obj.mouthStyle,
      ['smile', 'neutral', 'smirk', 'open'],
      d.mouthStyle,
    ),
    jawWidth: clamp(obj.jawWidth, SAFE_RANGES.jawWidth.min, SAFE_RANGES.jawWidth.max, d.jawWidth),

    height: clamp(obj.height, SAFE_RANGES.height.min, SAFE_RANGES.height.max, d.height),
    torsoWidth: clamp(
      obj.torsoWidth,
      SAFE_RANGES.torsoWidth.min,
      SAFE_RANGES.torsoWidth.max,
      d.torsoWidth,
    ),
    limbScale: clamp(
      obj.limbScale,
      SAFE_RANGES.limbScale.min,
      SAFE_RANGES.limbScale.max,
      d.limbScale,
    ),
    headScale: clamp(
      obj.headScale,
      SAFE_RANGES.headScale.min,
      SAFE_RANGES.headScale.max,
      d.headScale,
    ),

    topStyle: pickEnum(
      obj.topStyle,
      ['tshirt', 'hoodie', 'jacket', 'armor', 'coat'],
      d.topStyle,
    ),
    topColor: pickHex(obj.topColor, d.topColor),
    topAccentColor: pickHex(obj.topAccentColor, d.topAccentColor),
    bottomStyle: pickEnum(
      obj.bottomStyle,
      ['jeans', 'cargo', 'shorts', 'skirt'],
      d.bottomStyle,
    ),
    bottomColor: pickHex(obj.bottomColor, d.bottomColor),
    shoeStyle: pickEnum(
      obj.shoeStyle,
      ['sneakers', 'boots', 'cyberboots', 'loafers'],
      d.shoeStyle,
    ),
    shoeColor: pickHex(obj.shoeColor, d.shoeColor),

    headwear: pickEnum(
      obj.headwear,
      ['none', 'cap', 'beanie', 'headphones', 'crown'],
      d.headwear,
    ),
    eyewear: pickEnum(
      obj.eyewear,
      ['none', 'glasses', 'sunglasses', 'visor'],
      d.eyewear,
    ),
    backGear: pickEnum(
      obj.backGear,
      ['none', 'backpack', 'cape', 'jetpack'],
      d.backGear,
    ),
    accessoryColor: pickHex(obj.accessoryColor, d.accessoryColor),

    lightingPreset: pickEnum(
      obj.lightingPreset,
      ['studio', 'golden', 'neon', 'daylight'],
      d.lightingPreset,
    ),
    backgroundPreset: pickEnum(
      obj.backgroundPreset,
      ['obsidian', 'cybergrid', 'slate', 'midnight', 'lightstudio'],
      d.backgroundPreset,
    ),
    keyLightIntensity: clamp(
      obj.keyLightIntensity,
      SAFE_RANGES.keyLightIntensity.min,
      SAFE_RANGES.keyLightIntensity.max,
      d.keyLightIntensity,
    ),
    rimLightIntensity: clamp(
      obj.rimLightIntensity,
      SAFE_RANGES.rimLightIntensity.min,
      SAFE_RANGES.rimLightIntensity.max,
      d.rimLightIntensity,
    ),
    lightAngle: clamp(
      obj.lightAngle,
      SAFE_RANGES.lightAngle.min,
      SAFE_RANGES.lightAngle.max,
      d.lightAngle,
    ),
  };
}

function randomItem<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateRandomAvatarConfig(current: AvatarConfig): AvatarConfig {
  const hair = randomItem(HAIR_OPTIONS).id;
  const top = randomItem(TOP_OPTIONS).id;
  const bottom = randomItem(BOTTOM_OPTIONS).id;
  const shoe = randomItem(SHOE_OPTIONS).id;
  const headwear = Math.random() > 0.35 ? randomItem(HEADWEAR_OPTIONS).id : 'none';
  const eyewear = Math.random() > 0.45 ? randomItem(EYEWEAR_OPTIONS).id : 'none';
  const backGear = Math.random() > 0.4 ? randomItem(BACKGEAR_OPTIONS).id : 'none';

  return {
    ...current,
    templateId: 'custom',
    skinColor: randomItem(SKIN_COLORS).hex,
    hairStyle: hair,
    hairColor: randomItem(HAIR_COLORS).hex,
    eyeColor: randomItem(EYE_COLORS).hex,
    eyeScale: Number((0.88 + Math.random() * 0.28).toFixed(2)),
    eyebrowStyle: randomItem(EYEBROW_OPTIONS).id,
    noseScale: Number((0.85 + Math.random() * 0.3).toFixed(2)),
    mouthStyle: randomItem(MOUTH_OPTIONS).id,
    jawWidth: Number((0.9 + Math.random() * 0.2).toFixed(2)),
    height: Number((0.92 + Math.random() * 0.18).toFixed(2)),
    torsoWidth: Number((0.9 + Math.random() * 0.22).toFixed(2)),
    limbScale: Number((0.9 + Math.random() * 0.2).toFixed(2)),
    headScale: Number((0.94 + Math.random() * 0.14).toFixed(2)),
    topStyle: top,
    topColor: randomItem(CLOTHING_COLORS).hex,
    topAccentColor: randomItem(CLOTHING_COLORS).hex,
    bottomStyle: bottom,
    bottomColor: randomItem(CLOTHING_COLORS).hex,
    shoeStyle: shoe,
    shoeColor: randomItem(CLOTHING_COLORS).hex,
    headwear,
    eyewear,
    backGear,
    accessoryColor: randomItem(CLOTHING_COLORS).hex,
  };
}
