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

export function readGraphicsPrefs(): GraphicsPrefs {
  if (typeof window === 'undefined') return { highContrast: false, fpsMode: false };
  try {
    return {
      highContrast: window.localStorage.getItem(CONTRAST_KEY) === '1',
      fpsMode: window.localStorage.getItem(FPS_KEY) === '1',
    };
  } catch {
    return { highContrast: false, fpsMode: false };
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
