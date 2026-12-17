/** Lobi bekleme ekranındaki 3D güneş sistemi için gezegen bilgileri. */
export interface PlanetInfo {
  id: string;
  name: string;
  color: string;
  /** 3D küre yarıçapı. */
  radius: number;
  /** Yörünge yarıçapı. */
  orbit: number;
  /** Yörünge hızı (radyan/sn). */
  speed: number;
  diameter: string;
  fact: string;
}

export const PLANETS: PlanetInfo[] = [
  {
    id: 'merkur',
    name: 'Merkür',
    color: '#b8b0a4',
    radius: 0.22,
    orbit: 2.4,
    speed: 1.4,
    diameter: '4.879 km',
    fact: "Güneş'e en yakın ve en küçük gezegendir. Bir günü 59 Dünya günü sürer.",
  },
  {
    id: 'venus',
    name: 'Venüs',
    color: '#e8b45a',
    radius: 0.3,
    orbit: 3.2,
    speed: 1.08,
    diameter: '12.104 km',
    fact: "Kalın karbondioksit atmosferi yüzünden Güneş Sistemi'nin en sıcak gezegenidir.",
  },
  {
    id: 'dunya',
    name: 'Dünya',
    color: '#3a8ee6',
    radius: 0.32,
    orbit: 4.1,
    speed: 0.85,
    diameter: '12.742 km',
    fact: 'Üzerinde yaşam olduğu bilinen tek gezegendir. Yüzeyinin %71’i su ile kaplıdır.',
  },
  {
    id: 'mars',
    name: 'Mars',
    color: '#c1502e',
    radius: 0.26,
    orbit: 5.0,
    speed: 0.65,
    diameter: '6.779 km',
    fact: 'Demir oksit tozu rengini kırmızı yapar. Güneş Sistemi’nin en yüksek dağı Olympus Mons buradadır.',
  },
  {
    id: 'jupiter',
    name: 'Jüpiter',
    color: '#d9a066',
    radius: 0.62,
    orbit: 6.4,
    speed: 0.42,
    diameter: '139.820 km',
    fact: 'Güneş Sistemi’nin en büyük gezegenidir. Büyük Kırmızı Leke yüzyıllardır süren bir fırtınadır.',
  },
  {
    id: 'saturn',
    name: 'Satürn',
    color: '#e6cf9a',
    radius: 0.54,
    orbit: 7.7,
    speed: 0.3,
    diameter: '116.460 km',
    fact: 'Buz ve kaya parçalarından oluşan geniş halkalarıyla tanınır. Yoğunluğu sudan azdır.',
  },
  {
    id: 'uranus',
    name: 'Uranüs',
    color: '#8fd8e0',
    radius: 0.42,
    orbit: 8.9,
    speed: 0.22,
    diameter: '50.724 km',
    fact: 'Yan yatmış ekseniyle adeta yuvarlanarak döner. Metan gazı ona mavi-yeşil rengini verir.',
  },
  {
    id: 'neptun',
    name: 'Neptün',
    color: '#3b5fd9',
    radius: 0.4,
    orbit: 10.0,
    speed: 0.16,
    diameter: '49.244 km',
    fact: 'Güneş’ten en uzak gezegendir. Rüzgârları saatte 2.000 km’yi aşabilir.',
  },
];
