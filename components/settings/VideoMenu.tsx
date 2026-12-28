'use client';

import { useI18n } from '@/lib/i18n';
import { useVideoPrefs } from '@/lib/videoPrefs';

/** Video Ayarları: sağ üstteki ping/FPS göstergesini (HUD) yönetir. */
export function VideoMenu() {
  const { t } = useI18n();
  const { hud, showPing, showFps, setHud, setShowPing, setShowFps } = useVideoPrefs();

  return (
    <section className="card space-y-4" id="video-ayarlari">
      <div>
        <h2 className="text-lg font-black">🎬 {t('settings.video')}</h2>
        <p className="mt-1 text-xs text-white/50">{t('settings.videoSub')}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-space-900/40 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold">{t('settings.hud')}</span>
            <button
              type="button"
              aria-pressed={hud}
              className={hud ? 'btn-primary px-3 py-1 text-xs' : 'btn-secondary px-3 py-1 text-xs'}
              onClick={() => setHud(!hud)}
            >
              {hud ? t('settings.on') : t('settings.off')}
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-white/50">{t('settings.hudSub')}</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-space-900/40 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold">{t('settings.showFps')}</span>
            <button
              type="button"
              aria-pressed={showFps}
              className={showFps ? 'btn-primary px-3 py-1 text-xs' : 'btn-secondary px-3 py-1 text-xs'}
              onClick={() => setShowFps(!showFps)}
            >
              {showFps ? t('settings.on') : t('settings.off')}
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-white/50">{t('settings.showFpsSub')}</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-space-900/40 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold">{t('settings.showPing')}</span>
            <button
              type="button"
              aria-pressed={showPing}
              className={showPing ? 'btn-primary px-3 py-1 text-xs' : 'btn-secondary px-3 py-1 text-xs'}
              onClick={() => setShowPing(!showPing)}
            >
              {showPing ? t('settings.on') : t('settings.off')}
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-white/50">{t('settings.showPingSub')}</p>
        </div>
      </div>
    </section>
  );
}
