'use client';

import Link from 'next/link';
import { GameUploader } from '@/components/games/GameUploader';
import { useI18n } from '@/lib/i18n';

interface GameEntry {
  id: string;
  title: string;
  size: number;
  createdAt: string;
}

/** Oyunlar sayfasının içeriği: yükleme kutusu ve yüklenen oyun listesi. */
export function GamesBody({ games }: { games: GameEntry[] }) {
  const { t } = useI18n();

  return (
    <div className="mt-6 space-y-4">
      <GameUploader />

      <section className="card">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-widest text-white/45">
            {t('games.uploaded')}
          </h2>
          <span className="badge">{games.length}</span>
        </div>

        {games.length === 0 ? (
          <p className="mt-3 text-sm text-white/45">{t('games.none')}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {games.map((game) => (
              <li
                key={game.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-space-900/50 px-3 py-2"
              >
                <div>
                  <p className="text-sm font-semibold text-white/90">{game.title}</p>
                  <p className="text-[11px] text-white/40">
                    {new Date(game.createdAt).toLocaleString('tr-TR')} ·{' '}
                    {Math.max(1, Math.round(game.size / 1024))} KB
                  </p>
                </div>
                <Link href={`/oyun/${game.id}`} className="btn-primary px-3 py-1.5 text-xs">
                  {t('games.play')}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
