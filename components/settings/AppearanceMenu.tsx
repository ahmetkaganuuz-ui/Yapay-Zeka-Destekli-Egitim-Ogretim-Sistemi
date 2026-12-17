'use client';

import { LANG_LABELS, setStoredLang, useI18n, type Lang } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

/** Tema (karanlık/parlak) ve dil (TR/EN/DE) seçicileri. */
export function AppearanceMenu({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const { lang, t } = useI18n();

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
    </section>
  );
}
