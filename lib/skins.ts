export interface SkinDefinition {
  id: string;
  name: string;
  /** Gövde rengi */
  color: string;
  /** Detay / aksesuar rengi */
  accent: string;
  /** 2D arayüzde kullanılan emoji */
  emoji: string;
  /** Karakterin 3D silueti */
  shape: 'capsule' | 'orb' | 'crystal' | 'blob';
  /** Baş üstü aksesuarı */
  hat: 'antenna' | 'crown' | 'ears' | 'none';
  /** PNG karakter: 2D arayüzde ve 3D sahnede gösterilen görsel adresi. */
  image?: string;
  /** Altınla satın alma fiyatı; 0 ise herkese açıktır. */
  price: number;
}

/**
 * Blooket tarzı sevimli karakter havuzu. Tümü prosedürel (dosyasız) üretilir,
 * bu yüzden sahne ekstra model indirmeden akıcı çalışır.
 */
const BASE_SKINS: SkinDefinition[] = [
  { id: 'astro', name: 'Astro', color: '#2de2ff', accent: '#0b3c5d', emoji: '👨‍🚀', shape: 'capsule', hat: 'antenna', price: 0 },
  { id: 'roxy', name: 'Roxy', color: '#ff2d92', accent: '#5c0b33', emoji: '🦊', shape: 'blob', hat: 'ears', price: 0 },
  { id: 'leo', name: 'Leo', color: '#ffb020', accent: '#6b3d00', emoji: '🦁', shape: 'capsule', hat: 'crown', price: 250 },
  { id: 'byte', name: 'Byte', color: '#a3ff12', accent: '#1f3d00', emoji: '🤖', shape: 'crystal', hat: 'antenna', price: 300 },
  { id: 'nina', name: 'Nina', color: '#9b6bff', accent: '#2a1066', emoji: '🦄', shape: 'orb', hat: 'crown', price: 400 },
  { id: 'tako', name: 'Tako', color: '#ff6b6b', accent: '#5c1010', emoji: '🐙', shape: 'blob', hat: 'none', price: 500 },
  { id: 'pixel', name: 'Pixel', color: '#3ddc84', accent: '#0b3b22', emoji: '🐸', shape: 'crystal', hat: 'ears', price: 650 },
  { id: 'nova', name: 'Nova', color: '#f5f7ff', accent: '#2b2f55', emoji: '👾', shape: 'orb', hat: 'antenna', price: 800 },
];

/** Kullanılabilir karakter sayısı. */
export const SKIN_COUNT = 175;

/** 175 karakterlik havuzu üretir: ilk 2 karakter ücretsiz, 173'ü altınla alınır. */
function buildSkins(): SkinDefinition[] {
  const list = [...BASE_SKINS];
  const prefixes = [
    'Yıldız', 'Ay', 'Güneş', 'Mars', 'Bulut', 'Ateş', 'Buz', 'Gölge', 'Şimşek', 'Rüzgâr',
    'Deniz', 'Orman', 'Kristal', 'Altın', 'Gümüş', 'Neon', 'Kozmik', 'Siber', 'Turbo', 'Lazer',
  ];
  const creatures = [
    ['Kedi', '🐱', '#f59e0b'],
    ['Köpek', '🐶', '#d97706'],
    ['Tilki', '🦊', '#f97316'],
    ['Baykuş', '🦉', '#92400e'],
    ['Ejder', '🐉', '#16a34a'],
    ['Robot', '🤖', '#38bdf8'],
    ['Ayı', '🐻', '#a16207'],
    ['Tavşan', '🐰', '#f472b6'],
    ['Kaplumbağa', '🐢', '#22c55e'],
    ['Penguen', '🐧', '#0ea5e9'],
    ['Aslan', '🦁', '#eab308'],
    ['Kartal', '🦅', '#64748b'],
    ['Panda', '🐼', '#e5e7eb'],
    ['Kurbağa', '🐸', '#84cc16'],
    ['Ahtapot', '🐙', '#fb7185'],
    ['Arı', '🐝', '#facc15'],
    ['Kelebek', '🦋', '#a78bfa'],
    ['Balina', '🐳', '#3b82f6'],
  ];
  const shapes: SkinDefinition['shape'][] = ['capsule', 'orb', 'crystal', 'blob'];
  const hats: SkinDefinition['hat'][] = ['antenna', 'crown', 'ears', 'none'];
  let index = 0;
  for (const prefix of prefixes) {
    for (const [creature, emoji, color] of creatures) {
      if (list.length >= SKIN_COUNT) return list;
      const i = index;
      index += 1;
      const accent = `#${((i * 2654435761) >>> 0).toString(16).padStart(8, '0').slice(2, 8)}`;
      list.push({
        id: `${prefix.toLocaleLowerCase('tr-TR')}-${creature.toLocaleLowerCase('tr-TR')}-${i}`.replace(/[^a-z0-9-]/g, 'x'),
        name: `${prefix} ${creature}`,
        color,
        accent,
        emoji,
        shape: shapes[i % shapes.length],
        hat: hats[(i + 1) % hats.length],
        // 173 karakterin tamamı altınla alınır; fiyat 150-1.900 arasıdır.
        price: 150 + ((i * 47) % 1750),
      });
    }
  }
  return list;
}

/**
 * Blooket tarzı sevimli karakter havuzu (175 karakter). Tümü prosedürel
 * (dosyasız) üretilir; ilk 2 karakter ücretsiz, kalanı altınla alınır.
 */
export const SKINS: SkinDefinition[] = buildSkins();

export const DEFAULT_SKIN = SKINS[0].id;

export const SKIN_SHAPES: Array<{ id: SkinDefinition['shape']; label: string }> = [
  { id: 'capsule', label: 'Kapsül' },
  { id: 'orb', label: 'Küre' },
  { id: 'crystal', label: 'Kristal' },
  { id: 'blob', label: 'Blob' },
];

export const SKIN_HATS: Array<{ id: SkinDefinition['hat']; label: string }> = [
  { id: 'antenna', label: 'Anten' },
  { id: 'crown', label: 'Taç' },
  { id: 'ears', label: 'Kulak' },
  { id: 'none', label: 'Yok' },
];

/** Öğrencinin kendi çizdiği karakter. */
export interface CustomSkin {
  shape: SkinDefinition['shape'];
  hat: SkinDefinition['hat'];
  color: string;
  accent: string;
}

export const DEFAULT_CUSTOM_SKIN: CustomSkin = {
  shape: 'capsule',
  hat: 'antenna',
  color: '#2de2ff',
  accent: '#0b3c5d',
};

export const CUSTOM_SKIN_PREFIX = 'custom|';
export const CUSTOM_SKIN_STORAGE_KEY = 'tubitak:customSkin';

/** PNG karakter: png|<https adresi veya data:image/png;base64,...> */
export const PNG_SKIN_PREFIX = 'png|';
export const PNG_SKIN_MAX_DATA_LENGTH = 80_000;
export const PNG_SKIN_MAX_URL_LENGTH = 800;

const HEX = /^#[0-9a-fA-F]{6}$/;

/** PNG karakter görselinin güvenli adresi; geçersizse null. */
export function decodePngSkin(id: string | null | undefined): string | null {
  if (!id || !id.startsWith(PNG_SKIN_PREFIX)) return null;
  const src = id.slice(PNG_SKIN_PREFIX.length);
  if (src.startsWith('data:image/png;base64,')) {
    return id.length <= PNG_SKIN_MAX_DATA_LENGTH && /^[A-Za-z0-9+/=]+$/.test(src.slice(22))
      ? src
      : null;
  }
  if (src.startsWith('https://') && id.length <= PNG_SKIN_MAX_URL_LENGTH) {
    return /^https:\/\/\S+$/.test(src) ? src : null;
  }
  return null;
}

export function encodePngSkin(src: string): string {
  return `${PNG_SKIN_PREFIX}${src}`;
}

/** Oyuncu karakteri alanı için güvenli değer: bilinen skin, çizilmiş karakter ya da PNG. */
export function normalizeSkinValue(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_SKIN;
  if (value.length > PNG_SKIN_MAX_DATA_LENGTH + 8) return DEFAULT_SKIN;
  if (SKINS.some((skin) => skin.id === value)) return value;
  if (decodeCustomSkin(value)) return value;
  if (decodePngSkin(value)) return value;
  return DEFAULT_SKIN;
}

/**
 * Karakteri tek bir metne sıkıştırır: custom|s:orb|c:2de2ff|a:0b3c5d|h:crown
 * Böylece seçilen karakter veritabanında ve lobide ek tablo olmadan taşınır.
 */
export function encodeCustomSkin(skin: CustomSkin): string {
  const shape = SKIN_SHAPES.some((s) => s.id === skin.shape) ? skin.shape : 'capsule';
  const hat = SKIN_HATS.some((h) => h.id === skin.hat) ? skin.hat : 'none';
  const color = HEX.test(skin.color) ? skin.color.slice(1).toLowerCase() : '2de2ff';
  const accent = HEX.test(skin.accent) ? skin.accent.slice(1).toLowerCase() : '0b3c5d';
  return `${CUSTOM_SKIN_PREFIX}s:${shape}|c:${color}|a:${accent}|h:${hat}`;
}

export function decodeCustomSkin(id: string | null | undefined): CustomSkin | null {
  if (!id || !id.startsWith(CUSTOM_SKIN_PREFIX)) return null;
  const fields: Record<string, string> = {};
  for (const part of id.slice(CUSTOM_SKIN_PREFIX.length).split('|')) {
    const [key, value] = part.split(':');
    if (key && value) fields[key] = value;
  }
  const shape = SKIN_SHAPES.find((s) => s.id === fields.s)?.id ?? 'capsule';
  const hat = SKIN_HATS.find((h) => h.id === fields.h)?.id ?? 'none';
  const color = `#${(fields.c ?? '2de2ff').replace(/[^0-9a-fA-F]/g, '').slice(0, 6)}`;
  const accent = `#${(fields.a ?? '0b3c5d').replace(/[^0-9a-fA-F]/g, '').slice(0, 6)}`;
  return {
    shape,
    hat,
    color: HEX.test(color) ? color : DEFAULT_CUSTOM_SKIN.color,
    accent: HEX.test(accent) ? accent : DEFAULT_CUSTOM_SKIN.accent,
  };
}

export function getSkin(id: string | null | undefined): SkinDefinition {
  const png = decodePngSkin(id);
  if (png && id) {
    return {
      id,
      name: 'PNG Karakter',
      emoji: '🖼️',
      color: '#2de2ff',
      accent: '#0b3c5d',
      shape: 'capsule',
      hat: 'none',
      image: png,
      price: 0,
    };
  }
  const custom = decodeCustomSkin(id);
  if (custom && id) {
    return {
      id,
      name: 'Kendi Karakterim',
      emoji: '🎨',
      color: custom.color,
      accent: custom.accent,
      shape: custom.shape,
      hat: custom.hat,
      price: 0,
    };
  }
  return SKINS.find((skin) => skin.id === id) ?? SKINS[0];
}
