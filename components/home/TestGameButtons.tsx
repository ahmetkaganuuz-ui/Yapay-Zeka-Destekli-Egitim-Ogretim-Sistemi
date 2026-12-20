'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { readJson } from '@/lib/readJson';
import { useI18n } from '@/lib/i18n';
import type { Difficulty, GameMode } from '@/lib/types';
import { saveStoredPlayer } from '@/lib/playerSession';

const TEST_QUIZ_ID = 'gunes-sistemi';

const TEST_MODES: Array<{ mode: GameMode; icon: string }> = [
  { mode: 'tower', icon: '🏗️' },
  { mode: 'race', icon: '🚀' },
  { mode: 'defense', icon: '🏰' },
];

interface CatalogQuiz {
  title: string;
  subject: string;
  difficulty: Difficulty;
  questions: Array<{
    questionText: string;
    options: string[];
    correctOptionIndex: number;
    timeLimit: number;
  }>;
}

interface CreatedGame {
  pinCode: string;
  hostToken: string;
  error?: string;
}

interface JoinedPlayer {
  playerId: string;
  nickname: string;
  skin: string;
  playerToken?: string;
  error?: string;
}

/** Katalogdaki hazır testle anında oyun kurar, demo oyuncu ekler ve tek sekmede oynanabilir odayı açar. */
export function TestGameButtons() {
  const router = useRouter();
  const { t } = useI18n();
  const [busy, setBusy] = useState<GameMode | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(mode: GameMode) {
    setBusy(mode);
    setError(null);
    try {
      const quizResponse = await fetch(`/api/catalog?id=${TEST_QUIZ_ID}`);
      const quiz = await readJson<CatalogQuiz & { error?: string }>(quizResponse);
      if (!quizResponse.ok || !quiz) {
        throw new Error(quiz?.error ?? `Test yüklenemedi (HTTP ${quizResponse.status}).`);
      }

      const createResponse = await fetch('/api/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacherEmail: 'deneme@tubitak.local',
          title: quiz.title,
          subject: quiz.subject,
          difficulty: quiz.difficulty,
          gameMode: mode,
          questions: quiz.questions.map((question) => ({
            questionText: question.questionText,
            options: question.options,
            correctOptionIndex: question.correctOptionIndex,
            timeLimit: question.timeLimit,
          })),
        }),
      });
      const created = await readJson<CreatedGame>(createResponse);
      if (!createResponse.ok || !created) {
        throw new Error(created?.error ?? `Oyun kurulamadı (HTTP ${createResponse.status}).`);
      }

      const joinResponse = await fetch(`/api/games/${created.pinCode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'join',
          nickname: 'Deneme Oyuncusu',
          realName: 'Deneme Oyuncusu',
          skin: 'astro',
        }),
      });
      const joined = await readJson<JoinedPlayer>(joinResponse);
      if (!joinResponse.ok || !joined) {
        throw new Error(joined?.error ?? `Demo oyuncu katılamadı (HTTP ${joinResponse.status}).`);
      }

      // Oyuncu odası oturum bilgisini depodan okur (sekme + kalıcı depo).
      saveStoredPlayer(created.pinCode, {
        playerId: joined.playerId,
        nickname: joined.nickname,
        skin: joined.skin,
        token: joined.playerToken,
      });

      // Deneme modu: oyuncu ekranı + ev sahibi kontrolü tek sekmede.
      router.push(`/play/${created.pinCode}?host=${created.hostToken}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Oyun kurulamadı.');
      setBusy(null);
    }
  }

  return (
    <div className="mt-4">
      <p className="text-[11px] font-bold uppercase tracking-widest text-white/35">
        {t('home.try')}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {TEST_MODES.map((item) => (
          <button
            key={item.mode}
            type="button"
            className="btn-secondary px-3 py-1.5 text-xs"
            disabled={busy !== null}
            onClick={() => void start(item.mode)}
          >
            {busy === item.mode ? t('home.preparing') : `${item.icon} ${t(`mode.${item.mode}`)}`}
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-xs text-neon-pink">{error}</p>}
    </div>
  );
}
