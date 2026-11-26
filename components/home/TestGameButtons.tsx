'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { GameMode } from '@/lib/types';

const TEST_QUIZ_ID = 'gunes-sistemi';

const TEST_MODES: Array<{ mode: GameMode; label: string }> = [
  { mode: 'tower', label: '🏗️ Kule Tırmanışı' },
  { mode: 'race', label: '🚀 Uzay Yarışı' },
  { mode: 'defense', label: '🏰 Kale Savunması' },
];

/** Katalogdaki hazır testle anında oyun kurar, demo oyuncu ekler ve tek sekmede oynanabilir odayı açar. */
export function TestGameButtons() {
  const router = useRouter();
  const [busy, setBusy] = useState<GameMode | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(mode: GameMode) {
    setBusy(mode);
    setError(null);
    try {
      const quizResponse = await fetch(`/api/catalog?id=${TEST_QUIZ_ID}`);
      const quiz = await quizResponse.json();
      if (!quizResponse.ok) throw new Error(quiz?.error ?? 'Test yüklenemedi.');

      const createResponse = await fetch('/api/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacherEmail: 'deneme@tubitak.local',
          title: quiz.title,
          subject: quiz.subject,
          difficulty: quiz.difficulty,
          gameMode: mode,
          questions: (quiz.questions as Array<{
            questionText: string;
            options: string[];
            correctOptionIndex: number;
            timeLimit: number;
          }>).map((question) => ({
            questionText: question.questionText,
            options: question.options,
            correctOptionIndex: question.correctOptionIndex,
            timeLimit: question.timeLimit,
          })),
        }),
      });
      const created = await createResponse.json();
      if (!createResponse.ok) throw new Error(created?.error ?? 'Oyun kurulamadı.');

      const joinResponse = await fetch(`/api/games/${created.pinCode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join', nickname: 'Deneme Oyuncusu', skin: 'astro' }),
      });
      const joined = await joinResponse.json();
      if (!joinResponse.ok) throw new Error(joined?.error ?? 'Demo oyuncu katılamadı.');

      // Oyuncu odası oturum bilgisini sessionStorage'dan okur.
      window.sessionStorage.setItem(
        `tubitak:player:${created.pinCode}`,
        JSON.stringify({ playerId: joined.playerId, nickname: joined.nickname, skin: joined.skin }),
      );

      // Deneme modu: oyuncu ekranı + ev sahibi kontrolü tek sekmede.
      router.push(`/play/${created.pinCode}?host=${created.hostToken}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Oyun kurulamadı.');
      setBusy(null);
    }
  }

  return (
    <div className="mt-4">
      <p className="text-[11px] font-bold uppercase tracking-widest text-white/35">Oyunu Dene</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {TEST_MODES.map((item) => (
          <button
            key={item.mode}
            type="button"
            className="btn-secondary px-3 py-1.5 text-xs"
            disabled={busy !== null}
            onClick={() => void start(item.mode)}
          >
            {busy === item.mode ? 'Hazırlanıyor…' : item.label}
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-xs text-neon-pink">{error}</p>}
    </div>
  );
}
