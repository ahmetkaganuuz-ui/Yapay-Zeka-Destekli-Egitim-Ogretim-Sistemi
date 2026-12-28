'use client';

import Link from 'next/link';
import { KeybindMenu } from '@/components/settings/KeybindMenu';
import { AppearanceMenu } from '@/components/settings/AppearanceMenu';
import { VideoMenu } from '@/components/settings/VideoMenu';
import { useI18n } from '@/lib/i18n';

export default function SettingsPage() {
  const { t } = useI18n();

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="text-xs font-semibold text-neon-cyan hover:underline">
            ← {t('nav.home')}
          </Link>
          <h1 className="mt-1 text-3xl font-black">{t('settings.title')}</h1>
          <p className="mt-1 text-sm text-white/55">{t('settings.sub')}</p>
        </div>
        <Link href="/hesap" className="btn-secondary">
          {t('nav.account')}
        </Link>
      </header>

      <div className="mt-6 space-y-4">
        <AppearanceMenu />

        <VideoMenu />

        <KeybindMenu />

        <section className="card">
          <h2 className="text-sm font-bold text-white/80">{t('settings.howto')}</h2>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-white/55">
            <li>{t('settings.howto1')}</li>
            <li>{t('settings.howto2')}</li>
            <li>{t('settings.howto3')}</li>
            <li>{t('settings.howto4')}</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
