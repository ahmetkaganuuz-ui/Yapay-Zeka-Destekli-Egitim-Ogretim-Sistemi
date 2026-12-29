'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { GameScene } from '@/components/three/LazyScenes';
import { useGameState } from '@/lib/useGameState';
import { useCountdown } from '@/lib/useCountdown';
import { readJson } from '@/lib/readJson';
import { useI18n } from '@/lib/i18n';
import { PLAY } from '@/lib/gameplay';
import { TeacherReport } from '@/components/host/TeacherReport';
import { playWin } from '@/lib/sounds';
import { saveReportArchive } from '@/lib/reportArchive';
import { getSkin } from '@/lib/skins';
import { SkinIcon } from '@/components/skins/SkinIcon';
import { QuestionImageView } from '@/components/image/QuestionImageView';
import { maskProfanity } from '@/lib/profanity';

export function HostRoom({ pin, hostToken }: { pin: string; hostToken: string }) {
  const { t } = useI18n();
  const { state, error, refresh, online, serverOffset } = useGameState(pin, { hostToken });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [joinUrl, setJoinUrl] = useState('');
  const [copied, setCopied] = useState(false);

  // Adres yalnızca tarayıcıda bilinir; ilk çizimde sunucuyla aynı kalsın diye effect'te alınır.
  useEffect(() => {
    setJoinUrl(`${window.location.origin}/play?pin=${pin}`);
  }, [pin]);

  // Oyun bitince zafer sesi bir kez çalınır.
  const status = state?.session.status;
  useEffect(() => {
    if (status === 'finished') playWin();
  }, [status]);

  // Biten oyunun özeti rapor arşivine eklenir (öğretmen sonradan açabilsin).
  useEffect(() => {
    if (!state || state.session.status !== 'finished' || !state.report) return;
    saveReportArchive({
      pin,
      hostToken,
      title: state.session.title,
      subject: state.session.subject,
      finishedAt: new Date().toISOString(),
      accuracy: state.report.accuracy,
      players: state.report.totalPlayers,
    });
  }, [state, pin, hostToken]);

  const question = state?.session.question ?? null;
  const remaining = useCountdown(
    state?.session.status === 'active' ? state.session.questionStartedAt : null,
    question?.timeLimit ?? PLAY.questionSeconds,
    serverOffset,
  );

  const send = useCallback(
    async (action: 'start' | 'next' | 'finish') => {
      setBusy(true);
      setActionError(null);
      try {
        const response = await fetch(`/api/games/${pin}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, hostToken }),
        });
        const payload = await readJson<{ error?: string }>(response);
        if (!response.ok) {
          throw new Error(payload?.error ?? t('host.failHttp', { status: response.status }));
        }
        await refresh();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : t('host.actionFail'));
      } finally {
        setBusy(false);
      }
    },
    [pin, hostToken, refresh, t],
  );

  if (error && !state) {
    return (
      <main className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="text-lg font-bold text-neon-pink">{error}</p>
        <Link href="/teacher" className="btn-secondary mt-6">
          {t('host.backTeacher')}
        </Link>
      </main>
    );
  }

  if (!state) {
    return <main className="px-5 py-20 text-center text-white/50">{t('host.loading')}</main>;
  }

  const { session, players } = state;
  const isLastQuestion = session.currentQuestionIndex + 1 >= session.totalQuestions;
  // Beraberlikte aynı puandaki herkes aynı sırayı alır.
  const rankOf = (score: number) => players.filter((p) => p.score > score).length + 1;
  const winners = state.winners ?? (state.winner ? [state.winner] : []);
  const winnerTeams = state.winnerTeams ?? (state.winnerTeam ? [state.winnerTeam] : []);
  // Sonuç kartını panoya kopyala: öğretmen sınıf sonucunu kolayca paylaşır.
  async function copyResults() {
    const lines = [
      `${session.title} · ${session.subject}`,
      ...(resultLine ? [resultLine] : []),
      ...players.map(
        (player) =>
          `${rankOf(player.score)}. ${player.nickname} — ${player.score} ${t('room.score')}`,
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const resultLine =
    winnerTeams.length > 1
      ? t('host.tieLine', {
          names: winnerTeams.map((team) => team.name).join(', '),
          score: winnerTeams[0].score,
        })
      : winnerTeams.length === 1
        ? t('host.winnerTeam', { name: winnerTeams[0].name, score: winnerTeams[0].score })
        : winners.length > 1
          ? t('host.tieLine', {
              names: winners.map((w) => w.nickname).join(', '),
              score: winners[0].score,
            })
          : winners.length === 1
            ? t('host.winnerLine', { name: winners[0].nickname, score: winners[0].score })
            : null;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/" className="text-xs font-semibold text-neon-cyan hover:underline">
            ← {t('nav.home')}
          </Link>
          <h1 className="mt-1 text-xl font-black">{session.title}</h1>
          <p className="text-xs text-white/50">
            {session.subject} · {t(`mode.${session.gameMode}`)} ·{' '}
            {t('host.secondsRule', {
              n: session.totalQuestions,
              sec: state.play.questionSeconds,
            })}
          </p>
        </div>

        <div className="rounded-2xl border border-neon-cyan/30 bg-neon-cyan/10 px-5 py-3 text-center">
          <p className="text-[10px] font-bold uppercase tracking-widest text-neon-cyan">
            {t('host.pin')}
          </p>
          <p className="font-mono text-3xl font-black tracking-[0.35em] text-white">{pin}</p>
        </div>
      </header>

      {(!online || error) && (
        <p className="mt-4 rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-3 text-xs font-semibold text-neon-amber">
          ⚠️ {online ? t('host.offline') : t('host.noInternet')}
        </p>
      )}

      {actionError && (
        <p className="mt-4 rounded-xl border border-neon-pink/40 bg-neon-pink/10 p-3 text-sm text-neon-pink">
          {actionError}
        </p>
      )}

      {session.status === 'waiting' && (
        <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px] animate-fade-up">
          <div className="card overflow-hidden p-0">
            <GameScene mode={session.gameMode} lobbyStyle={session.lobbyStyle} status="waiting" players={players} teams={state.teams} />
          </div>
          <div className="space-y-4">
            <div className="card">
              <p className="text-xs font-bold uppercase tracking-widest text-white/45">
                {t('host.title')}
              </p>
              <p className="mt-2 text-sm text-white/70">{t('host.joinText', { url: joinUrl, pin })}</p>
              <p className="mt-3 text-2xl font-black text-white">
                {t('host.players', { n: players.length })}
              </p>
              <p className="mt-2 rounded-lg bg-white/5 px-3 py-2 text-[11px] text-white/50">
                {t('host.rule', {
                  sec: state.play.questionSeconds,
                  min: state.play.stepsPerCorrect,
                  max: state.play.stepsPerCorrect + state.play.fastStepBonus,
                })}
              </p>
              {session.totalQuestions >= 2 && (
                <p className="mt-2 rounded-lg border border-neon-amber/30 bg-neon-amber/10 px-3 py-2 text-[11px] font-semibold text-neon-amber">
                  {t('host.meteorNote')}
                </p>
              )}
              <button
                type="button"
                className="btn-primary mt-4 w-full py-3"
                disabled={busy || players.length === 0}
                onClick={() => void send('start')}
              >
                {players.length === 0 ? t('host.waiting') : t('common.start')}
              </button>
            </div>

            <div className="card">
              <p className="text-xs font-bold uppercase tracking-widest text-white/45">
                {t('host.inLobby')}
              </p>
              <ul className="mt-2 max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {players.length === 0 && (
                  <li className="text-sm text-white/40">{t('host.nobody')}</li>
                )}
                {players.map((player) => (
                  <li
                    key={player.id}
                    className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-1.5 text-sm"
                  >
                    <span className="flex items-center gap-1.5 text-white/85 animate-fade-up">
                      <SkinIcon skin={player.selectedSkin} size={18} />
                      {player.nickname}
                    </span>
                    <span className="text-[11px] text-white/40">
                      {getSkin(player.selectedSkin).name}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {(state.chat ?? []).length > 0 && (
              <div className="card">
                <p className="text-xs font-bold uppercase tracking-widest text-white/45">
                  💬 {t('host.chat')}
                </p>
                <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto pr-1 text-xs">
                  {(state.chat ?? []).slice(-10).map((message) => (
                    <li key={message.id} className="rounded-lg bg-white/5 px-2.5 py-1.5 text-white/80 animate-pop-in">
                      <span className="mr-1.5 font-bold text-neon-cyan">{maskProfanity(message.nickname)}</span>
                      {maskProfanity(message.text)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {session.status === 'active' && question && (
        <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px] animate-fade-up">
          <div className="space-y-4">
            <div className="card overflow-hidden p-0">
              <GameScene mode={session.gameMode} status="active" players={players} teams={state.teams} />
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge">
                    {t('room.question')} {session.currentQuestionIndex + 1} / {session.totalQuestions}
                  </span>
                  {question.meteor && (
                    <span className="rounded-full border border-neon-amber/60 bg-neon-amber/15 px-2.5 py-0.5 text-[11px] font-black text-neon-amber">
                      {t('host.meteorQuestion')}
                    </span>
                  )}
                </div>
                <span
                  className={`font-mono text-lg font-black ${
                    remaining <= 5 ? 'text-neon-pink' : 'text-neon-cyan'
                  }`}
                >
                  {remaining}s
                </span>
              </div>
              <p className="mt-3 text-lg font-bold leading-snug">{question.text}</p>
              <QuestionImageView
                pin={pin}
                hostToken={hostToken}
                questionIndex={session.currentQuestionIndex}
                src={question.imageUrl}
                overridden={question.imageOverridden ?? false}
                alt={t('host.imageAlt')}
                onChanged={refresh}
              />
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {question.options.map((option, index) => {
                  const isCorrect = state.reveal?.correctOptionIndex === index;
                  return (
                    <div
                      key={index}
                      className={`rounded-xl border px-3 py-2 text-sm ${
                        isCorrect
                          ? 'border-neon-lime/70 bg-neon-lime/15 font-bold text-neon-lime'
                          : 'border-white/10 bg-space-900/50 text-white/75'
                      }`}
                    >
                      <span className="mr-2 text-[11px] font-black text-white/40">
                        {['A', 'B', 'C', 'D'][index]}
                      </span>
                      {option}
                      {isCorrect && <span className="ml-2 text-[11px]">{t('host.correct')}</span>}
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  className="btn-primary flex-1"
                  disabled={busy}
                  onClick={() => void send('next')}
                >
                  {isLastQuestion ? t('common.finished') : t('common.next')}
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  disabled={busy}
                  onClick={() => void send('finish')}
                >
                  {t('common.finish')}
                </button>
              </div>
            </div>
          </div>

          <div className="card h-fit">
            <p className="text-xs font-bold uppercase tracking-widest text-white/45">
              {t('host.liveScore')}
            </p>
            {state.teams && state.teams.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {state.teams.map((team, index) => (
                  <li
                    key={team.id}
                    className="flex items-center justify-between rounded-xl border px-3 py-1.5 text-sm"
                    style={{ borderColor: `${team.color}66`, backgroundColor: `${team.color}14` }}
                  >
                    <span className="font-semibold text-white/90">
                      <span className="mr-1.5 text-[11px] text-white/40">{index + 1}.</span>
                      {team.leading ? '👑 ' : ''}
                      {team.name}
                    </span>
                    <span className="text-[11px] font-semibold" style={{ color: team.color }}>
                      {t('host.modules', { n: team.modules })} · {team.score}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <ul className="mt-3 space-y-2">
              {players.map((player, index) => (
                <li key={player.id} className="rounded-xl bg-white/5 px-3 py-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-white/90">
                      <span className="mr-1.5 text-[11px] text-white/40">{index + 1}.</span>
                      {player.nickname}
                      {player.summit && <span className="ml-1.5 text-[11px]">{t('host.summit')}</span>}
                    </span>
                    <span className="font-mono font-bold text-neon-cyan">{player.score}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-neon-cyan to-neon-lime transition-all"
                        style={{ width: `${Math.max(2, player.progress * 100)}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-white/40">
                      {player.step}/{state.play.summitSteps}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {session.status === 'finished' && (
        <section className="mt-6 space-y-4 animate-fade-up">
          <div className="card overflow-hidden p-0">
            <GameScene mode={session.gameMode} status="finished" players={players} teams={state.teams} />
          </div>

          {/* Podyumun hemen altında öğretmene özel zorluk özeti */}
          <TeacherReport report={state.report} title={session.title} pin={pin} resultLine={resultLine} />

          <div className="card">
            {winnerTeams.length > 1 && (
              <div className="mb-4 rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-neon-amber">
                  {t('host.tieTeams')}
                </p>
                <p className="mt-0.5 text-lg font-black text-white">
                  {winnerTeams.map((team) => team.name).join(' · ')}
                </p>
                <p className="text-[11px] font-semibold text-neon-amber">
                  {t('host.teamPoints', {
                    score: winnerTeams[0].score,
                    modules: winnerTeams[0].modules,
                  })}
                </p>
              </div>
            )}
            {winnerTeams.length === 1 && (
              <div className="mb-4 rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-neon-amber">
                  {t('host.teamWinner')}
                </p>
                <p className="mt-0.5 text-lg font-black text-white">
                  {t('host.winnerTeamLine', {
                    name: winnerTeams[0].name,
                    n: winnerTeams[0].modules,
                  })}
                </p>
                <p className="text-[11px] font-semibold text-neon-amber">
                  {t('host.teamPointsCorrect', {
                    score: winnerTeams[0].score,
                    correct: winnerTeams[0].correctCount,
                  })}
                </p>
              </div>
            )}
            {winners.length > 1 && (
              <div className="mb-4 rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-neon-amber">
                  {t('host.tieMany', { n: winners.length })}
                </p>
                <p className="mt-0.5 text-lg font-black text-white">
                  {winners.slice(0, 20).map((w) => w.nickname).join(' · ')}
                  {winners.length > 20 ? t('host.morePlayers', { n: winners.length - 20 }) : ''}
                </p>
                <p className="text-[11px] text-white/55">
                  {winners[0].score} {t('room.score')} · {winners[0].step}/{state.play.summitSteps}{' '}
                  {t('room.step')}
                </p>
              </div>
            )}
            {winners.length === 1 && (
              <div className="mb-4 rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-neon-amber">
                  {t('host.winner')}
                </p>
                <p className="mt-0.5 text-lg font-black text-white">{winners[0].nickname}</p>
                <p className="text-[11px] font-semibold text-neon-amber">
                  {winners[0].summit ? t('host.winnerSummit') : t('host.winnerTop')}
                </p>
                <p className="text-[11px] text-white/55">
                  {winners[0].step}/{state.play.summitSteps} {t('room.step')} ·{' '}
                  {winners[0].score} {t('room.score')} · {winners[0].correctCount} ✓
                </p>
              </div>
            )}
            <p className="text-xs font-bold uppercase tracking-widest text-white/45">
              {t('host.results')}
            </p>
            <ul className="mt-3 space-y-2">
              {players.map((player) => (
                <li
                  key={player.id}
                  className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-sm"
                >
                  <span className="font-semibold text-white/90">
                    <span className="mr-2 text-white/40">{rankOf(player.score)}.</span>
                    {player.nickname}
                  </span>
                  <span className="text-white/50">
                    {player.step} {t('room.step')} · {player.correctCount} ✓ ·{' '}
                    <span className="font-mono font-bold text-neon-cyan">{player.score}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => void copyResults()}
              >
                {copied ? t('host.copied') : t('host.copyResults')}
              </button>
              <Link href="/teacher" className="btn-primary flex-1">
                {t('host.newGame')}
              </Link>
              <Link href="/" className="btn-secondary">
                {t('nav.home')}
              </Link>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
