'use client';

import { LANG_LABELS, setStoredLang, useI18n, type Lang } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { useGraphics } from '@/lib/graphics';
import { useSoundEnabled } from '@/lib/sounds';

/** Tema (karanlık/parlak) ve dil (TR/EN/DE) seçicileri. */
export function AppearanceMenu({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const { highContrast, fpsMode, setHighContrast, setFpsMode } = useGraphics();
  const { lang, t } = useI18n();
  const { enabled: soundOn, setEnabled: setSoundOn } = useSoundEnabled();

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <select
          aria-label={t('settings.lang')}
          className="rounded-lg border border-white/15 bg-space-900/60 px-2 py-1.5 text-[11px] font-bold text-white/85"
          value={lang}
          onChange={(event) => setStoredLang(event.target.value as Lang)}
        >
          {(['tr', 'en', 'de'] as Lang[]).map((code) => (
            <option key={code} value={code}>
              {code.toUpperCase()}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn-secondary px-2.5 py-1.5 text-xs"
          aria-label={t('settings.theme')}
          title={theme === 'dark' ? t('settings.light') : t('settings.dark')}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
      </div>
    );
  }

  return (
    <section className="card space-y-4">
      <div>
        <h2 className="text-lg font-black">{t('settings.appearance')}</h2>
        <p className="mt-1 text-xs text-white/50">{t('settings.appearanceSub')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="label">{t('settings.theme')}</p>
          <div className="flex gap-2">
            <button
              type="button"
              className={theme === 'dark' ? 'btn-primary flex-1' : 'btn-secondary flex-1'}
              onClick={() => setTheme('dark')}
            >
              {t('settings.dark')}
            </button>
            <button
              type="button"
              className={theme === 'light' ? 'btn-primary flex-1' : 'btn-secondary flex-1'}
              onClick={() => setTheme('light')}
            >
              {t('settings.light')}
            </button>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="language-select">
            {t('settings.lang')}
          </label>
          <select
            id="language-select"
            className="input"
            value={lang}
            onChange={(event) => setStoredLang(event.target.value as Lang)}
          >
            {(['tr', 'en', 'de'] as Lang[]).map((code) => (
              <option key={code} value={code}>
                {LANG_LABELS[code]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="border-t border-white/10 pt-4">
        <p className="text-xs font-bold uppercase tracking-widest text-white/45">
          {t('settings.access')}
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-space-900/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold">{t('settings.highContrast')}</span>
              <button
                type="button"
                aria-pressed={highContrast}
                className={highContrast ? 'btn-primary px-3 py-1 text-xs' : 'btn-secondary px-3 py-1 text-xs'}
                onClick={() => setHighContrast(!highContrast)}
              >
                {highContrast ? t('settings.on') : t('settings.off')}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-white/50">{t('settings.contrastSub')}</p>
          </div>

          <div className="rounded-xl border border-white/10 bg-space-900/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold">{t('settings.fps')}</span>
              <button
                type="button"
                aria-pressed={fpsMode}
                className={fpsMode ? 'btn-primary px-3 py-1 text-xs' : 'btn-secondary px-3 py-1 text-xs'}
                onClick={() => setFpsMode(!fpsMode)}
              >
                {fpsMode ? t('settings.on') : t('settings.off')}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-white/50">{t('settings.fpsSub')}</p>
          </div>

          <div className="rounded-xl border border-white/10 bg-space-900/40 p-3 sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold">🔊 {t('settings.sound')}</span>
              <button
                type="button"
                aria-pressed={soundOn}
                className={soundOn ? 'btn-primary px-3 py-1 text-xs' : 'btn-secondary px-3 py-1 text-xs'}
                onClick={() => setSoundOn(!soundOn)}
              >
                {soundOn ? t('settings.on') : t('settings.off')}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-white/50">{t('settings.soundSub')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
