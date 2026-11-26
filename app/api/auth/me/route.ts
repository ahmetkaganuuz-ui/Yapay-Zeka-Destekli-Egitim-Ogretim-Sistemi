import { errorJson, json, preflight } from '@/lib/api';
import { getAccountWithStats } from '@/lib/accountStore';
import { currentAccountId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export function OPTIONS() {
  return preflight();
}

export async function GET() {
  try {
    const accountId = currentAccountId();
    if (!accountId) return json({ account: null });
    const account = await getAccountWithStats(accountId);
    return json({ account });
  } catch (error) {
    return errorJson(error instanceof Error ? error.message : 'Hesap okunamadı.', 500);
  }
}
