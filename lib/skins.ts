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
}

/**
 * Blooket tarzı sevimli karakter havuzu. Tümü prosedürel (dosyasız) üretilir,
 * bu yüzden sahne ekstra model indirmeden akıcı çalışır.
 */
export const SKINS: SkinDefinition[] = [
  { id: 'astro', name: 'Astro', color: '#2de2ff', accent: '#0b3c5d', emoji: '👨‍🚀', shape: 'capsule', hat: 'antenna' },
  { id: 'roxy', name: 'Roxy', color: '#ff2d92', accent: '#5c0b33', emoji: '🦊', shape: 'blob', hat: 'ears' },
  { id: 'leo', name: 'Leo', color: '#ffb020', accent: '#6b3d00', emoji: '🦁', shape: 'capsule', hat: 'crown' },
  { id: 'byte', name: 'Byte', color: '#a3ff12', accent: '#1f3d00', emoji: '🤖', shape: 'crystal', hat: 'antenna' },
  { id: 'nina', name: 'Nina', color: '#9b6bff', accent: '#2a1066', emoji: '🦄', shape: 'orb', hat: 'crown' },
  { id: 'tako', name: 'Tako', color: '#ff6b6b', accent: '#5c1010', emoji: '🐙', shape: 'blob', hat: 'none' },
  { id: 'pixel', name: 'Pixel', color: '#3ddc84', accent: '#0b3b22', emoji: '🐸', shape: 'crystal', hat: 'ears' },
  { id: 'nova', name: 'Nova', color: '#f5f7ff', accent: '#2b2f55', emoji: '👾', shape: 'orb', hat: 'antenna' },
];

export const DEFAULT_SKIN = SKINS[0].id;

export function getSkin(id: string | null | undefined): SkinDefinition {
  return SKINS.find((skin) => skin.id === id) ?? SKINS[0];
}
