'use client';

import Link from 'next/link';
import { DailyQuestion } from '@/components/home/DailyQuestion';
import { GameGallery } from '@/components/home/GameGallery';
import { ModeGallery } from '@/components/home/ModeGallery';
import { StreakBadge } from '@/components/home/StreakBadge';
import { TestGameButtons } from '@/components/home/TestGameButtons';
import { AppearanceMenu } from '@/components/settings/AppearanceMenu';
import { useI18n } from '@/lib/i18n';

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

      <section className="mt-14">
        <div className="max-w-3xl animate-fade-up">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge">{t('home.badge')}</span>
            <StreakBadge />
          </div>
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
        <DailyQuestion />
      </section>

      <GameGallery />

      <ModeGallery />

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-xs text-white/35">
        <span>{t('home.footer1')}</span>
        <span>{t('home.footer2')}</span>
      </footer>
    </main>
  );
}
