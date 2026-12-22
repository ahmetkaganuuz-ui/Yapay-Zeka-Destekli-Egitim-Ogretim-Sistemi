'use client';

import Link from 'next/link';
import { AccountPanel } from '@/components/account/AccountPanel';
import { useI18n } from '@/lib/i18n';

export default function AccountPage() {
  const { t } = useI18n();

  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-8 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="text-xs font-semibold text-neon-cyan hover:underline">
            ← {t('nav.home')}
          </Link>
          <h1 className="mt-1 text-3xl font-black">{t('account.title')}</h1>
          <p className="mt-1 text-sm text-white/55">{t('account.sub')}</p>
        </div>
        <nav className="flex gap-2">
          <Link href="/ayarlar" className="btn-secondary">
            {t('nav.settings')}
          </Link>
          <Link href="/play" className="btn-primary">
            {t('nav.join')}
          </Link>
        </nav>
      </header>

      <div className="mt-6">
        <AccountPanel />
      </div>
    </main>
  );
}
