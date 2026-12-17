'use client';

import { memo } from 'react';
import { LobbyScene } from './LobbyScene';
import { TowerClimbScene } from './TowerClimbScene';
import { RaceScene } from './RaceScene';
import { DefenseScene } from './DefenseScene';
import { PodiumScene } from './PodiumScene';
import { StationScene } from './StationScene';
import type { GameMode, PublicPlayer, SessionStatus, TeamState } from '@/lib/types';

interface GameSceneProps {
  mode: GameMode;
  status: SessionStatus;
  players: PublicPlayer[];
  /** Takım modu takımları (station). */
  teams?: TeamState[] | null;
}

/**
 * Aktif oyun moduna göre doğru 3D sahneyi seçer.
 * Lobide güneş sistemi keşif ekranı, sonuçta podyum gösterilir.
 * memo: oyuncu listesi değişmedikçe sahne yeniden çizilmez.
 */
export const GameScene = memo(function GameScene({ mode, status, players, teams }: GameSceneProps) {
  if (status === 'waiting') return <LobbyScene />;
  if (mode === 'station') return <StationScene teams={teams ?? []} />;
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
