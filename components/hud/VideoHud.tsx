'use client';

import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useVideoPrefs } from '@/lib/videoPrefs';

async function measurePing(): Promise<number | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const started = performance.now();
    const response = await fetch('/api/ping', { cache: 'no-store', signal: controller.signal });
    if (!response.ok) return null;
    return Math.max(1, Math.round(performance.now() - started));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Video HUD: sağ üstte anlık FPS (kare hızı) ve ping (gecikme) gösterir.
 * Göstergeye tıklayınca Video Ayarları paneli açılır.
 */
export function VideoHud() {
  const { t } = useI18n();
  const { hud, showPing, showFps, setHud, setShowPing, setShowFps } = useVideoPrefs();
  const [fps, setFps] = useState<number | null>(null);
  const [ping, setPing] = useState<number | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const [open, setOpen] = useState(false);

  // FPS ölçümü: her 500 ms'de kare sayısını hesapla.
  useEffect(() => {
    let raf = 0;
    let frames = 0;
    let last = performance.now();
    const loop = (now: number) => {
      frames += 1;
      if (now - last >= 500) {
        setFps(Math.round((frames * 1000) / (now - last)));
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const pingNow = useCallback(async () => {
    setMeasuring(true);
    const value = await measurePing();
    setPing(value);
    setMeasuring(false);
  }, []);

  // Ping ölçümü: HUD görünürken 4 saniyede bir.
  useEffect(() => {
    if (!hud && !open) return;
    void pingNow();
    const timer = setInterval(() => {
      if (!document.hidden) void pingNow();
    }, 4000);
    return () => clearInterval(timer);
  }, [hud, open, pingNow]);

  const pingColor =
    ping === null ? 'text-white/70' : ping < 100 ? 'text-neon-lime' : ping < 250 ? 'text-neon-amber' : 'text-neon-pink';

  return (
    <div className="pointer-events-none fixed right-2 top-2 z-[90] flex flex-col items-end gap-1.5 text-[11px] sm:right-3 sm:top-3">
      {hud && (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={t('hud.title')}
          title={t('hud.title')}
          className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 font-mono font-bold text-white/90 shadow-lg backdrop-blur transition hover:border-neon-cyan/60"
        >
          {showFps && (
            <span>
              🎞 {fps ?? '--'} <span className="font-sans text-white/50">{t('hud.fps')}</span>
            </span>
          )}
          {showPing && (
            <span className={pingColor}>
              📡 {ping === null ? '--' : ping} <span className="font-sans text-white/50">{t('hud.ping')}</span>
            </span>
          )}
          <span className="text-white/45">⚙</span>
        </button>
      )}

      {!hud && (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={t('hud.title')}
          title={t('hud.title')}
          className="pointer-events-auto rounded-full border border-white/15 bg-black/45 px-2 py-1 text-white/60 backdrop-blur transition hover:border-neon-cyan/60 hover:text-white"
        >
          🎛
        </button>
      )}

      {open && (
        <div className="pointer-events-auto w-60 rounded-2xl border border-white/15 bg-space-900/95 p-3 text-white shadow-2xl backdrop-blur">
          <div className="flex items-center justify-between">
            <p className="text-xs font-black">🎬 {t('settings.video')}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('hud.close')}
              className="rounded-lg px-1.5 py-0.5 text-xs text-white/55 transition hover:bg-white/10 hover:text-white"
            >
              ✕
            </button>
          </div>
          <div className="mt-2.5 space-y-2">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-[12px] text-white/85">
              <span>{t('settings.hud')}</span>
              <input
                type="checkbox"
                className="h-4 w-4 accent-cyan-400"
                checked={hud}
                onChange={(event) => setHud(event.target.checked)}
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-2 text-[12px] text-white/85">
              <span>{t('settings.showFps')}</span>
              <input
                type="checkbox"
                className="h-4 w-4 accent-cyan-400"
                checked={showFps}
                onChange={(event) => setShowFps(event.target.checked)}
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-2 text-[12px] text-white/85">
              <span>{t('settings.showPing')}</span>
              <input
                type="checkbox"
                className="h-4 w-4 accent-cyan-400"
                checked={showPing}
                onChange={(event) => setShowPing(event.target.checked)}
              />
            </label>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 font-mono text-[12px]">
            <span className="text-white/70">
              {fps ?? '--'} FPS · <span className={pingColor}>{ping === null ? '--' : ping} ms</span>
            </span>
            <button
              type="button"
              className="btn-secondary px-2 py-1 text-[10px]"
              disabled={measuring}
              onClick={() => void pingNow()}
            >
              {measuring ? t('hud.measuring') : t('hud.measure')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
