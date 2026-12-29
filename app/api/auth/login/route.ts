import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { getAccountStats, loginAccount } from '@/lib/accountStore';
import { sessionCookie, signSession } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

interface LoginBody {
  email?: string;
  password?: string;
}

export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`login:${clientKey(request)}`, 30, 60_000);
  if (!limit.ok) {
    return errorJson('Çok fazla giriş denemesi. Lütfen biraz bekleyin.', 429, {
      'Retry-After': String(limit.retryAfterSec),
    });
  }

  let body: LoginBody;
  try {
    body = (await request.json()) as LoginBody;
  } catch {
    return errorJson('Geçersiz istek gövdesi.');
  }

  const email = String(body.email ?? '').trim().slice(0, 120);
  const password = String(body.password ?? '').slice(0, 200);
  if (!email || !password) return errorJson('E-posta ve şifre gerekli.');

  try {
    const account = await loginAccount(email, password);
    if (!account) return errorJson('E-posta veya şifre hatalı.', 401);
    const stats = await getAccountStats(account.id);
    return json({ account: { ...account, stats } }, 200, {
      'Set-Cookie': sessionCookie(signSession(account.id)),
    });
  } catch (error) {
    return errorJson(error instanceof Error ? error.message : 'Giriş yapılamadı.', 400);
  }
}
