'use client';

import { useEffect, useState } from 'react';

/** Sağ üstteki Video HUD (ping + FPS) tercihleri. Varsayılan: açık. */
export interface VideoPrefs {
  hud: boolean;
  showPing: boolean;
  showFps: boolean;
}

const HUD_KEY = 'yorunge:hud';
const PING_KEY = 'yorunge:hud-ping';
const FPS_KEY = 'yorunge:hud-fps';
const EVENT = 'yorunge:video';

const DEFAULTS: VideoPrefs = { hud: true, showPing: true, showFps: true };

export function readVideoPrefs(): VideoPrefs {
  if (typeof window === 'undefined') return DEFAULTS;
  try {
    return {
      hud: window.localStorage.getItem(HUD_KEY) !== '0',
      showPing: window.localStorage.getItem(PING_KEY) !== '0',
      showFps: window.localStorage.getItem(FPS_KEY) !== '0',
    };
  } catch {
    return DEFAULTS;
  }
}

export function writeVideoPrefs(prefs: VideoPrefs) {
  try {
    window.localStorage.setItem(HUD_KEY, prefs.hud ? '1' : '0');
    window.localStorage.setItem(PING_KEY, prefs.showPing ? '1' : '0');
    window.localStorage.setItem(FPS_KEY, prefs.showFps ? '1' : '0');
  } catch {
    // depolama kapalıysa oturum boyunca geçerli olur
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useVideoPrefs() {
  const [prefs, setPrefs] = useState<VideoPrefs>(DEFAULTS);

  useEffect(() => {
    const sync = () => setPrefs(readVideoPrefs());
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
    setHud: (value: boolean) => writeVideoPrefs({ ...readVideoPrefs(), hud: value }),
    setShowPing: (value: boolean) => writeVideoPrefs({ ...readVideoPrefs(), showPing: value }),
    setShowFps: (value: boolean) => writeVideoPrefs({ ...readVideoPrefs(), showFps: value }),
  };
}
