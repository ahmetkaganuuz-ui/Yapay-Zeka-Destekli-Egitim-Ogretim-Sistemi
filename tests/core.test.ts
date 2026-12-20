import { describe, expect, test } from 'bun:test';
import { calculateScore, mapPlayerRow } from '@/lib/scoring';
import { METEOR_MULTIPLIER, meteorIndexFor, progressForStep, rewardForCorrect, stepPosition } from '@/lib/gameplay';
import { buildTeams, pickWinnerTeams } from '@/lib/teams';
import { buildTeacherReport } from '@/lib/report';
import type { Player, Question } from '@/lib/types';
import { makePlayerToken, verifyPlayerToken } from '@/lib/playerToken';
import { decodePngSkin, encodePngSkin, getSkin, normalizeSkinValue } from '@/lib/skins';

function player(partial: Partial<Player> & { id: string; nickname: string }): Player {
  return {
    sessionId: 's1',
    realName: '',
    selectedSkin: 'astro',
    score: 0,
    correctCount: 0,
    streak: 0,
    bestStreak: 0,
    position3d: { progress: 0, step: 0 },
    answers: {},
    answerMs: {},
    joinedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  };
}

const questions: Question[] = [
  {
    id: 'q1',
    quizId: 'quiz',
    questionText: 'Su formülü?',
    imageUrl: null,
    options: ['H2O', 'CO2'],
    correctOptionIndex: 0,
    timeLimit: 20,
  },
  {
    id: 'q2',
    quizId: 'quiz',
    questionText: 'Güneşe en yakın gezegen?',
    imageUrl: null,
    options: ['Venüs', 'Merkür', 'Dünya'],
    correctOptionIndex: 1,
    timeLimit: 20,
  },
];

describe('puanlama', () => {
  test('doğru cevap hız bonusu ve seri bonusu kazanır', () => {
    const fast = calculateScore({ correct: true, elapsedMs: 0, timeLimitSec: 20, currentStreak: 2 });
    expect(fast.gained).toBe(100 + 100 + 40);
    expect(fast.nextStreak).toBe(3);
    const slow = calculateScore({ correct: true, elapsedMs: 20_000, timeLimitSec: 20, currentStreak: 0 });
    expect(slow.gained).toBe(100);
  });

  test('yanlış cevap puan vermez ve seriyi sıfırlar', () => {
    const wrong = calculateScore({ correct: false, elapsedMs: 1000, timeLimitSec: 20, currentStreak: 4 });
    expect(wrong.gained).toBe(0);
    expect(wrong.nextStreak).toBe(0);
  });
});

describe('oyun kuralları', () => {
  test('meteor sorusu tek soruda yok, çok soruda aralıkta', () => {
    expect(meteorIndexFor('abc', 1)).toBeNull();
    const index = meteorIndexFor('oturum-123', 5);
    expect(index).not.toBeNull();
    expect(index!).toBeGreaterThanOrEqual(0);
    expect(index!).toBeLessThan(5);
    expect(METEOR_MULTIPLIER).toBe(2);
  });

  test('basamak ilerlemesi 0..1 aralığında kalır', () => {
    expect(progressForStep(0)).toBe(0);
    expect(progressForStep(100)).toBe(1);
    expect(stepPosition(999).step).toBe(40);
    const fast = rewardForCorrect(0, 20);
    const slow = rewardForCorrect(19_000, 20);
    expect(fast).toBeGreaterThan(slow);
  });
});

describe('takım modu', () => {
  test('takımlar dengeli dağılır ve beraberlik paylaşılır', () => {
    const players = Array.from({ length: 6 }, (_, i) =>
      player({
        id: `p${i}`,
        nickname: `Oyuncu${i}`,
        score: 100,
        correctCount: 2,
        joinedAt: `2026-01-01T00:00:0${i}.000Z`,
      }),
    );
    const teams = buildTeams(players);
    expect(teams.length).toBe(3);
    expect(teams.reduce((sum, team) => sum + team.score, 0)).toBe(600);
    expect(teams.every((team) => team.members === 2)).toBe(true);
    expect(pickWinnerTeams(teams).length).toBe(3);
  });
});

describe('oyuncu jetonu ve karakter', () => {
  test('jeton yalnızca doğru gizli anahtarla doğrulanır', () => {
    const token = makePlayerToken('gizli-host', 's1', 'p1');
    expect(verifyPlayerToken('gizli-host', 's1', 'p1', token)).toBe(true);
    expect(verifyPlayerToken('baska-host', 's1', 'p1', token)).toBe(false);
    expect(verifyPlayerToken('gizli-host', 's1', 'p2', token)).toBe(false);
    expect(verifyPlayerToken('gizli-host', 's1', 'p1', undefined)).toBe(false);
  });

  test('PNG karakter yalnızca güvenli adreslerle kabul edilir', () => {
    const png = encodePngSkin('https://ornek.supabase.co/storage/v1/object/public/quiz-assets/player-skins/a.png');
    expect(decodePngSkin(png)).toContain('https://');
    expect(getSkin(png).image).toBeTruthy();
    expect(normalizeSkinValue(png)).toBe(png);
    expect(normalizeSkinValue('png|javascript:alert(1)')).toBe('astro');
    expect(normalizeSkinValue('custom|s:orb|c:2de2ff|a:0b3c5d|h:crown')).toStartWith('custom|');
    expect(normalizeSkinValue('bilinmeyen')).toBe('astro');
  });
});

describe('öğretmen raporu', () => {
  test('özet, en çok yanlış ve öğrenci istatistikleri doğru hesaplanır', () => {
    const players = [
      player({
        id: 'a',
        nickname: 'Kartal',
        realName: 'Ali Berber',
        score: 200,
        correctCount: 1,
        bestStreak: 1,
        answers: { '0': 0, '1': 0 },
        answerMs: { '0': 800, '1': 1200 },
      }),
      player({
        id: 'b',
        nickname: 'Şahin',
        realName: 'Veli Kaya',
        score: 0,
        correctCount: 0,
        answers: { '0': 1 },
        answerMs: { '0': 600 },
      }),
    ];
    const report = buildTeacherReport(players, questions, 'Fen');
    expect(report.totalPlayers).toBe(2);
    expect(report.accuracy).toBe(33);
    expect(report.overview.totalAnswered).toBe(3);
    expect(report.overview.avgScore).toBe(100);
    expect(report.overview.fastest?.realName).toBe('Ali Berber');
    expect(report.questionStats[1].topWrong?.text).toBe('Venüs');
    expect(report.questionStats[1].skipped).toBe(1);
    const ali = report.students.find((s) => s.id === 'a')!;
    expect(ali.accuracy).toBe(50);
    expect(ali.answeredQuestions).toEqual([0, 1]);
    expect(ali.fastestMs).toBe(800);
    expect(report.teams).toEqual([]);
  });

  test('takım modunda takım özeti eklenir', () => {
    const players = [
      player({
        id: 'a',
        nickname: 'A',
        answers: { '0': 0 },
        score: 100,
        correctCount: 1,
        joinedAt: '2026-01-01T00:00:01.000Z',
      }),
      player({
        id: 'b',
        nickname: 'B',
        answers: { '0': 1 },
        score: 0,
        correctCount: 0,
        joinedAt: '2026-01-01T00:00:02.000Z',
      }),
    ];
    const report = buildTeacherReport(players, questions, 'Fen', buildTeams(players));
    expect(report.teams.length).toBe(3);
    const totalMembers = report.teams.reduce((sum, team) => sum + team.members, 0);
    expect(totalMembers).toBe(2);
    expect(report.teams.some((team) => team.accuracy === 100)).toBe(true);
  });

  test('Postgres Date alanıyla gelen oyuncular takım raporunda çökmez', () => {
    const row = (id: string, nickname: string, joinedAt: Date) => ({
      id,
      session_id: 's1',
      nickname,
      real_name: nickname,
      selected_skin: 'astro',
      score: 0,
      correct_count: 0,
      streak: 0,
      best_streak: 0,
      position_3d: { progress: 0, step: 0 },
      answers: {},
      answer_ms: {},
      joined_at: joinedAt,
    });
    const players = [
      mapPlayerRow(row('a', 'A', new Date('2026-01-01T00:00:01.000Z'))),
      mapPlayerRow(row('b', 'B', new Date('2026-01-01T00:00:02.000Z'))),
    ];
    expect(typeof players[0].joinedAt).toBe('string');
    const report = buildTeacherReport(players, questions, 'Fen', buildTeams(players));
    expect(report.teams.length).toBe(3);
  });
});
