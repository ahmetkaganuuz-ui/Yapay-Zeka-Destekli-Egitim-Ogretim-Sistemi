import type { Player, Question, QuestionStat, StudentSummary, TeacherReport } from '@/lib/types';
import { PLAY } from '@/lib/gameplay';

/**
 * Öğretmen için bitiş özeti: hangi soruda sınıfın çoğu yanlış yaptı,
 * hangi soruda en çok vakit kaybedildi ve her öğrencinin (gerçek ad + takma ad)
 * hangi sorularda yanlış yaptığı. Kural tabanlıdır; dış servise istek atmaz.
 */
export function buildTeacherReport(
  players: Player[],
  questions: Question[],
  subject: string,
): TeacherReport {
  const total = questions.length;
  const questionStats: QuestionStat[] = [];

  for (let index = 0; index < total; index += 1) {
    const question = questions[index];
    const key = String(index);
    let answered = 0;
    let correct = 0;
    let timeSum = 0;
    let timeCount = 0;

    for (const player of players) {
      const option = player.answers?.[key];
      if (typeof option !== 'number') continue;
      answered += 1;
      if (option === question.correctOptionIndex) correct += 1;
      const ms = Number(player.answerMs?.[key]);
      if (Number.isFinite(ms) && ms > 0) {
        timeSum += ms;
        timeCount += 1;
      }
    }

    const wrong = answered - correct;
    questionStats.push({
      index,
      text: question.questionText,
      options: question.options,
      correctOptionIndex: question.correctOptionIndex,
      answered,
      correct,
      wrong,
      skipped: Math.max(0, players.length - answered),
      avgMs: timeCount > 0 ? Math.round(timeSum / timeCount) : 0,
      wrongRate: answered > 0 ? wrong / answered : 0,
    });
  }

  // Zorlanılan sorular: en yüksek yanlış oranı, eşitlikte en yavaş cevaplanan.
  const weak = [...questionStats]
    .filter((stat) => stat.answered > 0)
    .sort((a, b) => b.wrongRate - a.wrongRate || b.avgMs - a.avgMs || a.index - b.index)
    .slice(0, 5);

  const slowest = [...questionStats]
    .filter((stat) => stat.answered > 0 && stat.avgMs > 0)
    .sort((a, b) => b.avgMs - a.avgMs)[0] ?? null;

  const students: StudentSummary[] = players
    .map((player) => {
      const wrongQuestions: number[] = [];
      const wrongChoices: Record<number, number> = {};
      let answered = 0;
      let timeSum = 0;
      let timeCount = 0;
      for (let index = 0; index < total; index += 1) {
        const key = String(index);
        const option = player.answers?.[key];
        if (typeof option !== 'number') continue;
        answered += 1;
        if (option !== questions[index]?.correctOptionIndex) {
          wrongQuestions.push(index);
          wrongChoices[index] = option;
        }
        const ms = Number(player.answerMs?.[key]);
        if (Number.isFinite(ms) && ms > 0) {
          timeSum += ms;
          timeCount += 1;
        }
      }
      return {
        id: player.id,
        realName: (player.realName ?? '').trim() || player.nickname,
        nickname: player.nickname,
        score: player.score,
        correctCount: player.correctCount,
        answered,
        avgMs: timeCount > 0 ? Math.round(timeSum / timeCount) : 0,
        wrongQuestions,
        wrongChoices,
      };
    })
    .sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname, 'tr'));

  const totalAnswered = questionStats.reduce((sum, stat) => sum + stat.answered, 0);
  const totalCorrect = questionStats.reduce((sum, stat) => sum + stat.correct, 0);
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  const feedback: string[] = [];
  if (players.length === 0 || totalAnswered === 0) {
    feedback.push('Bu oyunda yeterli cevap verisi yok. Özet için öğrenciler en az bir soruyu cevaplamalı.');
  } else {
    const limitMs = PLAY.questionSeconds * 1000;
    feedback.push(
      `Sınıfın genel doğruluk oranı %${accuracy}. Toplam ${totalAnswered} cevabın ${totalCorrect} tanesi doğru.`,
    );

    const hardest = weak[0];
    if (hardest && hardest.wrong > 0) {
      feedback.push(
        `Sınıf en çok ${hardest.index + 1}. soruda zorlandı (${hardest.answered} cevabın ${hardest.wrong} tanesi yanlış). Bu sorunun konusunu kısa bir tekrarla pekiştirmeniz önerilir.`,
      );
    }

    const repeated = weak.filter((stat) => stat.wrongRate >= 0.4);
    if (repeated.length >= 2) {
      const list = repeated.map((stat) => `${stat.index + 1}. soru`).join(', ');
      feedback.push(`${list} aynı konu başlığı altında tekrar anlatılmalı; sınıfın yarısından fazlası bu sorularda zorlandı.`);
    }

    if (slowest && slowest.avgMs >= limitMs * 0.6) {
      feedback.push(
        `En çok vakit kaybedilen soru ${slowest.index + 1}. soru (ortalama ${(slowest.avgMs / 1000).toFixed(1)} sn). Bu soruda okuma ve düşünme süresi tanınmalı.`,
      );
    }

    const strong = [...questionStats]
      .filter((stat) => stat.answered > 0 && stat.wrongRate === 0)
      .map((stat) => stat.index + 1);
    if (strong.length > 0) {
      feedback.push(`Sınıfın tamamının doğru yaptığı sorular: ${strong.join(', ')}. Bu konular pekişmiş görünüyor.`);
    }

    if (total > 0 && accuracy < 50) {
      feedback.push(`“${subject}” konusunu baştan tekrar etmek faydalı olur; doğruluk oranı %50'nin altında.`);
    } else if (accuracy >= 80) {
      feedback.push(`“${subject}” konusu sınıf tarafından büyük ölçüde öğrenilmiş; daha zor sorularla ilerleyebilirsiniz.`);
    }
  }

  return {
    subject,
    totalQuestions: total,
    totalPlayers: players.length,
    accuracy,
    questionStats,
    weak,
    slowest,
    students,
    feedback,
  };
}
