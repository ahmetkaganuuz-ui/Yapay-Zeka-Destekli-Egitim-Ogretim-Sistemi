'use client';

import Link from 'next/link';
import { TestGameButtons } from '@/components/home/TestGameButtons';
import { AppearanceMenu } from '@/components/settings/AppearanceMenu';
import { useI18n } from '@/lib/i18n';

const MODE_META = [
  {
    key: 'tower' as const,
    icon: '🏗️',
    accent: 'from-neon-cyan/20 to-transparent border-neon-cyan/30',
  },
  {
    key: 'race' as const,
    icon: '🚀',
    accent: 'from-neon-pink/20 to-transparent border-neon-pink/30',
  },
  {
    key: 'defense' as const,
    icon: '🏰',
    accent: 'from-neon-lime/20 to-transparent border-neon-lime/30',
  },
];

export default function HomePage() {
  const { t } = useI18n();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 py-8 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="animate-float-y flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-neon-cyan to-neon-lime text-lg font-black text-space-900">
            Y
          </span>
          <div>
            <p className="text-sm font-black tracking-widest text-white">YÖRÜNGE</p>
            <p className="text-[11px] text-white/50">{t('home.brandSub')}</p>
          </div>
        </div>
        <nav className="flex flex-wrap items-center gap-2">
          <AppearanceMenu compact />
          <Link href="/oyunlar" className="btn-secondary">
            {t('nav.games')}
          </Link>
          <Link href="/ayarlar" className="btn-secondary hidden sm:inline-flex">
            {t('nav.settings')}
          </Link>
          <Link href="/hesap" className="btn-secondary">
            {t('nav.account')}
          </Link>
          <Link href="/teacher" className="btn-secondary">
            {t('nav.teacher')}
          </Link>
          <Link href="/play" className="btn-primary">
            {t('nav.join')}
          </Link>
        </nav>
      </header>

      <section className="mt-14 grid flex-1 items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="animate-fade-up">
          <span className="badge">{t('home.badge')}</span>
          <h1 className="mt-5 text-4xl font-black leading-tight sm:text-5xl">
            {t('home.h1a')}
            <span className="animate-gradient-x bg-gradient-to-r from-neon-cyan via-white to-neon-pink bg-clip-text text-transparent">
              {' '}
              {t('home.h1b')}
            </span>
            .
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/65">{t('home.desc')}</p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/teacher" className="btn-primary px-6 py-3 text-base">
              {t('home.create')}
            </Link>
            <Link href="/play" className="btn-secondary px-6 py-3 text-base">
              {t('home.joinPin')}
            </Link>
          </div>

          <TestGameButtons />

          <p className="mt-6 text-sm text-white/45">{t('home.noLuck')}</p>
        </div>

        <div className="relative animate-fade-up">
          <div className="animate-pulse absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-neon-cyan/20 via-transparent to-neon-pink/20 blur-2xl" />
          <div className="relative card space-y-3">
            <p className="text-xs font-bold uppercase tracking-widest text-white/45">
              {t('home.modes')}
            </p>
            {MODE_META.map((mode, index) => (
              <div
                key={mode.key}
                className={`rounded-xl border bg-gradient-to-r p-4 transition hover:-translate-y-0.5 hover:brightness-110 ${mode.accent}`}
                style={{ animationDelay: `${index * 120}ms` }}
              >
                <p className="flex items-center gap-2 text-sm font-bold text-white">
                  <span className="animate-float-y text-lg" style={{ animationDelay: `${index * 0.7}s` }}>
                    {mode.icon}
                  </span>
                  {t(`mode.${mode.key}`)}
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-white/60">
                  {t(`home.mode.${mode.key}`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-xs text-white/35">
        <span>{t('home.footer1')}</span>
        <span>{t('home.footer2')}</span>
      </footer>
    </main>
  );
}
