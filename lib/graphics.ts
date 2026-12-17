'use client';

import { useEffect, useState } from 'react';

export interface GraphicsPrefs {
  /** Yüksek kontrast (akıllı tahta / az gören öğrenciler için). */
  highContrast: boolean;
  /** Performans (FPS) modu: düşük çözünürlük, parçacık ve gölge yok. */
  fpsMode: boolean;
}

const CONTRAST_KEY = 'yorunge:contrast';
const FPS_KEY = 'yorunge:fps';
const EVENT = 'yorunge:graphics';

/** Zayıf cihaz sezgisi: az çekirdek veya az bellek varsa FPS modu varsayılan açılır. */
export function isWeakDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency ?? 0;
  const memory = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 0;
  return (cores > 0 && cores <= 2) || (memory > 0 && memory <= 2);
}

export function readGraphicsPrefs(): GraphicsPrefs {
  if (typeof window === 'undefined') return { highContrast: false, fpsMode: false };
  try {
    const storedFps = window.localStorage.getItem(FPS_KEY);
    return {
      highContrast: window.localStorage.getItem(CONTRAST_KEY) === '1',
      // Kullanıcı açıkça kapatmadıysa zayıf cihazlarda FPS modu açık başlar.
      fpsMode: storedFps === null ? isWeakDevice() : storedFps === '1',
    };
  } catch {
    return { highContrast: false, fpsMode: isWeakDevice() };
  }
}

export function applyGraphicsPrefs(prefs: GraphicsPrefs) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.contrast = prefs.highContrast ? 'high' : 'normal';
  document.documentElement.dataset.fps = prefs.fpsMode ? '1' : '0';
}

export function setStoredGraphicsPrefs(prefs: GraphicsPrefs) {
  try {
    window.localStorage.setItem(CONTRAST_KEY, prefs.highContrast ? '1' : '0');
    window.localStorage.setItem(FPS_KEY, prefs.fpsMode ? '1' : '0');
  } catch {
    // depolama kapalıysa oturum boyunca geçerli olur
  }
  applyGraphicsPrefs(prefs);
  window.dispatchEvent(new Event(EVENT));
}

export function useGraphics() {
  const [prefs, setPrefs] = useState<GraphicsPrefs>({ highContrast: false, fpsMode: false });

  useEffect(() => {
    const sync = () => {
      const stored = readGraphicsPrefs();
      setPrefs(stored);
      applyGraphicsPrefs(stored);
    };
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return {
    ...prefs,
    setHighContrast: (value: boolean) => setStoredGraphicsPrefs({ ...readGraphicsPrefs(), highContrast: value }),
    setFpsMode: (value: boolean) => setStoredGraphicsPrefs({ ...readGraphicsPrefs(), fpsMode: value }),
  };
}

/** Sahnelerde yalnızca FPS modu bilgisi gerektiğinde kısa yol. */
export function useFpsMode(): boolean {
  return useGraphics().fpsMode;
}
