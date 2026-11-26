-- ============================================================================
--  Hesaplar, kazanılan oyunlar ve özel karakterler
--
--  Uygulama bu tabloyu doğrudan Postgres bağlantısı (DATABASE_URL) ile
--  yönetir; RLS açıktır ve anon/authenticated rolleri erişemez.
-- ============================================================================

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  display_name text not null check (char_length(display_name) between 2 and 24),
  password_hash text not null,
  -- Çizilen karakter: "custom|s:orb|c:2de2ff|a:0b3c5d|h:crown"
  custom_skin text,
  created_at timestamptz not null default now()
);

create unique index if not exists accounts_email_unique on public.accounts (lower(email));

-- Oyuncu satırı bir hesaba bağlanırsa kazanılan oyunlar hesaba yazılır.
alter table public.players
  add column if not exists account_id uuid references public.accounts (id) on delete set null;

create index if not exists players_account_idx on public.players (account_id);

alter table public.accounts enable row level security;
