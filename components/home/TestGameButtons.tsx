'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { startDemoGame } from '@/lib/demoGame';
import { useI18n } from '@/lib/i18n';
import type { GameMode } from '@/lib/types';

const TEST_QUIZ_ID = 'gunes-sistemi';

const TEST_MODES: Array<{ mode: GameMode; icon: string }> = [
  { mode: 'tower', icon: '🏗️' },
  { mode: 'race', icon: '🚀' },
  { mode: 'defense', icon: '🏰' },
  { mode: 'volcano', icon: '🌋' },
  { mode: 'submarine', icon: '🌊' },
  { mode: 'ice', icon: '❄️' },
  { mode: 'cloud', icon: '☁️' },
  { mode: 'desert', icon: '🐪' },
];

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
      const { pinCode, hostToken } = await startDemoGame(TEST_QUIZ_ID, mode);
      // Deneme modu: oyuncu ekranı + ev sahibi kontrolü tek sekmede.
      router.push(`/play/${pinCode}?host=${hostToken}`);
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
