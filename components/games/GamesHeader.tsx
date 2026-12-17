'use client';

import Link from 'next/link';
import { AppearanceMenu } from '@/components/settings/AppearanceMenu';
import { useI18n } from '@/lib/i18n';

/** Oyunlar sayfasının başlığı — dil seçimine göre çevrilir. */
export function GamesHeader() {
  const { t } = useI18n();

  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <Link href="/" className="text-xs font-semibold text-neon-cyan hover:underline">
          ← {t('nav.home')}
        </Link>
        <h1 className="mt-1 text-3xl font-black">{t('games.title')}</h1>
        <p className="mt-1 text-sm text-white/55">{t('games.sub')}</p>
      </div>
      <nav className="flex flex-wrap items-center gap-2">
        <AppearanceMenu compact />
        <Link href="/hesap" className="btn-secondary">
          {t('nav.account')}
        </Link>
        <Link href="/play" className="btn-primary">
          {t('nav.join')}
        </Link>
      </nav>
    </header>
  );
}
