-- ============================================================================
--  custom_games — kullanıcıların yüklediği HTML oyunları
--
--  İçerik bir iframe içinde sandbox ile çalıştırılır; uygulama çerezlerine
--  veya sayfaya erişemez.
-- ============================================================================

create table if not exists public.custom_games (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  html text not null,
  account_id uuid references public.accounts (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists custom_games_created_idx on public.custom_games (created_at desc);

alter table public.custom_games enable row level security;
