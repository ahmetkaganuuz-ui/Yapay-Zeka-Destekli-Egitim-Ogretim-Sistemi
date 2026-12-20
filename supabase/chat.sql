-- ============================================================================
--  Lobi sohbeti (T tuşu)
--  Supabase Dashboard -> SQL Editor -> bu dosyayı çalıştır (bir kez, tekrar
--  çalıştırmak zararsızdır).
-- ============================================================================

create table if not exists public.game_chat (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 24),
  text text not null check (char_length(text) between 1 and 200),
  created_at timestamptz not null default now()
);

create index if not exists game_chat_session_idx
  on public.game_chat (session_id, created_at desc);

alter table public.game_chat enable row level security;

-- Sunucu (postgres rolü) RLS'i atlar; istemci doğrudan yazmaz.
drop policy if exists "game_chat public read" on public.game_chat;
create policy "game_chat public read" on public.game_chat
  for select to anon, authenticated
  using (true);

alter table public.game_chat replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'game_chat'
  ) then
    alter publication supabase_realtime add table public.game_chat;
  end if;
exception
  when undefined_object then
    raise notice 'supabase_realtime publication bulunamadı; sohbet yedek yoklamayla çalışır.';
end $$;
