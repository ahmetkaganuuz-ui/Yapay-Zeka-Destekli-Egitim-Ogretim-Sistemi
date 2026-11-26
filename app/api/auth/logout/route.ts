import { json, preflight } from '@/lib/api';
import { clearSessionCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

export async function POST() {
  return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() });
}
