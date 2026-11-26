import { hashPassword, verifyPassword } from '@/lib/auth';
import { isDatabaseConfigured, sqlClient } from '@/lib/store';

export interface Account {
  id: string;
  email: string;
  displayName: string;
  customSkin: string | null;
  createdAt: string;
}

export interface AccountStats {
  /** Bitiş durumuna ulaşmış, en yüksek puanı bu hesabın aldığı oyun sayısı. */
  wins: number;
  /** Tamamlanmış oyunlarda oynanan toplam oyun sayısı. */
  games: number;
  bestScore: number;
}

export interface AccountWithStats extends Account {
  stats: AccountStats;
}

interface AccountRow {
  id: string;
  email: string;
  display_name: string;
  custom_skin: string | null;
  created_at: string;
}

function mapAccount(row: AccountRow): Account {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    customSkin: row.custom_skin,
    createdAt: row.created_at,
  };
}

function ensureDatabase(): void {
  if (!isDatabaseConfigured()) {
    throw new Error('Hesap sistemi için veritabanı bağlantısı (DATABASE_URL) gerekli.');
  }
}

export async function createAccount(
  email: string,
  displayName: string,
  password: string,
): Promise<Account> {
  ensureDatabase();
  try {
    const rows = (await sqlClient()`
      insert into public.accounts (email, display_name, password_hash)
      values (${email.trim().toLowerCase()}, ${displayName.trim()}, ${hashPassword(password)})
      returning id, email, display_name, custom_skin, created_at
    `) as AccountRow[];
    return mapAccount(rows[0]);
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      throw new Error('Bu e-posta ile bir hesap zaten var.');
    }
    throw error;
  }
}

export async function loginAccount(email: string, password: string): Promise<Account | null> {
  ensureDatabase();
  const rows = (await sqlClient()`
    select id, email, display_name, custom_skin, created_at, password_hash
    from public.accounts
    where lower(email) = lower(${email.trim()})
    limit 1
  `) as Array<AccountRow & { password_hash: string }>;
  const row = rows[0];
  if (!row || !verifyPassword(password, row.password_hash)) return null;
  return mapAccount(row);
}

export async function getAccount(accountId: string): Promise<Account | null> {
  if (!isDatabaseConfigured()) return null;
  const rows = (await sqlClient()`
    select id, email, display_name, custom_skin, created_at
    from public.accounts
    where id = ${accountId}
    limit 1
  `) as AccountRow[];
  return rows[0] ? mapAccount(rows[0]) : null;
}

export async function saveCustomSkin(accountId: string, skin: string | null): Promise<void> {
  ensureDatabase();
  await sqlClient()`update public.accounts set custom_skin = ${skin} where id = ${accountId}`;
}

export async function getAccountStats(accountId: string): Promise<AccountStats> {
  if (!isDatabaseConfigured()) return { wins: 0, games: 0, bestScore: 0 };
  const rows = (await sqlClient()`
    select
      count(*)::int as games,
      count(*) filter (where p.score = top.top_score and p.score > 0)::int as wins,
      coalesce(max(p.score), 0)::int as best_score
    from public.players p
    join public.game_sessions s on s.id = p.session_id and s.status = 'finished'
    join lateral (
      select max(p2.score) as top_score from public.players p2 where p2.session_id = p.session_id
    ) top on true
    where p.account_id = ${accountId}
  `) as Array<{ games: number; wins: number; best_score: number }>;
  const row = rows[0];
  return {
    wins: Number(row?.wins ?? 0),
    games: Number(row?.games ?? 0),
    bestScore: Number(row?.best_score ?? 0),
  };
}

export async function getAccountWithStats(accountId: string): Promise<AccountWithStats | null> {
  const account = await getAccount(accountId);
  if (!account) return null;
  return { ...account, stats: await getAccountStats(accountId) };
}
