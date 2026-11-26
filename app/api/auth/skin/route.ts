import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { saveCustomSkin } from '@/lib/accountStore';
import { currentAccountId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

export async function POST(request: NextRequest) {
  const accountId = currentAccountId();
  if (!accountId) return errorJson('Bu işlem için giriş yapmalısın.', 401);

  let body: { skin?: string | null };
  try {
    body = (await request.json()) as { skin?: string | null };
  } catch {
    return errorJson('Geçersiz istek gövdesi.');
  }

  const skin = body.skin ?? null;
  if (skin !== null) {
    if (typeof skin !== 'string' || !skin.startsWith('custom|') || skin.length > 200) {
      return errorJson('Geçersiz karakter verisi.');
    }
  }

  try {
    await saveCustomSkin(accountId, skin);
    return json({ ok: true, skin });
  } catch (error) {
    return errorJson(error instanceof Error ? error.message : 'Karakter kaydedilemedi.', 500);
  }
}
