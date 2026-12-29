// Tekrar çalıştırılabilir şema göçü:
//  - questions tablosuna backup_image_url (sunucuda saklanan yedek görsel) ve
//    image_overridden (görsel değiştirildi mi?) sütunları eklenir.
// Kullanım: bun scripts/migrate-image-backup.mjs
import fs from 'node:fs';
import postgres from 'postgres';

const env = fs.readFileSync('.env', 'utf8');
const url = env.match(/^DATABASE_URL=(.*)$/m)?.[1]?.trim().replace(/^["']|["']$/g, '');
if (!url) {
  console.error('DATABASE_URL bulunamadı.');
  process.exit(1);
}

const sql = postgres(url, { ssl: 'require', max: 1, prepare: false, onnotice: () => {} });

await sql`alter table public.questions add column if not exists backup_image_url text`;
await sql`alter table public.questions add column if not exists image_overridden boolean not null default false`;

const cols = await sql`
  select column_name from information_schema.columns
  where table_schema = 'public' and table_name = 'questions'
    and column_name in ('backup_image_url', 'image_overridden')
  order by 1
`;
console.log('sütunlar:', cols.map((c) => c.column_name).join(', '));
await sql.end();
