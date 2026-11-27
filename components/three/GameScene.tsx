'use client';

import { memo } from 'react';
import { LobbyScene } from './LobbyScene';
import { TowerClimbScene } from './TowerClimbScene';
import { RaceScene } from './RaceScene';
import { DefenseScene } from './DefenseScene';
import { PodiumScene } from './PodiumScene';
import type { GameMode, PublicPlayer, SessionStatus } from '@/lib/types';

interface GameSceneProps {
  mode: GameMode;
  status: SessionStatus;
  players: PublicPlayer[];
}

/**
 * Aktif oyun moduna göre doğru 3D sahneyi seçer.
 * Lobide karakter seçimi, sonuçta podyum gösterilir.
 * memo: oyuncu listesi değişmedikçe (ör. nefes sayacı tikleri) sahne yeniden çizilmez.
 */
export const GameScene = memo(function GameScene({ mode, status, players }: GameSceneProps) {
  if (status === 'waiting') return <LobbyScene players={players} />;
  if (status === 'finished') return <PodiumScene players={players} />;

  switch (mode) {
    case 'race':
      return <RaceScene players={players} />;
    case 'defense':
      return <DefenseScene players={players} />;
    case 'tower':
    default:
      return <TowerClimbScene players={players} />;
  }
});
