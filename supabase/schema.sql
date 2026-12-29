-- ============================================================================
--  Tübitak — Eğitim Yarışması Platformu
--  Supabase (PostgreSQL) kurulum betiği
--
--  Kullanım:
--    Supabase Dashboard -> SQL Editor -> bu dosyanın tamamını çalıştır.
--    veya: psql "$DATABASE_URL" -f supabase/schema.sql
--    Ardından accounts.sql ve custom-games.sql dosyalarını da çalıştır.
--
--  Not: Veritabanı şifresi proje oluşturulurken belirlenir; bağlantı
--  dizelerinde özel karakterler percent-encoded kullanılır.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. users — öğretmenler (ve isteğe bağlı öğrenci hesapları)
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'teacher' check (role in ('teacher', 'student', 'admin')),
  is_pro_member boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists users_email_idx on public.users (lower(email));

-- ---------------------------------------------------------------------------
-- 2. quizzes — öğretmenin oluşturduğu testler
-- ---------------------------------------------------------------------------
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  subject text not null default 'Genel',
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  game_mode text not null default 'tower' check (game_mode in ('tower', 'race', 'defense', 'station', 'volcano', 'submarine', 'ice', 'cloud', 'desert')),
  created_at timestamptz not null default now()
);

create index if not exists quizzes_teacher_idx on public.quizzes (teacher_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 3. questions
-- ---------------------------------------------------------------------------
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  question_text text not null,
  image_url text,
  backup_image_url text,
  image_overridden boolean not null default false,
  options jsonb not null default '[]'::jsonb,
  correct_option_index integer not null default 0 check (correct_option_index >= 0),
  time_limit integer not null default 20 check (time_limit between 5 and 180),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists questions_quiz_idx on public.questions (quiz_id, sort_order);

-- ---------------------------------------------------------------------------
-- 4. game_sessions — 6 haneli PIN ile canlı oyun oturumu
-- ---------------------------------------------------------------------------
create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  pin_code text not null unique check (pin_code ~ '^[0-9]{6}$'),
  game_mode text not null default 'tower' check (game_mode in ('tower', 'race', 'defense', 'station', 'volcano', 'submarine', 'ice', 'cloud', 'desert')),
  lobby_style text not null default 'solar' check (lobby_style in ('solar', 'classic')),
  status text not null default 'waiting' check (status in ('waiting', 'active', 'finished')),
  current_question_index integer not null default 0,
  question_started_at timestamptz,
  host_token text not null default encode(gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now()
);

create index if not exists game_sessions_pin_idx on public.game_sessions (pin_code);

-- ---------------------------------------------------------------------------
-- 5. players — oyuna PIN ile katılan öğrenciler
-- ---------------------------------------------------------------------------
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 24),
  -- Öğrencinin gerçek adı (öğretmen özetinde görünür)
  real_name text not null default '',
  selected_skin text not null default 'astro',
  score integer not null default 0,
  correct_count integer not null default 0,
  streak integer not null default 0,
  best_streak integer not null default 0,
  -- 3D sahnedeki karakter konumu: {"progress": 0, "step": 0}
  position_3d jsonb not null default '{"progress":0,"step":0}'::jsonb,
  -- Verilen cevaplar: {"0": 2, "1": 0}  (soru indeksi -> seçenek indeksi)
  answers jsonb not null default '{}'::jsonb,
  -- Cevap süreleri (ms): {"0": 4200, "1": 9100}
  answer_ms jsonb not null default '{}'::jsonb,
  joined_at timestamptz not null default now()
);

create index if not exists players_session_idx on public.players (session_id, score desc);

-- Aynı oturumda aynı takma ad iki kez kullanılmasın
create unique index if not exists players_session_nickname_idx
  on public.players (session_id, lower(nickname));

-- ============================================================================
--  ROW LEVEL SECURITY
--
--  Uygulamanın oyun motoru (Next.js route handler) service_role anahtarıyla
--  çalışır ve RLS'i atlar. Aşağıdaki politikalar, anon rolünün yalnızca
--  ihtiyaç duyduğu kadarını görmesini sağlar:
--    * anon: PIN ile oturum okur, oyuncu ekler, kendi oyuncusunu günceller,
--            skor tablosunu okur. DOĞRU CEVAPLARI ASLA GÖRMEZ.
--    * authenticated: kendi testleri ve soruları üzerinde tam yetki.
-- ============================================================================

alter table public.users enable row level security;
alter table public.quizzes enable row level security;
alter table public.questions enable row level security;
alter table public.game_sessions enable row level security;
alter table public.players enable row level security;

-- --- users ---------------------------------------------------------------
drop policy if exists "users read self" on public.users;
create policy "users read self" on public.users
  for select to authenticated
  using (auth_user_id = auth.uid());

drop policy if exists "users update self" on public.users;
create policy "users update self" on public.users
  for update to authenticated
  using (auth_user_id = auth.uid())
  with check (auth_user_id = auth.uid());

-- --- quizzes -------------------------------------------------------------
drop policy if exists "quizzes owner read" on public.quizzes;
create policy "quizzes owner read" on public.quizzes
  for select to authenticated
  using (
    teacher_id in (select id from public.users where auth_user_id = auth.uid())
    or exists (select 1 from public.users u where u.auth_user_id = auth.uid() and u.role = 'admin')
  );

drop policy if exists "quizzes owner write" on public.quizzes;
create policy "quizzes owner write" on public.quizzes
  for all to authenticated
  using (teacher_id in (select id from public.users where auth_user_id = auth.uid()))
  with check (teacher_id in (select id from public.users where auth_user_id = auth.uid()));

-- --- questions -----------------------------------------------------------
drop policy if exists "questions owner read" on public.questions;
create policy "questions owner read" on public.questions
  for select to authenticated
  using (
    exists (
      select 1 from public.quizzes q
      join public.users u on u.id = q.teacher_id
      where q.id = questions.quiz_id and u.auth_user_id = auth.uid()
    )
  );

drop policy if exists "questions owner write" on public.questions;
create policy "questions owner write" on public.questions
  for all to authenticated
  using (
    exists (
      select 1 from public.quizzes q
      join public.users u on u.id = q.teacher_id
      where q.id = questions.quiz_id and u.auth_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.quizzes q
      join public.users u on u.id = q.teacher_id
      where q.id = questions.quiz_id and u.auth_user_id = auth.uid()
    )
  );

-- --- game_sessions -------------------------------------------------------
-- Öğrenci PIN ile lobi durumunu okuyabilsin. host_token ve quiz_id dışında
-- gizli bilgi yoktur; doğru cevaplar questions tablosunda ve RLS ile kapalıdır.
drop policy if exists "sessions public read" on public.game_sessions;
create policy "sessions public read" on public.game_sessions
  for select to anon, authenticated
  using (true);

drop policy if exists "sessions owner write" on public.game_sessions;
create policy "sessions owner write" on public.game_sessions
  for all to authenticated
  using (
    exists (
      select 1 from public.quizzes q
      join public.users u on u.id = q.teacher_id
      where q.id = game_sessions.quiz_id and u.auth_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.quizzes q
      join public.users u on u.id = q.teacher_id
      where q.id = game_sessions.quiz_id and u.auth_user_id = auth.uid()
    )
  );

-- --- players -------------------------------------------------------------
drop policy if exists "players public read" on public.players;
create policy "players public read" on public.players
  for select to anon, authenticated
  using (true);

drop policy if exists "players anon join" on public.players;
create policy "players anon join" on public.players
  for insert to anon, authenticated
  with check (true);

-- Not: anon rolü UPDATE yetkisi almaz. Puanlama yalnızca service_role
-- çalıştıran sunucu route'unda yapılır (şans/hile yok, sunucu otoritesi).

-- ============================================================================
--  REALTIME — lobi ve oyun durumunun canlı yayını
-- ============================================================================
-- Abonelikler session_id / id ile filtrelendiği ve DELETE olayları da
-- dinlendiği için satırın tamamı yayınlanmalı.
alter table public.players replica identity full;
alter table public.game_sessions replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'players'
  ) then
    alter publication supabase_realtime add table public.players;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'game_sessions'
  ) then
    alter publication supabase_realtime add table public.game_sessions;
  end if;
exception
  when undefined_object then
    raise notice 'supabase_realtime publication bulunamadı, Realtime panelden açılmalı.';
end $$;

-- ============================================================================
--  STORAGE — quiz-assets bucket (soru görselleri, yüklenen dokümanlar)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'quiz-assets',
  'quiz-assets',
  true,
  10485760, -- 10 MB
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "quiz-assets public read" on storage.objects;
create policy "quiz-assets public read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'quiz-assets');

drop policy if exists "quiz-assets authenticated write" on storage.objects;
create policy "quiz-assets authenticated write" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'quiz-assets');

drop policy if exists "quiz-assets authenticated update" on storage.objects;
create policy "quiz-assets authenticated update" on storage.objects
  for update to authenticated
  using (bucket_id = 'quiz-assets')
  with check (bucket_id = 'quiz-assets');

-- ============================================================================
--  YARDIMCI FONKSİYONLAR
-- ============================================================================

-- Yeni oturum açan kullanıcıyı public.users tablosuna taşır.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (auth_user_id, email, role)
  values (new.id, coalesce(new.email, ''), 'teacher')
  on conflict (auth_user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 6 haneli benzersiz oyun PIN'i üretir (sunucu tarafında çağrılabilir).
create or replace function public.generate_game_pin()
returns text
language plpgsql
as $$
declare
  candidate text;
begin
  loop
    candidate := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
    exit when not exists (select 1 from public.game_sessions where pin_code = candidate);
  end loop;
  return candidate;
end;
$$;
