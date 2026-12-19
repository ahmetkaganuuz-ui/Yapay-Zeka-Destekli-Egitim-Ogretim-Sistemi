-- ============================================================================
--  Eski oyun verilerini temizleme (veri saklama)
--
--  Bu dosya kendiliğinden çalışmaz; Supabase SQL Editor içinden elle çalıştırılır:
--    select public.purge_old_game_data(30);
--
--  Kural:
--   * Biten oyunlar 30 gün sonra silinir (oyuncular ve cevaplar dahil).
--   * Hiç başlatılmamış (waiting) oturumlar 1 gün sonra silinir.
--   * Silinen oturuma bağlı test/sorular da temizlenir.
--  Silme geri alınamaz. Önce yedek almak veya gün sayısını büyütmek önerilir.
-- ============================================================================

create or replace function public.purge_old_game_data(retention_days int default 30)
returns table (deleted_sessions bigint, deleted_quizzes bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  session_cutoff timestamptz := now() - make_interval(days => greatest(1, retention_days));
  waiting_cutoff timestamptz := now() - interval '1 day';
begin
  -- Biten oturumlar ve terk edilmiş lobiler silinir; players satırları cascade ile gider.
  with removed as (
    delete from public.game_sessions
    where (status = 'finished' and created_at < session_cutoff)
       or (status = 'waiting' and created_at < waiting_cutoff)
    returning quiz_id
  )
  select count(*) into deleted_sessions from removed;

  -- Artık hiçbir oturumu kalmayan testler (ve soruları) silinir.
  with removed_quizzes as (
    delete from public.quizzes q
    where q.created_at < session_cutoff
      and not exists (select 1 from public.game_sessions s where s.quiz_id = q.id)
    returning q.id
  )
  select count(*) into deleted_quizzes from removed_quizzes;

  return next;
end;
$$;

-- İsteğe bağlı: elle kontrol için eski kayıt sayısını gösterir.
create or replace view public.old_game_data_summary as
select
  count(*) filter (where status = 'finished' and created_at < now() - interval '30 days') as old_finished,
  count(*) filter (where status = 'waiting' and created_at < now() - interval '1 day') as stale_waiting
from public.game_sessions;
