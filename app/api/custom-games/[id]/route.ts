import { errorJson, json, preflight } from '@/lib/api';
import { getCustomGame } from '@/lib/customGames';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    const game = await getCustomGame(params.id);
    if (!game) return errorJson('Oyun bulunamadı.', 404);
    return json(game);
  } catch (error) {
    return errorJson(error instanceof Error ? error.message : 'Oyun okunamadı.', 500);
  }
}
