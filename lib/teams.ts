import type { Player, TeamState } from '@/lib/types';

/** Takım tanımları — en fazla 4 takım. */
export const TEAM_DEFS = [
  { id: 'kirmizi', name: 'Kırmızı Takım', color: '#ff2d92' },
  { id: 'mavi', name: 'Mavi Takım', color: '#2de2ff' },
  { id: 'yesil', name: 'Yeşil Takım', color: '#a3ff12' },
  { id: 'turuncu', name: 'Turuncu Takım', color: '#ffb020' },
] as const;

/** Sınıf büyüklüğüne göre takım sayısı: 12+ oyuncuda 4, aksi halde 3 takım. */
export function teamCountFor(playerCount: number): number {
  return playerCount >= 12 ? 4 : 3;
}

/** Katılım sırasına göre dengeli takım dağılımı: 0,1,2,0,1,2... */
export function teamIndexFor(joinedOrder: number, teamCount: number): number {
  if (teamCount <= 0) return 0;
  return ((joinedOrder % teamCount) + teamCount) % teamCount;
}

/** Her doğru cevap çifti bir modül ekler; modül türleri sırayla döner. */
export const MODULE_KINDS = ['solar', 'habitat', 'antenna', 'lab'] as const;
export const MODULE_LABELS: Record<(typeof MODULE_KINDS)[number], string> = {
  solar: 'Güneş paneli',
  habitat: 'Yaşam kapsülü',
  antenna: 'Anten',
  lab: 'Laboratuvar',
};
export const MODULE_STEP = 2;
export const MAX_MODULES = 24;

export function modulesForCorrect(correctCount: number): number {
  return Math.min(MAX_MODULES, Math.floor(Math.max(0, correctCount) / MODULE_STEP));
}

/** Oyuncuları katılım sırasına göre takımlara böler (oyuncu id -> takım indeksi). */
export function assignTeams(players: Player[]): Map<string, number> {
  const ordered = [...players].sort((a, b) =>
    String(a.joinedAt ?? '').localeCompare(String(b.joinedAt ?? '')),
  );
  const teamCount = teamCountFor(ordered.length);
  const map = new Map<string, number>();
  ordered.forEach((player, order) => map.set(player.id, teamIndexFor(order, teamCount)));
  return map;
}

/** Takım durumlarını (puan, doğru sayısı, modül) hesaplar; lider önce gelir. */
export function buildTeams(players: Player[]): TeamState[] {
  const assignment = assignTeams(players);
  const teamCount = teamCountFor(players.length);
  const teams: TeamState[] = TEAM_DEFS.slice(0, teamCount).map((def) => ({
    id: def.id,
    name: def.name,
    color: def.color,
    score: 0,
    correctCount: 0,
    modules: 0,
    members: 0,
    progress: 0,
    leading: false,
  }));

  for (const player of players) {
    const index = assignment.get(player.id) ?? 0;
    const team = teams[index];
    if (!team) continue;
    team.score += player.score;
    team.correctCount += player.correctCount;
    team.members += 1;
  }

  for (const team of teams) {
    team.modules = modulesForCorrect(team.correctCount);
    team.progress = team.modules / MAX_MODULES;
  }

  teams.sort((a, b) => b.score - a.score || b.correctCount - a.correctCount || a.name.localeCompare(b.name, 'tr'));
  if (teams.length > 0) {
    const top = teams[0];
    if (top.score > 0 || top.modules > 0) top.leading = true;
  }
  return teams;
}

/**
 * Kazanan takımlar: en yüksek puanlı takımlar. Aynı puanda birden fazla takım
 * varsa hepsi kazanan sayılır (berabere). Hiç puan/modül yoksa kazanan yoktur.
 */
export function pickWinnerTeams(teams: TeamState[] | null): TeamState[] {
  if (!teams || teams.length === 0) return [];
  const top = teams[0];
  if (top.score <= 0 && top.modules <= 0) return [];
  return teams.filter((team) => team.score === top.score);
}
