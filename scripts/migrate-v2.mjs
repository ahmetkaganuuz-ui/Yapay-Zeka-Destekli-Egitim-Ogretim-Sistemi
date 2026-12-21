// Tekrar çalıştırılabilir şema göçü:
//  - game_mode kısıtına 'station' (takım uzay istasyonu) modu eklenir
//  - players tablosuna real_name ve answer_ms sütunları eklenir
//  - game_sessions tablosuna lobby_style (solar/classic) sütunu eklenir
// Kullanım: bun scripts/migrate-v2.mjs
import fs from 'node:fs';
import postgres from 'postgres';

const env = fs.readFileSync('.env', 'utf8');
const url = env.match(/^DATABASE_URL=(.*)$/m)?.[1]?.trim().replace(/^["']|["']$/g, '');
if (!url) {
  console.error('DATABASE_URL bulunamadı.');
  process.exit(1);
}

const sql = postgres(url, { ssl: 'require', max: 1, prepare: false, onnotice: () => {} });

await sql`alter table public.quizzes drop constraint if exists quizzes_game_mode_check`;
await sql`
  alter table public.quizzes
  add constraint quizzes_game_mode_check
  check (game_mode in ('tower', 'race', 'defense', 'station', 'volcano', 'submarine', 'ice', 'cloud', 'desert'))
`;
await sql`alter table public.game_sessions drop constraint if exists game_sessions_game_mode_check`;
await sql`
  alter table public.game_sessions
  add constraint game_sessions_game_mode_check
  check (game_mode in ('tower', 'race', 'defense', 'station', 'volcano', 'submarine', 'ice', 'cloud', 'desert'))
`;
await sql`alter table public.questions drop constraint if exists questions_time_limit_check`;
await sql`
  alter table public.questions
  add constraint questions_time_limit_check
  check (time_limit between 5 and 180)
`;
await sql`alter table public.players add column if not exists real_name text not null default ''`;
await sql`alter table public.players add column if not exists answer_ms jsonb not null default '{}'::jsonb`;
await sql`alter table public.game_sessions add column if not exists lobby_style text not null default 'solar'`;
await sql`alter table public.game_sessions drop constraint if exists game_sessions_lobby_style_check`;
await sql`
  alter table public.game_sessions
  add constraint game_sessions_lobby_style_check
  check (lobby_style in ('solar', 'classic'))
`;

// Eski kod jsonb alanlarını JSON metni olarak (çift kodlanmış) yazıyordu;
// gerçek nesneye çevir. Zaten nesne olan satırlara dokunulmaz.
for (const column of ['answers', 'answer_ms', 'position_3d']) {
  await sql.unsafe(`
    update public.players
    set ${column} = (${column} #>> '{}')::jsonb
    where jsonb_typeof(${column}) = 'string'
  `);
}

const cols = await sql`
  select column_name from information_schema.columns
  where table_schema = 'public' and table_name = 'players'
    and column_name in ('real_name', 'answer_ms')
  order by 1
`;
const checks = await sql`
  select conname, pg_get_constraintdef(oid) as def from pg_constraint
  where conname in ('quizzes_game_mode_check', 'game_sessions_game_mode_check')
  order by 1
`;
console.log('sütunlar:', cols.map((c) => c.column_name).join(', '));
for (const check of checks) console.log(check.conname, '->', check.def);
await sql.end();
