import { isDatabaseConfigured, sqlClient } from '@/lib/store';

export const MAX_GAME_HTML_BYTES = 512 * 1024;

export interface CustomGameSummary {
  id: string;
  title: string;
  size: number;
  createdAt: string;
}

export interface CustomGame extends CustomGameSummary {
  html: string;
}

interface GameRow {
  id: string;
  title: string;
  html: string;
  created_at: string;
}

function mapRow(row: GameRow): CustomGame {
  return {
    id: row.id,
    title: row.title,
    html: row.html,
    size: Buffer.byteLength(row.html, 'utf8'),
    createdAt: row.created_at,
  };
}

export function isCustomGameStoreReady(): boolean {
  return isDatabaseConfigured();
}

export async function createCustomGame(input: {
  title: string;
  html: string;
  accountId?: string | null;
}): Promise<CustomGame> {
  if (!isDatabaseConfigured()) {
    throw new Error('Oyun yüklemek için veritabanı bağlantısı (DATABASE_URL) gerekli.');
  }
  const rows = (await sqlClient()`
    insert into public.custom_games (title, html, account_id)
    values (${input.title}, ${input.html}, ${input.accountId ?? null})
    returning id, title, html, created_at
  `) as GameRow[];
  return mapRow(rows[0]);
}

export async function listCustomGames(limit = 50): Promise<CustomGameSummary[]> {
  if (!isDatabaseConfigured()) return [];
  const rows = (await sqlClient()`
    select id, title, length(html)::int as size, created_at
    from public.custom_games
    order by created_at desc
    limit ${limit}
  `) as Array<{ id: string; title: string; size: number; created_at: string }>;
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    size: Number(row.size),
    createdAt: row.created_at,
  }));
}

export async function getCustomGame(id: string): Promise<CustomGame | null> {
  if (!isDatabaseConfigured() || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = (await sqlClient()`
    select id, title, html, created_at from public.custom_games where id = ${id} limit 1
  `) as GameRow[];
  return rows[0] ? mapRow(rows[0]) : null;
}
