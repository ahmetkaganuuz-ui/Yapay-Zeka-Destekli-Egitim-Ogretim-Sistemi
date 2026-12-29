import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { MAX_GAME_HTML_BYTES, createCustomGame, listCustomGames } from '@/lib/customGames';
import { currentAccountId } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

export async function GET() {
  try {
    return json({ games: await listCustomGames() });
  } catch (error) {
    return errorJson(error instanceof Error ? error.message : 'Oyunlar okunamadı.', 500);
  }
}

interface UploadBody {
  title?: string;
  html?: string;
}

export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`custom-game:${clientKey(request)}`, 15, 60_000);
  if (!limit.ok) {
    return errorJson('Çok fazla oyun yükleme. Lütfen biraz bekleyin.', 429, {
      'Retry-After': String(limit.retryAfterSec),
    });
  }

  let body: UploadBody;
  try {
    body = (await request.json()) as UploadBody;
  } catch {
    return errorJson('Geçersiz istek gövdesi.');
  }

  const title = String(body.title ?? '').trim().slice(0, 80);
  const html = typeof body.html === 'string' ? body.html : '';

  if (title.length < 1) return errorJson('Oyun adı gerekli.');
  if (html.trim().length === 0) return errorJson('Dosya boş görünüyor.');
  if (Buffer.byteLength(html, 'utf8') > MAX_GAME_HTML_BYTES) {
    return errorJson('Dosya çok büyük (en fazla 512 KB).');
  }

  try {
    const game = await createCustomGame({ title, html, accountId: currentAccountId() });
    return json({ game: { id: game.id, title: game.title, size: game.size } }, 201);
  } catch (error) {
    return errorJson(error instanceof Error ? error.message : 'Oyun kaydedilemedi.', 500);
  }
}
