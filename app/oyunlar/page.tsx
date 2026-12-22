import { listCustomGames } from '@/lib/customGames';
import { GamesHeader } from '@/components/games/GamesHeader';
import { GamesBody } from '@/components/games/GamesBody';

export const dynamic = 'force-dynamic';

export default async function GamesPage() {
  const games = await listCustomGames();

  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-8 sm:px-8">
      <GamesHeader />
      <GamesBody games={games} />
    </main>
  );
}
