import type { Player, Question, QuestionStat, StudentSummary, TeamState, TeamSummary, TeacherReport } from '@/lib/types';
import { PLAY, questionTimeLimitFor } from '@/lib/gameplay';
import { TEAM_DEFS, assignTeams } from '@/lib/teams';

/**
 * Öğretmen için bitiş özeti: hangi soruda sınıfın çoğu yanlış yaptı,
 * hangi soruda en çok vakit kaybedildi ve her öğrencinin (gerçek ad + takma ad)
 * hangi sorularda yanlış yaptığı. Kural tabanlıdır; dış servise istek atmaz.
 */
export function buildTeacherReport(
  players: Player[],
  questions: Question[],
  subject: string,
  teamStates: TeamState[] | null = null,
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
    const optionCounts = new Array<number>(question.options.length).fill(0);

    for (const player of players) {
      const option = player.answers?.[key];
      if (typeof option !== 'number') continue;
      answered += 1;
      if (option >= 0 && option < optionCounts.length) optionCounts[option] += 1;
      if (option === question.correctOptionIndex) correct += 1;
      const ms = Number(player.answerMs?.[key]);
      if (Number.isFinite(ms) && ms > 0) {
        timeSum += ms;
        timeCount += 1;
      }
    }

    const wrong = answered - correct;
    // Yanlış seçenekler arasında en çok işaretlenen (eşitlikte küçük indeks).
    let topWrong: QuestionStat['topWrong'] = null;
    for (let option = 0; option < optionCounts.length; option += 1) {
      if (option === question.correctOptionIndex) continue;
      const count = optionCounts[option];
      if (count > 0 && (!topWrong || count > topWrong.count)) {
        topWrong = { optionIndex: option, text: question.options[option] ?? '', count };
      }
    }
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
      topWrong,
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
      const answeredQuestions: number[] = [];
      let answered = 0;
      let correctAnswers = 0;
      let timeSum = 0;
      let timeCount = 0;
      let fastestMs: number | null = null;
      for (let index = 0; index < total; index += 1) {
        const key = String(index);
        const option = player.answers?.[key];
        if (typeof option !== 'number') continue;
        answered += 1;
        answeredQuestions.push(index);
        const isCorrect = option === questions[index]?.correctOptionIndex;
        if (!isCorrect) {
          wrongQuestions.push(index);
          wrongChoices[index] = option;
        } else {
          correctAnswers += 1;
        }
        const ms = Number(player.answerMs?.[key]);
        if (Number.isFinite(ms) && ms > 0) {
          timeSum += ms;
          timeCount += 1;
          if (isCorrect && (fastestMs === null || ms < fastestMs)) fastestMs = ms;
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
        answeredQuestions,
        accuracy: answered > 0 ? Math.round((correctAnswers / answered) * 100) : 0,
        bestStreak: player.bestStreak ?? 0,
        fastestMs,
      };
    })
    .sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname, 'tr'));

  const totalAnswered = questionStats.reduce((sum, stat) => sum + stat.answered, 0);
  const totalCorrect = questionStats.reduce((sum, stat) => sum + stat.correct, 0);
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  // Sınıf geneli göstergeler.
  let allTimeSum = 0;
  let allTimeCount = 0;
  for (const stat of questionStats) {
    if (stat.avgMs > 0 && stat.answered > 0) {
      allTimeSum += stat.avgMs * stat.answered;
      allTimeCount += stat.answered;
    }
  }
  let fastest: TeacherReport['overview']['fastest'] = null;
  for (const student of students) {
    if (student.fastestMs === null) continue;
    if (!fastest || student.fastestMs < fastest.ms) {
      // En hızlı doğru cevabın hangi soruda olduğunu bul.
      const player = players.find((item) => item.id === student.id);
      let questionIndex = -1;
      for (let index = 0; index < total; index += 1) {
        if (player?.answers?.[String(index)] !== questions[index]?.correctOptionIndex) continue;
        const ms = Number(player?.answerMs?.[String(index)]);
        if (Number.isFinite(ms) && ms === student.fastestMs) {
          questionIndex = index;
          break;
        }
      }
      fastest = {
        realName: student.realName,
        nickname: student.nickname,
        questionIndex,
        ms: student.fastestMs,
      };
    }
  }
  // Takım modu özeti: her takımın üyeleri üzerinden cevap doğruluğu hesaplanır.
  let teamSummaries: TeamSummary[] = [];
  if (teamStates && teamStates.length > 0) {
    const assignment = assignTeams(players);
    teamSummaries = teamStates.map((team) => {
      // assignTeams, TEAM_DEFS sırasına göre indeks döndürür; takım listesi puana göre sıralı olabilir.
      const defIndex = TEAM_DEFS.findIndex((def) => def.id === team.id);
      const members = players.filter(
        (player) => (assignment.get(player.id) ?? 0) === (defIndex >= 0 ? defIndex : 0),
      );
      let answered = 0;
      let correct = 0;
      for (const player of members) {
        for (let index = 0; index < total; index += 1) {
          const option = player.answers?.[String(index)];
          if (typeof option !== 'number') continue;
          answered += 1;
          if (option === questions[index]?.correctOptionIndex) correct += 1;
        }
      }
      return {
        id: team.id,
        name: team.name,
        color: team.color,
        score: team.score,
        correctCount: team.correctCount,
        modules: team.modules,
        members: team.members,
        accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0,
      };
    });
  }

  const overview: TeacherReport['overview'] = {
    totalAnswered,
    totalCorrect,
    avgScore:
      players.length > 0
        ? Math.round(players.reduce((sum, player) => sum + player.score, 0) / players.length)
        : 0,
    avgMs: allTimeCount > 0 ? Math.round(allTimeSum / allTimeCount) : 0,
    fastest,
    hardestQuestionIndex: weak[0] && weak[0].wrong > 0 ? weak[0].index : null,
  };

  const feedback: string[] = [];
  if (players.length === 0 || totalAnswered === 0) {
    feedback.push('Bu oyunda yeterli cevap verisi yok. Özet için öğrenciler en az bir soruyu cevaplamalı.');
  } else {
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

    const slowestLimitMs =
      (slowest ? questionTimeLimitFor(questions[slowest.index], PLAY.questionSeconds) : PLAY.questionSeconds) *
      1000;
    if (slowest && slowest.avgMs >= slowestLimitMs * 0.6) {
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

    // En çok seçilen yanlış seçenek: kavram yanılgısına işaret edebilir.
    const misconception = [...questionStats]
      .filter((stat) => stat.topWrong && stat.topWrong.count >= 2 && stat.wrongRate >= 0.3)
      .sort((a, b) => (b.topWrong?.count ?? 0) - (a.topWrong?.count ?? 0) || a.index - b.index)[0];
    if (misconception?.topWrong) {
      feedback.push(
        `${misconception.index + 1}. soruda ${misconception.topWrong.count} öğrenci “${misconception.topWrong.text}” seçeneğini işaretledi; doğru cevap “${misconception.options[misconception.correctOptionIndex] ?? ''}”. Bu seçenek bir kavram yanılgısı olabilir, kısaca açıklanmalı.`,
      );
    }

    const perfect = students.filter(
      (student) => total > 0 && student.answered === total && student.wrongQuestions.length === 0,
    );
    if (perfect.length > 0) {
      const names = perfect.slice(0, 8).map((student) => `${student.realName} (${student.nickname})`).join(', ');
      feedback.push(
        `Tüm soruları doğru yapanlar: ${names}${perfect.length > 8 ? ` +${perfect.length - 8} öğrenci` : ''}.`,
      );
    }

    if (teamSummaries.length > 0) {
      const top = Math.max(...teamSummaries.map((team) => team.modules * 100000 + team.score));
      const leaders = teamSummaries.filter((team) => team.modules * 100000 + team.score === top);
      if (top > 0) {
        feedback.push(
          leaders.length > 1
            ? `Takımlar berabere: ${leaders.map((team) => team.name).join(', ')} (${leaders[0].modules} modül, ${leaders[0].score} puan).`
            : `${leaders[0].name} ${leaders[0].modules} modül ve ${leaders[0].score} puanla önde bitirdi.`,
        );
      }
      const weakest = [...teamSummaries].sort((a, b) => a.accuracy - b.accuracy)[0];
      const strongest = [...teamSummaries].sort((a, b) => b.accuracy - a.accuracy)[0];
      if (weakest && strongest && weakest.id !== strongest.id && weakest.accuracy < strongest.accuracy) {
        feedback.push(
          `Takım doğruluğu: ${strongest.name} %${strongest.accuracy}, ${weakest.name} %${weakest.accuracy}. ${weakest.name} için kısa bir tekrar faydalı olur.`,
        );
      }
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
    teams: teamSummaries,
    overview,
    questionStats,
    weak,
    slowest,
    students,
    feedback,
  };
}
