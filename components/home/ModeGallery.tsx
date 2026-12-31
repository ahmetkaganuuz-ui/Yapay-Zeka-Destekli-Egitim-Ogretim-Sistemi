'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { startDemoGame } from '@/lib/demoGame';
import { useI18n } from '@/lib/i18n';
import type { GameMode } from '@/lib/types';

const TEST_QUIZ_ID = 'gunes-sistemi';
/** Kart şeridinin her saniye sağa kaydırılma süresi. */
const AUTO_SCROLL_MS = 1000;

interface ModeCard {
  mode: GameMode | 'quiz';
  icon: string;
  cover: string;
}

/** Ana sayfada gösterilen oynanabilir oyun modları. */
export const MODE_CARDS: ModeCard[] = [
  { mode: 'quiz', icon: '⚡', cover: 'from-violet-500/70 via-fuchsia-800/50 to-slate-900' },
  { mode: 'tower', icon: '🏗️', cover: 'from-cyan-500/70 via-blue-800/50 to-slate-900' },
  { mode: 'race', icon: '🚀', cover: 'from-fuchsia-500/70 via-purple-800/50 to-slate-900' },
  { mode: 'defense', icon: '🏰', cover: 'from-emerald-500/70 via-teal-800/50 to-slate-900' },
  { mode: 'volcano', icon: '🌋', cover: 'from-orange-500/70 via-red-800/50 to-slate-900' },
  { mode: 'submarine', icon: '🌊', cover: 'from-sky-500/70 via-blue-900/50 to-slate-900' },
  { mode: 'ice', icon: '❄️', cover: 'from-cyan-300/70 via-sky-700/50 to-slate-900' },
  { mode: 'cloud', icon: '☁️', cover: 'from-slate-300/60 via-indigo-600/50 to-slate-900' },
  { mode: 'desert', icon: '🐪', cover: 'from-amber-500/70 via-orange-800/50 to-slate-900' },
  { mode: 'station', icon: '🤝', cover: 'from-teal-500/70 via-emerald-800/50 to-slate-900' },
];

/**
 * Ana sayfadaki "Oyun Modları" bölümü: oyun galerisiyle aynı yatay kart
 * arayüzünü kullanır. Karta tıklayınca o modda demo oyun açılır.
 */
export function ModeGallery() {
  const { t } = useI18n();
  const router = useRouter();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const [busyMode, setBusyMode] = useState<GameMode | 'quiz' | null>(null);
  const [error, setError] = useState(false);

  // Şeridi her saniyede bir karta sağa kaydır; sona gelince başa döner.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      const el = scrollerRef.current;
      if (!el || pausedRef.current) return;
      const maxLeft = el.scrollWidth - el.clientWidth;
      if (maxLeft <= 4) return;
      const firstCard = el.firstElementChild as HTMLElement | null;
      const step = firstCard ? firstCard.offsetWidth + 16 : 210;
      const next = el.scrollLeft >= maxLeft - 8 ? 0 : Math.min(maxLeft, el.scrollLeft + step);
      el.scrollTo({ left: next, behavior: 'smooth' });
    }, AUTO_SCROLL_MS);
    return () => window.clearInterval(timer);
  }, []);

  const scrollBy = useCallback((direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * Math.max(240, Math.round(el.clientWidth * 0.8)),
      behavior: 'smooth',
    });
  }, []);

  async function play(mode: GameMode | 'quiz') {
    if (busyMode) return;
    setBusyMode(mode);
    setError(false);
    try {
      // Kahoot tarzı mod: 3D sahne arka planda kalır, soru ve renkli seçenekler ortada büyük görünür.
      const gameMode: GameMode = mode === 'quiz' ? 'tower' : mode;
      const { pinCode, hostToken } = await startDemoGame(TEST_QUIZ_ID, gameMode);
      router.push(`/play/${pinCode}?host=${hostToken}${mode === 'quiz' ? '&view=quiz' : ''}`);
    } catch {
      setBusyMode(null);
      setError(true);
    }
  }

  return (
    <section className="mt-10 animate-fade-up" aria-label={t('home.modes')}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/45">
            {t('home.modes')}
            <span className="badge">{t('home.galleryCount', { n: MODE_CARDS.length })}</span>
          </p>
          <p className="mt-1 text-sm text-white/55">{t('home.modesHint')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary h-9 w-9 px-0 py-0 text-base"
            onClick={() => scrollBy(-1)}
            aria-label={t('home.galleryPrev')}
          >
            ←
          </button>
          <button
            type="button"
            className="btn-secondary h-9 w-9 px-0 py-0 text-base"
            onClick={() => scrollBy(1)}
            aria-label={t('home.galleryNext')}
          >
            →
          </button>
        </div>
      </div>

      {error && <p className="mt-3 text-xs text-neon-pink">{t('home.galleryError')}</p>}

      <div
        ref={scrollerRef}
        onPointerEnter={() => {
          pausedRef.current = true;
        }}
        onPointerLeave={() => {
          pausedRef.current = false;
        }}
        onTouchStart={() => {
          pausedRef.current = true;
        }}
        onTouchEnd={() => {
          pausedRef.current = false;
        }}
        className="mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 pr-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {MODE_CARDS.map((item) => {
          const busy = busyMode === item.mode;
          return (
            <button
              key={item.mode}
              type="button"
              onClick={() => void play(item.mode)}
              disabled={busyMode !== null}
              className="group w-[190px] shrink-0 snap-start text-left transition disabled:opacity-60 sm:w-[210px]"
            >
              <div
                className={`relative aspect-[3/4] overflow-hidden rounded-[22px] border border-white/10 bg-gradient-to-br transition duration-300 group-hover:-translate-y-1 group-hover:brightness-110 ${item.cover}`}
              >
                <span
                  className="pointer-events-none absolute inset-0 opacity-40"
                  style={{
                    backgroundImage: 'radial-gradient(rgba(255,255,255,0.4) 1px, transparent 1px)',
                    backgroundSize: '14px 14px',
                  }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-6xl drop-shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition duration-300 group-hover:scale-110">
                  {item.icon}
                </span>
                <span className="absolute bottom-3 left-3 inline-flex items-center rounded-full bg-black/35 px-2.5 py-1 text-[10px] font-semibold text-white/85 backdrop-blur-sm">
                  {busy ? t('home.preparing') : `▶ ${t('home.try')}`}
                </span>
              </div>
              <p className="mt-2.5 line-clamp-2 text-sm font-bold leading-snug text-white/90">
                {item.mode === 'quiz' ? 'Kahoot Tarzı Hızlı Quiz' : t(`mode.${item.mode}`)}
              </p>
              <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-white/50">
                {item.mode === 'quiz'
                  ? '3D arka plan ortada büyük soru, renkli seçenekler ve sürpriz kutular.'
                  : t(`home.mode.${item.mode}`)}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
