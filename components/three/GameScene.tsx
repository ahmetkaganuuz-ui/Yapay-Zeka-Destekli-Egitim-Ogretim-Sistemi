'use client';

import { memo } from 'react';
import { LobbyScene } from './LobbyScene';
import { ClassicLobbyScene } from './ClassicLobbyScene';
import { TowerClimbScene } from './TowerClimbScene';
import { RaceScene } from './RaceScene';
import { DefenseScene } from './DefenseScene';
import { PodiumScene } from './PodiumScene';
import { StationScene } from './StationScene';
import { VolcanoScene } from './VolcanoScene';
import { SubmarineScene } from './SubmarineScene';
import { IceScene } from './IceScene';
import { CloudScene } from './CloudScene';
import { DesertScene } from './DesertScene';
import type { GameMode, LobbyStyle, PublicPlayer, SessionStatus, TeamState } from '@/lib/types';

interface GameSceneProps {
  mode: GameMode;
  status: SessionStatus;
  /** Lobi görünümü: solar (güneş sistemi) veya classic (eski lobi). */
  lobbyStyle?: LobbyStyle;
  players: PublicPlayer[];
  /** Takım modu takımları (station). */
  teams?: TeamState[] | null;
}

/** Sahnede görsel bir değişiklik var mı? Puan/seri değişimi sahneyi etkilemez. */
function samePlayers(a: PublicPlayer[], b: PublicPlayer[], includeScore: boolean): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i];
    const y = b[i];
    if (x === y) continue;
    if (
      x.id !== y.id ||
      x.nickname !== y.nickname ||
      x.selectedSkin !== y.selectedSkin ||
      x.step !== y.step ||
      x.progress !== y.progress ||
      x.summit !== y.summit ||
      (includeScore && x.score !== y.score)
    ) {
      return false;
    }
  }
  return true;
}

function sameTeams(a: TeamState[] | null | undefined, b: TeamState[] | null | undefined): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i];
    const y = b[i];
    if (x === y) continue;
    if (
      x.id !== y.id ||
      x.name !== y.name ||
      x.color !== y.color ||
      x.score !== y.score ||
      x.correctCount !== y.correctCount ||
      x.modules !== y.modules ||
      x.members !== y.members ||
      x.progress !== y.progress ||
      x.leading !== y.leading
    ) {
      return false;
    }
  }
  return true;
}

function sameSceneProps(prev: GameSceneProps, next: GameSceneProps): boolean {
  if (prev.mode !== next.mode || prev.status !== next.status) return false;
  if (prev.lobbyStyle !== next.lobbyStyle) return false;
  if (next.status === 'waiting') {
    // Güneş sistemi lobisinde oyuncular gösterilmez; beklerken sahne aynı kalır.
    if ((next.lobbyStyle ?? 'solar') === 'solar') return true;
    // Klasik lobide oyuncular halkada görünür; liste değişince sahne güncellenir.
    return samePlayers(prev.players, next.players, false);
  }
  const includeScore = next.status === 'finished';
  if (!samePlayers(prev.players, next.players, includeScore)) return false;
  if (next.mode === 'station') return sameTeams(prev.teams, next.teams);
  return true;
}

/**
 * Aktif oyun moduna göre doğru 3D sahneyi seçer.
 * Lobide güneş sistemi keşif ekranı, sonuçta podyum gösterilir.
 * memo (özel karşılaştırma): sahnede görsel değişiklik yoksa yeniden çizilmez.
 */
export const GameScene = memo(function GameScene({ mode, status, lobbyStyle, players, teams }: GameSceneProps) {
  if (status === 'waiting') {
    return lobbyStyle === 'classic' ? <ClassicLobbyScene players={players} /> : <LobbyScene />;
  }
  if (mode === 'station') return <StationScene teams={teams ?? []} />;
  if (status === 'finished') return <PodiumScene players={players} />;

  switch (mode) {
    case 'race':
      return <RaceScene players={players} />;
    case 'defense':
      return <DefenseScene players={players} />;
    case 'volcano':
      return <VolcanoScene players={players} />;
    case 'submarine':
      return <SubmarineScene players={players} />;
    case 'ice':
      return <IceScene players={players} />;
    case 'cloud':
      return <CloudScene players={players} />;
    case 'desert':
      return <DesertScene players={players} />;
    case 'tower':
    default:
      return <TowerClimbScene players={players} />;
  }
}, sameSceneProps);
