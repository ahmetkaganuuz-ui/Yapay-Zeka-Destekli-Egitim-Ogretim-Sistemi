import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCustomGame } from '@/lib/customGames';

export const dynamic = 'force-dynamic';

export default async function CustomGamePage({ params }: { params: { id: string } }) {
  const game = await getCustomGame(params.id);
  if (!game) notFound();

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/oyunlar" className="text-xs font-semibold text-neon-cyan hover:underline">
            ← Oyunlar
          </Link>
          <h1 className="mt-1 text-2xl font-black">{game.title}</h1>
          <p className="text-[11px] text-white/45">
            Yüklenen HTML oyunu · izole çerçevede çalışır
          </p>
        </div>
        <a
          href={`/oyun/${game.id}`}
          target="_blank"
          rel="noreferrer"
          className="btn-secondary px-3 py-1.5 text-xs"
        >
          Tam ekran ↗
        </a>
      </header>

      <iframe
        title={game.title}
        srcDoc={game.html}
        sandbox="allow-scripts allow-pointer-lock allow-forms allow-modals allow-popups"
        className="mt-4 h-[75vh] w-full rounded-2xl border border-white/10 bg-white"
      />
    </main>
  );
}
