import Link from 'next/link';
import { GameUploader } from '@/components/games/GameUploader';
import { listCustomGames } from '@/lib/customGames';

export const dynamic = 'force-dynamic';

export default async function GamesPage() {
  const games = await listCustomGames();

  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-8 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="text-xs font-semibold text-neon-cyan hover:underline">
            ← Ana sayfa
          </Link>
          <h1 className="mt-1 text-3xl font-black">Oyunlar</h1>
          <p className="mt-1 text-sm text-white/55">
            Kendi HTML oyununu yükle, listeden seç ve doğrudan oynat.
          </p>
        </div>
        <nav className="flex gap-2">
          <Link href="/hesap" className="btn-secondary">
            Hesabım
          </Link>
          <Link href="/play" className="btn-primary">
            Oyuna Katıl
          </Link>
        </nav>
      </header>

      <div className="mt-6 space-y-4">
        <GameUploader />

        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-white/45">
              Yüklenen oyunlar
            </h2>
            <span className="badge">{games.length}</span>
          </div>

          {games.length === 0 ? (
            <p className="mt-3 text-sm text-white/45">
              Henüz oyun yüklenmedi. Yukarıdan bir dosya seçerek ilk oyunu ekle.
            </p>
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
                    Oyna →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
