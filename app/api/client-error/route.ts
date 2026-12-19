import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { checkRateLimit, clientKey } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

interface ErrorBody {
  message?: string;
  stack?: string;
  url?: string;
  context?: string;
}

/**
 * Tarayıcıda oluşan hataları sunucu günlüğüne yazar.
 * Harici izleme servisi gerekmez; Vercel Functions loglarında `[client-error]` ile aranır.
 */
export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`client-error:${clientKey(request)}`, 60, 60_000);
  if (!limit.ok) return errorJson('Çok fazla hata raporu.', 429);

  let body: ErrorBody;
  try {
    body = (await request.json()) as ErrorBody;
  } catch {
    return errorJson('Geçersiz istek gövdesi.');
  }
  const message = String(body.message ?? '').slice(0, 500);
  if (!message) return errorJson('Hata mesajı gerekli.');
  const stack = String(body.stack ?? '').slice(0, 2000);
  const url = String(body.url ?? '').slice(0, 500);
  const context = String(body.context ?? '').slice(0, 100);
  console.error(
    `[client-error] ${new Date().toISOString()} ${context} ${message} @ ${url}${stack ? `\n${stack}` : ''}`,
  );
  return json({ ok: true });
}
