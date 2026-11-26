import { NextRequest } from 'next/server';
import { errorJson, json, preflight } from '@/lib/api';
import { getAccountStats, loginAccount } from '@/lib/accountStore';
import { sessionCookie, signSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

interface LoginBody {
  email?: string;
  password?: string;
}

export async function POST(request: NextRequest) {
  let body: LoginBody;
  try {
    body = (await request.json()) as LoginBody;
  } catch {
    return errorJson('Geçersiz istek gövdesi.');
  }

  const email = String(body.email ?? '').trim();
  const password = String(body.password ?? '');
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
