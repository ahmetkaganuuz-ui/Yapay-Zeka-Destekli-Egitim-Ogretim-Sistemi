'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { GameScene } from '@/components/three/GameScene';
import { useGameState } from '@/lib/useGameState';
import { useCountdown } from '@/lib/useCountdown';
import { getSkin } from '@/lib/skins';
import { readJson } from '@/lib/readJson';
import { PLAY, refillEnergy } from '@/lib/gameplay';
import { GAME_MODE_LABELS, type AnswerResult } from '@/lib/types';

interface StoredPlayer {
  playerId: string;
  nickname: string;
  skin: string;
}

export function PlayerRoom({ pin, hostToken }: { pin: string; hostToken?: string }) {
  const [stored, setStored] = useState<StoredPlayer | null>(null);
  const [checked, setChecked] = useState(false);
  const [answer, setAnswer] = useState<AnswerResult | null>(null);
  const [chosenIndex, setChosenIndex] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [answerError, setAnswerError] = useState<string | null>(null);
  const [hostBusy, setHostBusy] = useState(false);
  const [hostError, setHostError] = useState<string | null>(null);
  const [climb, setClimb] = useState<{ step: number; energy: number; energyAt: number } | null>(null);
  const [hopBusy, setHopBusy] = useState(false);
  const [hopNotice, setHopNotice] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const raw = window.sessionStorage.getItem(`tubitak:player:${pin}`);
    if (raw) {
      try {
        setStored(JSON.parse(raw) as StoredPlayer);
      } catch {
        setStored(null);
      }
    }
    setChecked(true);
  }, [pin]);

  const { state, error, refresh } = useGameState(pin, { playerId: stored?.playerId ?? null });

  const questionIndex = state?.session.currentQuestionIndex ?? -1;
  const status = state?.session.status ?? 'waiting';

  // Yeni soruya geçildiğinde yerel cevap durumunu sıfırla.
  useEffect(() => {
    setAnswer(null);
    setChosenIndex(null);
    setAnswerError(null);
  }, [questionIndex, status]);

  // Nefes göstergesi yalnızca dolarken canlı tutulur; doluyken gereksiz
  // yeniden çizim yapılmaz.

  // Sunucudan gelen basamak bilgisini yerel tırmanma durumuna aktar.
  const myStep = state?.me?.step ?? 0;
  useEffect(() => {
    setClimb((previous) => {
      if (previous && previous.step === myStep) return previous;
      return {
        step: myStep,
        energy: previous?.energy ?? PLAY.maxEnergy,
        energyAt: previous?.energyAt ?? Date.now(),
      };
    });
  }, [myStep]);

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
          throw new Error(payload?.error ?? `İşlem başarısız (HTTP ${response.status}).`);
        }
        await refresh();
      } catch (err) {
        setHostError(err instanceof Error ? err.message : 'İşlem başarısız.');
      } finally {
        setHostBusy(false);
      }
    },
    [pin, hostToken, hostBusy, refresh],
  );

  const question = state?.session.question ?? null;
  const remaining = useCountdown(
    status === 'active' ? state?.session.questionStartedAt ?? null : null,
    question?.timeLimit ?? PLAY.questionSeconds,
  );

  const summitSteps = state?.play?.summitSteps ?? PLAY.summitSteps;
  const maxEnergy = state?.play?.maxEnergy ?? PLAY.maxEnergy;
  const energy = climb ? refillEnergy(climb, now).energy : maxEnergy;
  const step = climb?.step ?? myStep;

  // Nefes dolarken 500 ms'de bir sayaç çalışır; dolunca zamanlayıcı durur.
  useEffect(() => {
    if (status !== 'active' || !climb) return;
    if (refillEnergy(climb, Date.now()).energy >= maxEnergy) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [status, climb, maxEnergy]);

  // Parkur: zıpla — basamak kazan, nefes harca.
  const hop = useCallback(async () => {
    if (!stored || hopBusy || status !== 'active') return;
    if (energy < 1) {
      setHopNotice('Nefes doluyor… biraz bekle.');
      return;
    }
    setHopBusy(true);
    setHopNotice(null);
    try {
      const response = await fetch(`/api/games/${pin}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'hop', playerId: stored.playerId }),
      });
      const payload = await readJson<{ step?: number; energy?: number; error?: string }>(response);
      if (!response.ok || !payload) {
        setHopNotice(payload?.error ?? 'Zıplanamadı.');
        return;
      }
      setClimb({
        step: Number(payload.step ?? step),
        energy: Number(payload.energy ?? 0),
        energyAt: Date.now(),
      });
    } catch {
      setHopNotice('Bağlantı kurulamadı, tekrar dene.');
    } finally {
      setHopBusy(false);
    }
  }, [pin, stored, hopBusy, status, energy, step]);

  // Boşluk tuşu da zıplatır (telefonda büyük düğme).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || status !== 'active') return;
      event.preventDefault();
      void hop();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hop, status]);

  const submitAnswer = useCallback(
    async (optionIndex: number) => {
      if (!stored || sending) return;
      setSending(true);
      setAnswerError(null);
      setChosenIndex(optionIndex);
      try {
        const response = await fetch(`/api/games/${pin}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'answer',
            playerId: stored.playerId,
            optionIndex,
          }),
        });
        const payload = await readJson<AnswerResult & { error?: string }>(response);
        if (!response.ok || !payload) {
          throw new Error(payload?.error ?? `Cevap gönderilemedi (HTTP ${response.status}).`);
        }
        setAnswer(payload);
      } catch (err) {
        setChosenIndex(null);
        setAnswerError(err instanceof Error ? err.message : 'Cevap gönderilemedi.');
      } finally {
        setSending(false);
      }
    },
    [pin, stored, sending],
  );

  if (!checked) {
    return <main className="px-5 py-20 text-center text-white/50">Yükleniyor…</main>;
  }

  if (!stored) {
    return (
      <main className="mx-auto max-w-md px-5 py-20 text-center">
        <p className="text-lg font-bold">Bu odaya katılmadın.</p>
        <p className="mt-2 text-sm text-white/50">PIN ve takma adını girerek lobiye dön.</p>
        <Link href={`/play?pin=${pin}`} className="btn-primary mt-6">
          Oyuna Katıl
        </Link>
      </main>
    );
  }

  if (error && !state) {
    return (
      <main className="mx-auto max-w-md px-5 py-20 text-center">
        <p className="text-lg font-bold text-neon-pink">{error}</p>
        <Link href="/play" className="btn-secondary mt-6">
          Geri dön
        </Link>
      </main>
    );
  }

  if (!state) {
    return <main className="px-5 py-20 text-center text-white/50">Odaya bağlanılıyor…</main>;
  }

  const skin = getSkin(stored.skin);
  const rank = state.players.findIndex((player) => player.id === stored.playerId) + 1;
  const answered = answer !== null;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl" aria-hidden>
            {skin.emoji}
          </span>
          <div>
            <p className="text-sm font-black text-white">{stored.nickname}</p>
            <p className="text-[11px] text-white/45">
              PIN {pin} · {state.session.title}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-right">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Basamak</p>
            <p className="font-mono text-xl font-black text-neon-lime">
              {state.me?.step ?? 0}
              <span className="text-xs text-white/35">/{summitSteps}</span>
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Puan</p>
            <p className="font-mono text-xl font-black text-neon-cyan">{state.me?.score ?? 0}</p>
          </div>
        </div>
      </header>

      {hostToken && status !== 'finished' && (
        <section className="mt-4 rounded-xl border border-neon-cyan/35 bg-neon-cyan/10 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-widest text-neon-cyan">
              Deneme modu · ev sahibi kontrolü
            </p>
            {status === 'waiting' ? (
              <button
                type="button"
                className="btn-primary px-4 py-1.5 text-xs"
                disabled={hostBusy}
                onClick={() => void hostAction('start')}
              >
                ▶ Oyunu Başlat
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
                    ? '🏁 Oyunu Bitir'
                    : 'Sonraki Soru →'}
                </button>
                <button
                  type="button"
                  className="btn-danger px-3 py-1.5 text-xs"
                  disabled={hostBusy}
                  onClick={() => void hostAction('finish')}
                >
                  Bitir
                </button>
              </div>
            )}
          </div>
          {hostError && <p className="mt-2 text-xs font-semibold text-neon-pink">{hostError}</p>}
        </section>
      )}

      {status === 'waiting' && (
        <section className="mt-4 space-y-3">
          <div className="card overflow-hidden p-0">
            <GameScene mode={state.session.gameMode} status="waiting" players={state.players} />
          </div>
          <div className="card flex items-center justify-between">
            <div>
              <p className="text-sm font-bold">Öğretmenin başlatması bekleniyor…</p>
              <p className="text-xs text-white/45">
                {GAME_MODE_LABELS[state.session.gameMode]} · {state.players.length} oyuncu lobide
              </p>
            </div>
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-neon-lime" />
          </div>
        </section>
      )}

      {status === 'active' && question && (
        <section className="mt-4 space-y-3">
          <div className="card overflow-hidden p-0">
            <GameScene mode={state.session.gameMode} status="active" players={state.players} />
          </div>

          <div className="card">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-widest text-white/45">
                🏔️ Parkur · Kule Tırmanışı
              </p>
              <p className="font-mono text-sm font-black text-neon-cyan">
                {step} / {summitSteps} basamak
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
            <div className="mt-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Nefes</p>
                <div className="mt-1 flex gap-1">
                  {Array.from({ length: maxEnergy }, (_, index) => (
                    <span
                      key={index}
                      className={`h-2.5 w-6 rounded-sm transition-colors ${
                        index < energy ? 'bg-neon-lime' : 'bg-white/15'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <button
                type="button"
                className="btn-primary px-5 py-2.5 text-sm"
                disabled={hopBusy || energy < 1}
                onClick={() => void hop()}
              >
                🦘 Zıpla {energy >= 1 ? '(Boşluk)' : ''}
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-white/40">
              Doğru cevap <span className="font-bold text-neon-lime">+8 basamak</span>, yanlış cevap{' '}
              <span className="font-bold text-neon-pink">−3</span>. Zıplamak nefes harcar. Zirveye ilk
              ulaşan oyunu kazanır; yeni soru her {state.play.questionSeconds} saniyede gelir.
            </p>
            {hopNotice && (
              <p className="mt-1 text-[11px] font-semibold text-neon-amber">{hopNotice}</p>
            )}
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <span className="badge">
                Soru {question.index + 1} / {state.session.totalQuestions}
              </span>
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

            <p className="mt-3 text-base font-bold leading-snug">{question.text}</p>
            {question.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={question.imageUrl}
                alt="Soru görseli"
                className="mx-auto mt-2 max-h-52 w-auto max-w-full rounded-xl border border-white/10 bg-white p-1 object-contain"
              />
            )}

            <div className="mt-3 grid gap-2">
              {question.options.map((option, index) => {
                const isCorrectOption = answer?.correctOptionIndex === index;
                const isChosen = chosenIndex === index;

                let style = 'border-white/10 bg-space-900/50 text-white/80 hover:border-white/30';
                if (answered) {
                  if (isCorrectOption) {
                    style = 'border-neon-lime/70 bg-neon-lime/15 text-neon-lime font-bold';
                  } else if (isChosen) {
                    style = 'border-neon-pink/70 bg-neon-pink/15 text-neon-pink';
                  } else {
                    style = 'border-white/10 bg-space-900/30 text-white/40';
                  }
                }

                return (
                  <button
                    key={index}
                    type="button"
                    disabled={answered || sending || remaining === 0}
                    onClick={() => void submitAnswer(index)}
                    className={`rounded-xl border px-3.5 py-3 text-left text-sm transition ${style}`}
                  >
                    <span className="mr-2 text-[11px] font-black text-white/40">
                      {['A', 'B', 'C', 'D'][index]}
                    </span>
                    {option}
                    {sending && isChosen && (
                      <span className="ml-2 text-[11px] font-semibold text-white/45">
                        gönderiliyor…
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {answerError && (
              <p className="mt-3 text-xs font-semibold text-neon-pink">{answerError}</p>
            )}

            {answer && (
              <div
                className={`mt-3 rounded-xl border p-3 text-sm ${
                  answer.correct
                    ? 'border-neon-lime/50 bg-neon-lime/10 text-neon-lime'
                    : 'border-neon-pink/50 bg-neon-pink/10 text-neon-pink'
                }`}
              >
                {answer.correct
                  ? `Doğru! +${answer.gained} puan (${Math.round(answer.speedMs / 100) / 10} sn, seri ${answer.streak})`
                  : 'Yanlış cevap. Seri sıfırlandı, sonraki soruda toparla!'}
              </div>
            )}

            {!answer && remaining === 0 && (
              <p className="mt-3 text-xs font-semibold text-neon-amber">Süre doldu.</p>
            )}
          </div>

          <p className="text-center text-[11px] text-white/40">
            Sıralaman: {rank > 0 ? `${rank}. / ${state.players.length}` : '-'} · Seri: {state.me?.streak ?? 0}
          </p>
        </section>
      )}

      {status === 'finished' && (
        <section className="mt-4 space-y-3">
          <div className="card overflow-hidden p-0">
            <GameScene mode={state.session.gameMode} status="finished" players={state.players} />
          </div>
          <div className="card">
            {state.winner && (
              <div className="mb-3 rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-3">
                <p className="text-sm font-black text-neon-amber">
                  🏆 {state.winner.nickname}{' '}
                  {state.winner.summit
                    ? 'zirveye ulaştı ve oyunu kazandı!'
                    : 'kulede en yüksekte bitirip oyunu kazandı!'}
                </p>
                <p className="mt-0.5 text-[11px] text-white/50">
                  {state.winner.step} basamak · {state.winner.score} puan
                </p>
              </div>
            )}
            <p className="text-sm font-bold">
              Oyun bitti! {rank > 0 ? `Sıralaman: ${rank}. / ${state.players.length}` : ''}
            </p>
            <ul className="mt-3 space-y-1.5">
              {state.players.slice(0, 10).map((player, index) => (
                <li
                  key={player.id}
                  className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-sm ${
                    player.id === stored.playerId ? 'bg-neon-cyan/10 text-white' : 'bg-white/5 text-white/70'
                  }`}
                >
                  <span>
                    <span className="mr-2 text-white/40">{index + 1}.</span>
                    {player.nickname}
                  </span>
                  <span className="text-[11px] text-white/40">{player.step} basamak · </span>
                  <span className="font-mono font-bold text-neon-cyan">{player.score}</span>
                </li>
              ))}
            </ul>
            <Link href="/play" className="btn-secondary mt-4 w-full">
              Yeni Oyuna Katıl
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
