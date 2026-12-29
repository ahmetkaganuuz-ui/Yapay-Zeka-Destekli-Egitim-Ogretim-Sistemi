import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { createAccount, getAccountStats } from '@/lib/accountStore';
import { sessionCookie, signSession } from '@/lib/auth';
import { hasOffensiveName } from '@/lib/nameFilter';
import { checkRateLimit, clientKey } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

interface RegisterBody {
  email?: string;
  displayName?: string;
  password?: string;
}

export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`register:${clientKey(request)}`, 10, 60_000);
  if (!limit.ok) {
    return errorJson('Çok fazla kayıt denemesi. Lütfen biraz bekleyin.', 429, {
      'Retry-After': String(limit.retryAfterSec),
    });
  }

  let body: RegisterBody;
  try {
    body = (await request.json()) as RegisterBody;
  } catch {
    return errorJson('Geçersiz istek gövdesi.');
  }

  const email = String(body.email ?? '').trim().toLowerCase().slice(0, 120);
  const displayName = String(body.displayName ?? '').trim();
  const password = String(body.password ?? '').slice(0, 200);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return errorJson('Geçerli bir e-posta gir.');
  if (displayName.length < 2 || displayName.length > 24) {
    return errorJson('Görünen ad 2-24 karakter olmalı.');
  }
  if (hasOffensiveName(displayName)) {
    return errorJson('Bu görünen ad uygun değil. Lütfen başka bir ad seç.');
  }
  if (password.length < 6) return errorJson('Şifre en az 6 karakter olmalı.');

  try {
    const account = await createAccount(email, displayName, password);
    const stats = await getAccountStats(account.id);
    return json({ account: { ...account, stats } }, 201, {
      'Set-Cookie': sessionCookie(signSession(account.id)),
    });
  } catch (error) {
    return errorJson(error instanceof Error ? error.message : 'Hesap oluşturulamadı.', 400);
  }
}
