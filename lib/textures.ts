import * as THREE from 'three';

/**
 * Sahnelerde kullanılan prosedürel dokular (canvas ile üretilir, dosya indirmez).
 * Tarayıcı dışında (SSR) güvenli biçimde null döner.
 */

const cache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function finish(canvas: HTMLCanvasElement, repeatX: number, repeatY: number): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** Koyu zemin üzerine parlayan ızgara çizgileri. */
export function gridTexture(base: string, line: string, repeat = 4): THREE.CanvasTexture | null {
  const key = `grid:${base}:${line}:${repeat}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // hafif benek dokusu
  for (let i = 0; i < 400; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  ctx.strokeStyle = line;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = line;
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 256, 256);

  const texture = finish(canvas, repeat, repeat);
  cache.set(key, texture);
  return texture;
}

/** Bilim kurgu panel dokusu: çerçeveli, ışıklı paneller. */
export function panelTexture(base: string, accent: string, repeat = 1): THREE.CanvasTexture | null {
  const key = `panel:${base}:${accent}:${repeat}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.5;
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      ctx.strokeRect(col * 128 + 12, row * 128 + 12, 104, 104);
    }
  }
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = accent;
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      ctx.fillRect(col * 128 + 24, row * 128 + 24, 28, 6);
    }
  }
  ctx.globalAlpha = 1;

  const texture = finish(canvas, repeat, repeat);
  cache.set(key, texture);
  return texture;
}

/** Yıldızlar ve bulutsu benekleriyle uzay arka planı. */
export function starTexture(): THREE.CanvasTexture | null {
  const key = 'stars';
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = makeCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const gradient = ctx.createLinearGradient(0, 0, 512, 512);
  gradient.addColorStop(0, '#070b1d');
  gradient.addColorStop(0.5, '#101a45');
  gradient.addColorStop(1, '#1a0f33');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 260; i += 1) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const radius = Math.random() * 2.2 + 0.4;
    const alpha = Math.random() * 0.85 + 0.15;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [x, y, color] of [
    [120, 140, 'rgba(45,226,255,0.16)'],
    [400, 360, 'rgba(255,45,146,0.14)'],
  ] as const) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 130);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 130, y - 130, 260, 260);
  }

  const texture = finish(canvas, 1, 1);
  cache.set(key, texture);
  return texture;
}

/** Dalga çizgileri — deniz yüzeyi için. */
export function waveTexture(base: string, line: string, repeat = 6): THREE.CanvasTexture | null {
  const key = `wave:${base}:${line}:${repeat}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = line;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.35;
  for (let row = 0; row < 8; row += 1) {
    const y = row * 32 + 16;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 8) {
      const wy = y + Math.sin((x / 256) * Math.PI * 4 + row) * 5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const texture = finish(canvas, repeat, repeat);
  cache.set(key, texture);
  return texture;
}

/** Çim / toprak dokusu — adalar için. */
export function grassTexture(base = '#123a2a', accent = '#1f6b48', repeat = 3): THREE.CanvasTexture | null {
  const key = `grass:${base}:${accent}:${repeat}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i += 1) {
    ctx.fillStyle = Math.random() > 0.5 ? accent : 'rgba(255,255,255,0.05)';
    ctx.globalAlpha = Math.random() * 0.5;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 4);
  }
  ctx.globalAlpha = 1;

  const texture = finish(canvas, repeat, repeat);
  cache.set(key, texture);
  return texture;
}

/** Kaya / dağ dokusu: koyu zemin üzerinde benekler ve çatlak çizgileri. */
export function rockTexture(base: string, accent: string, repeat = 2): THREE.CanvasTexture | null {
  const key = `rock:${base}:${accent}:${repeat}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 140; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 4 + Math.random() * 18;
    ctx.globalAlpha = 0.08 + Math.random() * 0.14;
    ctx.fillStyle = Math.random() > 0.5 ? accent : '#000000';
    for (const ox of [0, -256, 256]) {
      for (const oy of [0, -256, 256]) {
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 14; i += 1) {
    let x = Math.random() * 256;
    let y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s += 1) {
      x += (Math.random() - 0.5) * 60;
      y += (Math.random() - 0.5) * 60;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const texture = finish(canvas, repeat, repeat);
  cache.set(key, texture);
  return texture;
}

/** Lav dokusu: koyu kabuk lekeleri üzerinde parlayan çatlaklar. */
export function lavaTexture(base = '#3a0d05', accent = '#ff7a18', repeat = 4): THREE.CanvasTexture | null {
  const key = `lava:${base}:${accent}:${repeat}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // koyu soğumuş kabuk adaları
  for (let i = 0; i < 60; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 8 + Math.random() * 16;
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = i % 3 === 0 ? '#1a0703' : '#2a0b05';
    for (const ox of [0, -256, 256]) {
      for (const oy of [0, -256, 256]) {
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // parlayan çatlak ağı
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i += 1) {
    let x = Math.random() * 256;
    let y = Math.random() * 256;
    ctx.strokeStyle = i % 2 ? accent : '#ffb020';
    ctx.lineWidth = 1.5 + Math.random() * 2;
    ctx.globalAlpha = 0.55 + Math.random() * 0.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s += 1) {
      x += (Math.random() - 0.5) * 70;
      y += (Math.random() - 0.5) * 70;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const texture = finish(canvas, repeat, repeat);
  cache.set(key, texture);
  return texture;
}

/** Kar / buz dokusu: açık zemin üzerinde parıltı benekleri. */
export function snowTexture(base = '#e8f6ff', accent = '#ffffff', repeat = 4): THREE.CanvasTexture | null {
  const key = `snow:${base}:${accent}:${repeat}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 120; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 6 + Math.random() * 20;
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = i % 3 === 0 ? accent : '#bfe9ff';
    for (const ox of [0, -256, 256]) {
      for (const oy of [0, -256, 256]) {
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = accent;
  for (let i = 0; i < 160; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  const texture = finish(canvas, repeat, repeat);
  cache.set(key, texture);
  return texture;
}

/** Kum dokusu: kum taneleri ve rüzgâr dalgaları. */
export function sandTexture(base = '#c98b3a', accent = '#e0a654', repeat = 4): THREE.CanvasTexture | null {
  const key = `sand:${base}:${accent}:${repeat}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = makeCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 600; i += 1) {
    ctx.fillStyle = Math.random() > 0.5 ? accent : '#a86f29';
    ctx.globalAlpha = Math.random() * 0.35;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.3;
  for (let row = 0; row < 6; row += 1) {
    const y = row * 42 + 20;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 8) {
      const wy = y + Math.sin((x / 256) * Math.PI * 2 + row * 1.3) * 6;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const texture = finish(canvas, repeat, repeat);
  cache.set(key, texture);
  return texture;
}

/** Gökyüzü dokusu: mavi gradyan üzerinde yumuşak bulutlar (Bulut Koşusu için). */
export function cloudSkyTexture(): THREE.CanvasTexture | null {
  const key = 'cloud-sky';
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = makeCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#3f7fe0');
  gradient.addColorStop(0.55, '#7fb4f2');
  gradient.addColorStop(1, '#d8ecff');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 26; i += 1) {
    const x = Math.random() * 512;
    const y = 120 + Math.random() * 320;
    const r = 26 + Math.random() * 46;
    for (const ox of [0, -512, 512]) {
      const glow = ctx.createRadialGradient(x + ox, y, 0, x + ox, y, r);
      glow.addColorStop(0, 'rgba(255,255,255,0.85)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x + ox - r, y - r, r * 2, r * 2);
    }
  }

  const texture = finish(canvas, 1, 1);
  cache.set(key, texture);
  return texture;
}

/** Karakter gövdesi için yumuşak çizgili desen. */
export function characterTexture(color: string, accent: string): THREE.CanvasTexture | null {
  const key = `char:${color}:${accent}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = makeCanvas(128, 128);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(0, 78, 128, 12);
  ctx.fillRect(0, 98, 128, 6);
  ctx.globalAlpha = 0.18;
  ctx.beginPath();
  ctx.arc(40, 34, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const texture = finish(canvas, 1, 1);
  cache.set(key, texture);
  return texture;
}
