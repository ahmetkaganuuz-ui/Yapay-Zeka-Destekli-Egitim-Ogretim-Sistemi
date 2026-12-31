'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { GameScene } from '@/components/three/LazyScenes';
import { useGameState } from '@/lib/useGameState';
import { useCountdown } from '@/lib/useCountdown';
import { readJson } from '@/lib/readJson';
import { PLAY } from '@/lib/gameplay';
import { useI18n } from '@/lib/i18n';
import { playCorrect, playWrong, playWin } from '@/lib/sounds';
import { readStoredPlayer, saveStoredPlayer, type StoredPlayer } from '@/lib/playerSession';
import { SkinChooser } from '@/components/skins/SkinChooser';
import { SkinIcon } from '@/components/skins/SkinIcon';
import { LobbyChat } from '@/components/play/LobbyChat';
import { awardGoldOnce, useGold } from '@/lib/gold';
import type { AnswerResult } from '@/lib/types';

export function PlayerRoom({
  pin,
  hostToken,
  quizView = false,
}: {
  pin: string;
  hostToken?: string;
  /** Kahoot tarzı büyük ekran: 3D sahne arka planda kalır, soru ve şıklar ortada büyük gösterilir. */
  quizView?: boolean;
}) {
  const { t } = useI18n();
  const { gold } = useGold();
  const rootRef = useRef<HTMLElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [stored, setStored] = useState<StoredPlayer | null>(null);
  const [checked, setChecked] = useState(false);
  const [answer, setAnswer] = useState<AnswerResult | null>(null);
  const [chosenIndex, setChosenIndex] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [answerError, setAnswerError] = useState<string | null>(null);
  const [hostBusy, setHostBusy] = useState(false);
  const [hostError, setHostError] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [skinOpen, setSkinOpen] = useState(false);
  const [skinError, setSkinError] = useState<string | null>(null);

  useEffect(() => {
    setStored(readStoredPlayer(pin));
    setChecked(true);
  }, [pin]);

  // Tam ekran: Kahoot gibi tüm ekranı kapla. Sayfayı kaydırmadan açılır.
  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await (rootRef.current ?? document.documentElement).requestFullscreen();
      }
    } catch {
      // tarayıcı izin vermezse sessizce geç
    }
  }, []);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // T tuşu lobi sohbetini açar/kapatır. Yazı alanında yazarken tetiklenmez.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (event.key === 't' || event.key === 'T') {
        event.preventDefault();
        setChatOpen((open) => !open);
      } else if (event.key === 'Escape') {
        setChatOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const { state, error, refresh, online, serverOffset } = useGameState(pin, {
    playerId: stored?.playerId ?? null,
  });

  const questionIndex = state?.session.currentQuestionIndex ?? -1;
  const status = state?.session.status ?? 'waiting';

  // Yeni soruya geçildiğinde yerel cevap durumunu sıfırla.
  useEffect(() => {
    setAnswer(null);
    setChosenIndex(null);
    setAnswerError(null);
  }, [questionIndex, status]);

  // Oyun bitince zafer sesi bir kez çalınır; kazananlara altın verilir.
  const finishedHandled = useRef<string | null>(null);
  const winnersForGold = state?.winners ?? (state?.winner ? [state.winner] : []);
  const winnerKey = winnersForGold.map((w) => w.id).join(',');
  useEffect(() => {
    if (status !== 'finished' || !state?.session.id) return;
    const key = `${state.session.id}:${stored?.playerId ?? ''}`;
    if (finishedHandled.current === key) return;
    finishedHandled.current = key;
    playWin();
    if (stored && winnersForGold.some((w) => w.id === stored.playerId)) {
      awardGoldOnce(`win:${state.session.id}`, 100);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, state?.session.id, stored?.playerId, winnerKey]);

  // Sürpriz kutu altını aynı soru için bir kez eklenir.
  useEffect(() => {
    if (!answer?.box || !state?.session.id || questionIndex < 0) return;
    if (answer.box.gold > 0) {
      awardGoldOnce(`box:${state.session.id}:${questionIndex}`, answer.box.gold);
    }
  }, [answer, state?.session.id, questionIndex]);

  // Deneme modu: bağlantıda host token varsa oyunu bu ekrandan yönetebilirsin.
  const hostAction = useCallback(
    async (action: 'start' | 'next' | 'finish') => {
      if (!hostToken || hostBusy) return;
      setHostBusy(true);
      setHostError(null);
      try {
        const response = await fetch(`/api/games/${pin}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, hostToken }),
        });
        const payload = await readJson<{ error?: string }>(response);
        if (!response.ok) {
          throw new Error(payload?.error ?? t('room.hostFail', { status: response.status }));
        }
        await refresh();
      } catch (err) {
        setHostError(err instanceof Error ? err.message : t('room.hostFailShort'));
      } finally {
        setHostBusy(false);
      }
    },
    [pin, hostToken, hostBusy, refresh, t],
  );

  const question = state?.session.question ?? null;
  const remaining = useCountdown(
    status === 'active' ? state?.session.questionStartedAt ?? null : null,
    question?.timeLimit ?? PLAY.questionSeconds,
    serverOffset,
  );

  const summitSteps = state?.play?.summitSteps ?? PLAY.summitSteps;
  const step = state?.me?.step ?? 0;
  const stepsPerCorrect = state?.play?.stepsPerCorrect ?? PLAY.stepsPerCorrect;
  const fastStepBonus = state?.play?.fastStepBonus ?? PLAY.fastStepBonus;

  const submitAnswer = useCallback(
    async (optionIndex: number) => {
      if (!stored || sending) return;
      setSending(true);
      setAnswerError(null);
      setChosenIndex(optionIndex);
      try {
        // Ağ koparsa aynı cevap birkaç kez denenir. Sunucu aynı cevabı ikinci kez
        // puanlamaz (duplicate) ama ilk istek ulaştıysa öğrenci yine sonucu görür.
        let payload: (AnswerResult & { error?: string }) | null = null;
        let lastError: unknown = null;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          if (attempt > 0) await new Promise((r) => setTimeout(r, 300 * attempt));
          try {
            const response = await fetch(`/api/games/${pin}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'answer',
                playerId: stored.playerId,
                playerToken: stored.token,
                optionIndex,
              }),
            });
            const parsed = await readJson<AnswerResult & { error?: string }>(response);
            if (!response.ok || !parsed) {
              const message = parsed?.error ?? t('room.answerErr', { status: response.status });
              // 5xx geçici olabilir; 4xx (süre doldu, zaten cevaplandı...) tekrar denenmez.
              if (response.status >= 500 && attempt < 2) {
                lastError = new Error(message);
                continue;
              }
              throw new Error(message);
            }
            payload = parsed;
            break;
          } catch (err) {
            lastError = err;
            // Fetch hatası (ağ koptu) ise tekrar dene; kendi attığımız mesajlarda döngüden çık.
            if (err instanceof TypeError && attempt < 2) continue;
            throw err;
          }
        }
        if (!payload) throw lastError instanceof Error ? lastError : new Error(t('room.answerErr', { status: 0 }));
        setAnswer(payload);
        if (payload.correct) playCorrect();
        else playWrong();
        // Sunucu cevabı zaten kaydetmişse ekranda güncel puanı al.
        if (payload.duplicate) void refresh();
      } catch (err) {
        setChosenIndex(null);
        setAnswerError(err instanceof Error ? err.message : t('room.answerErr', { status: 0 }));
      } finally {
        setSending(false);
      }
    },
    [pin, stored, sending, refresh, t],
  );

  // 1-4 tuşları ile cevap seçme. Yazı alanında yazarken tetiklenmez.
  useEffect(() => {
    if (status !== 'active' || !question || answer || sending || remaining <= 0) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      const index = ['1', '2', '3', '4'].indexOf(event.key);
      if (index < 0 || index >= question.options.length) return;
      event.preventDefault();
      void submitAnswer(index);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, question, answer, sending, remaining, submitAnswer]);

  // Lobide karakter değiştir: hemen göster, sunucuya jetonla kaydet.
  const changeSkin = useCallback(
    async (nextSkin: string) => {
      if (!stored) return;
      const previous = stored;
      const updated = { ...stored, skin: nextSkin };
      setStored(updated);
      saveStoredPlayer(pin, updated);
      setSkinError(null);
      try {
        const response = await fetch(`/api/games/${pin}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'skin',
            playerId: stored.playerId,
            playerToken: stored.token,
            skin: nextSkin,
          }),
        });
        const payload = await readJson<{ error?: string }>(response);
        if (!response.ok) throw new Error(payload?.error ?? t('room.skinErr'));
        await refresh();
      } catch (err) {
        setStored(previous);
        saveStoredPlayer(pin, previous);
        setSkinError(err instanceof Error ? err.message : t('room.skinErr'));
      }
    },
    [pin, stored, refresh, t],
  );

  if (!checked) {
    return <main className="px-5 py-20 text-center text-white/50">{t('common.loading')}</main>;
  }

  if (!stored) {
    return (
      <main className="mx-auto max-w-md px-5 py-20 text-center">
        <p className="text-lg font-bold">{t('room.notJoined')}</p>
        <p className="mt-2 text-sm text-white/50">{t('room.rejoin')}</p>
        <Link href={`/play?pin=${pin}`} className="btn-primary mt-6">
          {t('nav.join')}
        </Link>
      </main>
    );
  }

  if (error && !state) {
    return (
      <main className="mx-auto max-w-md px-5 py-20 text-center">
        <p className="text-lg font-bold text-neon-pink">{error}</p>
        <Link href="/play" className="btn-secondary mt-6">
          {t('common.back')}
        </Link>
      </main>
    );
  }

  if (!state) {
    return <main className="px-5 py-20 text-center text-white/50">{t('room.connecting')}</main>;
  }

  // Beraberlikte aynı puandaki herkes aynı sırayı alır.
  const myScore = state.me?.score ?? 0;
  const rank = state.me ? state.players.filter((player) => player.score > myScore).length + 1 : 0;
  const rankOf = (score: number) => state.players.filter((player) => player.score > score).length + 1;
  const winners = state.winners ?? (state.winner ? [state.winner] : []);
  const winnerTeams = state.winnerTeams ?? (state.winnerTeam ? [state.winnerTeam] : []);
  const iTied = winners.length > 1 && winners.some((w) => w.id === stored.playerId);
  const answered = answer !== null;

  const box = answer?.box ?? null;

  return (
    <main
      ref={rootRef}
      className={`relative mx-auto w-full px-4 py-6 sm:px-6 [overflow-anchor:none] ${
        quizView ? 'flex min-h-dvh max-w-5xl flex-col justify-center' : 'max-w-3xl'
      } ${isFullscreen ? 'flex min-h-dvh max-w-none flex-col justify-center' : ''} ${
        isFullscreen && !quizView ? 'bg-space-950' : ''
      }`}
    >
      {quizView && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
          <div className="absolute inset-0 h-full w-full opacity-80 [&>div]:!h-full [&>div]:w-full">
            <GameScene
              mode={state.session.gameMode}
              lobbyStyle={state.session.lobbyStyle}
              status={status}
              players={state.players}
              teams={state.teams}
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-space-950/85 via-space-950/50 to-space-950/90" />
        </div>
      )}
      <div className="relative z-10">
      {(!online || error) && (
        <div className="mb-3 rounded-xl border border-neon-amber/40 bg-neon-amber/10 px-3 py-2 text-xs font-semibold text-neon-amber">
          ⚠️ {online ? t('room.offline') : t('room.noInternet')}
        </div>
      )}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <SkinIcon skin={stored.skin} size={34} />
          <div>
            <p className="text-sm font-black text-white">{stored.nickname}</p>
            <p className="text-[11px] text-white/45">
              PIN {pin} · {state.session.title}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-right sm:gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">{t('room.step')}</p>
            <p className="font-mono text-xl font-black text-neon-lime">
              {state.me?.step ?? 0}
              <span className="text-xs text-white/35">/{summitSteps}</span>
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">{t('room.score')}</p>
            <p className="font-mono text-xl font-black text-neon-cyan">{state.me?.score ?? 0}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Altın</p>
            <p className="font-mono text-xl font-black text-amber-300">🪙 {gold}</p>
          </div>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="btn-secondary h-9 px-2.5 text-xs"
            title={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
          >
            {isFullscreen ? '🗗' : '⛶'}
          </button>
        </div>
      </header>

      {hostToken && status !== 'finished' && (
        <section className="mt-4 rounded-xl border border-neon-cyan/35 bg-neon-cyan/10 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-widest text-neon-cyan">
              {t('room.demo')}
              {' · '}
              {state.session.gameMode !== 'station' ? t('room.walkHint') : t('room.teamMode')}
            </p>
            {status === 'waiting' ? (
              <button
                type="button"
                className="btn-primary px-4 py-1.5 text-xs"
                disabled={hostBusy}
                onClick={() => void hostAction('start')}
              >
                {t('common.start')}
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn-primary px-4 py-1.5 text-xs"
                  disabled={hostBusy}
                  onClick={() => void hostAction('next')}
                >
                  {state.session.currentQuestionIndex + 1 >= state.session.totalQuestions
                    ? t('common.finished')
                    : t('common.next')}
                </button>
                <button
                  type="button"
                  className="btn-danger px-3 py-1.5 text-xs"
                  disabled={hostBusy}
                  onClick={() => void hostAction('finish')}
                >
                  {t('common.finish')}
                </button>
              </div>
            )}
          </div>
          {hostError && <p className="mt-2 text-xs font-semibold text-neon-pink">{hostError}</p>}
        </section>
      )}

      {chatOpen && status !== 'finished' && (
        <div className="mt-4">
          <LobbyChat
            pin={pin}
            playerId={stored.playerId}
            playerToken={stored.token}
            messages={state.chat ?? []}
            open={chatOpen}
            onClose={() => setChatOpen(false)}
            onRefresh={refresh}
          />
        </div>
      )}

      {status === 'waiting' && (
        <section className="mt-4 space-y-3 animate-fade-up">
          <div className="card overflow-hidden p-0">
            <GameScene mode={state.session.gameMode} lobbyStyle={state.session.lobbyStyle} status="waiting" players={state.players} teams={state.teams} />
          </div>
          <div className="card flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold">{t('room.waitingTeacher')}</p>
              <p className="text-xs text-white/45">
                {t(`mode.${state.session.gameMode}`)} ·{' '}
                {t('room.playersInLobby', { n: state.players.length })}
              </p>
              {state.session.totalQuestions >= 2 && (
                <p className="mt-1 text-[11px] font-semibold text-neon-amber">
                  {t('room.meteor')}
                </p>
              )}
            </div>
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-neon-lime" />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary flex-1 px-3 py-2 text-xs"
              onClick={() => setSkinOpen((open) => !open)}
            >
              🎭 {t('room.changeSkin')}
            </button>
            <button
              type="button"
              className="btn-secondary flex-1 px-3 py-2 text-xs"
              onClick={() => setChatOpen((open) => !open)}
            >
              💬 {t('room.chat')} (T)
            </button>
          </div>

          {skinOpen && (
            <div className="card animate-slide-up">
              <p className="text-xs font-bold uppercase tracking-widest text-white/45">
                {t('room.changeSkin')}
              </p>
              <SkinChooser skin={stored.skin} onChange={(next) => void changeSkin(next)} showDrawLink={false} />
              {skinError && <p className="mt-2 text-xs font-semibold text-neon-pink">{skinError}</p>}
            </div>
          )}
        </section>
      )}

      {status === 'active' && question && (
        <section className="mt-4 space-y-3">
          {!quizView && (
            <div className="card overflow-hidden p-0">
              <GameScene mode={state.session.gameMode} status="active" players={state.players} teams={state.teams} />
            </div>
          )}

          {state.teams && state.teams.length > 0 && (
            <div className="card">
              <p className="text-[11px] font-bold uppercase tracking-widest text-white/45">
                {t('room.teamRanking')}
              </p>
              <ul className="mt-2 space-y-1.5">
                {state.teams.map((team, index) => (
                  <li
                    key={team.id}
                    className="flex items-center justify-between rounded-lg border px-3 py-1.5 text-sm"
                    style={{ borderColor: `${team.color}66`, backgroundColor: `${team.color}14` }}
                  >
                    <span className="font-semibold text-white/90">
                      <span className="mr-1.5 text-[11px] text-white/40">{index + 1}.</span>
                      {team.leading ? '👑 ' : ''}
                      {team.name}
                      <span className="ml-1.5 text-[10px] font-normal text-white/45">
                        {t('room.teamMembers', { n: team.members })}
                      </span>
                    </span>
                    <span className="text-[11px] font-semibold" style={{ color: team.color }}>
                      {t('room.teamModules', { n: team.modules })} · {team.score}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] leading-relaxed text-white/40">
                {t('room.teamRule')}
              </p>
            </div>
          )}

          <div className="card">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-widest text-white/45">
                {t('room.path')}
              </p>
              <p className="font-mono text-sm font-black text-neon-cyan">
                {t('room.stepProgress', { step, summit: summitSteps })}
              </p>
            </div>
            <div className="relative mt-2 h-3 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-neon-cyan via-neon-lime to-neon-amber transition-[width] duration-300"
                style={{ width: `${Math.max(2, (step / summitSteps) * 100)}%` }}
              />
              <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[9px]" aria-hidden>
                🚩
              </span>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-white/40">
              {t('room.rule', {
                min: stepsPerCorrect,
                max: stepsPerCorrect + fastStepBonus,
                sec: state.play.questionSeconds,
              })}
            </p>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge">
                  {t('room.question')} {question.index + 1} / {state.session.totalQuestions}
                </span>
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-bold text-white/60">
                  👥 {state.session.answeredCount}/{state.players.length}
                </span>
                {question.meteor && (
                  <span className="rounded-full border border-neon-amber/60 bg-neon-amber/15 px-2.5 py-0.5 text-[11px] font-black text-neon-amber">
                    {t('room.meteorQuestion')}
                  </span>
                )}
              </div>
              <span
                className={`font-mono text-base font-black ${
                  remaining <= 5 ? 'text-neon-pink' : 'text-neon-cyan'
                }`}
              >
                {remaining}s
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  remaining <= 5 ? 'bg-neon-pink' : 'bg-neon-cyan'
                }`}
                style={{ width: `${(remaining / question.timeLimit) * 100}%` }}
              />
            </div>

            <p className={`mt-3 font-black leading-snug ${quizView ? 'text-xl sm:text-2xl' : 'text-base font-bold'}`}>
              {question.text}
            </p>
            {question.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={question.imageUrl}
                src={question.imageUrl}
                alt={t('room.imageAlt')}
                className="animate-img-in mx-auto mt-2 max-h-52 w-auto max-w-full rounded-xl border border-white/10 bg-white p-1 object-contain"
              />
            )}

            <div className={`mt-4 grid gap-2.5 ${quizView ? 'sm:grid-cols-2' : ''}`}>
              {question.options.map((option, index) => {
                const isCorrectOption = answer?.correctOptionIndex === index;
                const isChosen = chosenIndex === index;
                const colors = [
                  'bg-[#e21b3c]',
                  'bg-[#1368ce]',
                  'bg-[#d89e00]',
                  'bg-[#26890c]',
                ];
                const symbols = ['▲', '◆', '●', '■'];

                let style = `${colors[index % colors.length]} hover:brightness-110`;
                if (answered) {
                  if (isCorrectOption) {
                    style = 'bg-[#26890c] ring-4 ring-neon-lime';
                  } else if (isChosen) {
                    style = 'bg-[#b91c1c] opacity-90';
                  } else {
                    style = 'bg-white/10 opacity-45';
                  }
                }

                return (
                  <button
                    key={index}
                    type="button"
                    disabled={answered || sending || remaining === 0}
                    onClick={() => void submitAnswer(index)}
                    className={`flex items-center gap-3 rounded-2xl px-4 py-4 text-left text-base font-bold text-white shadow-lg transition ${style} ${
                      quizView && !answered ? 'sm:py-6 sm:text-lg' : ''
                    }`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/25 text-sm font-black">
                      {symbols[index] ?? ['A', 'B', 'C', 'D'][index]}
                    </span>
                    <span>{option}</span>
                    {sending && isChosen && (
                      <span className="ml-auto text-[11px] font-semibold text-white/70">
                        {t('room.sending')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-white/35">{t('room.keyHint')}</p>

            {answerError && (
              <p className="mt-3 text-xs font-semibold text-neon-pink">{answerError}</p>
            )}

            {answer && (
              <div
                className={`mt-3 rounded-xl border p-3 text-sm animate-pop-in ${
                  answer.correct
                    ? 'border-neon-lime/50 bg-neon-lime/10 text-neon-lime'
                    : 'border-neon-pink/50 bg-neon-pink/10 text-neon-pink'
                }`}
              >
                {answer.duplicate
                  ? answer.correct
                    ? t('room.dupSaved')
                    : t('room.dupWrong')
                  : answer.correct
                    ? t('room.correct', {
                        pts: answer.gained,
                        sec: Math.round(answer.speedMs / 100) / 10,
                        streak: answer.streak,
                      })
                    : t('room.wrong')}
                {answer.correct && answer.meteor && (
                  <span className="mt-1 block font-black">{t('room.meteorBonus')}</span>
                )}
              </div>
            )}

            {box && (
              <div
                className={`mt-3 rounded-2xl border p-4 animate-pop-in ${
                  box.tier === 'bad'
                    ? 'border-white/15 bg-space-900/70 text-white/80'
                    : box.tier === 'gold'
                      ? 'border-amber-400/60 bg-amber-400/10'
                      : box.tier === 'silver'
                        ? 'border-slate-300/50 bg-slate-300/10'
                        : 'border-orange-400/50 bg-orange-400/10'
                }`}
              >
                <p className="text-[11px] font-bold uppercase tracking-widest text-white/45">
                  🎁 Sürpriz Kutu
                </p>
                <p className="mt-1 text-xl font-black text-white">
                  {box.emoji} {box.title}
                </p>
                <p className="mt-1 text-sm text-white/70">{box.message}</p>
                {box.gold > 0 && (
                  <p className="mt-1 text-sm font-black text-amber-300">+{box.gold} altın</p>
                )}
              </div>
            )}

            {answer && state.session.answeredCount < state.players.length && (
              <p className="mt-3 text-center text-xs font-semibold text-white/50">
                Cevabın kaydedildi. Herkes cevaplayınca sıradaki soruya geçilir…
              </p>
            )}

            {!answer && remaining === 0 && (
              <p className="mt-3 text-xs font-semibold text-neon-amber">{t('room.timeUp')}</p>
            )}
          </div>

          <p className="text-center text-[11px] text-white/40">
            {t('room.rank', {
              rank: rank > 0 ? `${rank}. / ${state.players.length}` : '-',
              streak: state.me?.streak ?? 0,
            })}
          </p>
        </section>
      )}

      {status === 'finished' && (
        <section className="mt-4 space-y-3 animate-fade-up">
          <div className="card overflow-hidden p-0">
            <GameScene mode={state.session.gameMode} status="finished" players={state.players} teams={state.teams} />
          </div>
          <div className="card">
            {winnerTeams.length > 1 && (
              <div className="mb-3 rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-3">
                <p className="text-sm font-black text-neon-amber">
                  {t('room.tieTeam', { names: winnerTeams.map((team) => team.name).join(' · ') })}
                </p>
                <p className="mt-0.5 text-[11px] text-white/50">
                  {t('room.tieTeamSub', { score: winnerTeams[0].score, modules: winnerTeams[0].modules })}
                </p>
              </div>
            )}
            {winnerTeams.length === 1 && (
              <div className="mb-3 rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-3">
                <p className="text-sm font-black text-neon-amber">
                  {t('room.winnerTeam', { name: winnerTeams[0].name })}
                </p>
                <p className="mt-0.5 text-[11px] text-white/50">
                  {t('room.winnerTeamSub', {
                    modules: winnerTeams[0].modules,
                    score: winnerTeams[0].score,
                    correct: winnerTeams[0].correctCount,
                  })}
                </p>
              </div>
            )}
            {iTied && (
              <div className="mb-3 rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-3">
                <p className="text-sm font-black text-neon-amber">
                  {t('room.tieYou', { score: winners[0].score, n: winners.length })}
                </p>
                <p className="mt-0.5 text-[11px] text-white/50">
                  {winners.slice(0, 10).map((w) => w.nickname).join(', ')}
                  {winners.length > 10 ? ` +${winners.length - 10}` : ''}
                </p>
              </div>
            )}
            {winners.length > 1 && !iTied && (
              <div className="mb-3 rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-3">
                <p className="text-sm font-black text-neon-amber">
                  {t('room.tieWinners', { score: winners[0].score, n: winners.length })}
                </p>
                <p className="mt-0.5 text-[11px] text-white/50">
                  {winners.slice(0, 10).map((w) => w.nickname).join(', ')}
                  {winners.length > 10 ? ` +${winners.length - 10}` : ''}
                </p>
              </div>
            )}
            {winners.length === 1 && (
              <div className="mb-3 rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-3">
                <p className="text-sm font-black text-neon-amber">
                  🏆 {winners[0].nickname}{' '}
                  {winners[0].summit ? t('room.winnerSummit') : t('room.winnerTop')}
                </p>
                <p className="mt-0.5 text-[11px] text-white/50">
                  {winners[0].step} {t('room.step')} · {winners[0].score} {t('room.score')}
                </p>
              </div>
            )}
            <p className="text-sm font-bold">
              {t('room.finished')}{' '}
              {rank > 0 ? `${rank}. / ${state.players.length}` : ''}
            </p>
            <ul className="mt-3 space-y-1.5">
              {state.players.slice(0, 10).map((player) => (
                <li
                  key={player.id}
                  className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-sm ${
                    player.id === stored.playerId ? 'bg-neon-cyan/10 text-white' : 'bg-white/5 text-white/70'
                  }`}
                >
                  <span>
                    <span className="mr-2 text-white/40">{rankOf(player.score)}.</span>
                    {player.nickname}
                  </span>
                  <span className="text-[11px] text-white/40">
                    {player.step} {t('room.step')} ·{' '}
                    <span className="font-mono font-bold text-neon-cyan">{player.score}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/play" className="btn-secondary mt-4 w-full">
              {t('room.newGame')}
            </Link>
          </div>
        </section>
      )}
      </div>
    </main>
  );
}
