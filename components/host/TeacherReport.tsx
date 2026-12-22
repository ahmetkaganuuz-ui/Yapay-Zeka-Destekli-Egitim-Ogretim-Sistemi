'use client';

import type { TeacherReport as TeacherReportData } from '@/lib/types';
import { useI18n } from '@/lib/i18n';

/**
 * Öğretmene özel bitiş özeti: zorlanılan sorular ısı haritası, kural tabanlı
 * geri bildirim, öğrenci başına gerçek ad (takma ad) dökümü.
 * "PDF olarak indir" tarayıcının yazdırma penceresini açar; oradan
 * "PDF olarak kaydet" seçilebilir. Yalnızca #teacher-report yazdırılır.
 */
export function TeacherReport({
  report,
  title,
  pin,
  resultLine,
}: {
  report: TeacherReportData | null;
  title: string;
  pin: string;
  /** Oyun sonucu: kazanan veya beraberlik bilgisi. */
  resultLine?: string | null;
}) {
  const { t, lang } = useI18n();
  if (!report) return null;

  const printedAt = new Date().toLocaleString(lang === 'tr' ? 'tr-TR' : lang);
  const { overview } = report;
  const hardest =
    overview.hardestQuestionIndex !== null ? report.questionStats[overview.hardestQuestionIndex] : null;

  function handlePdf() {
    // Tarayıcı yazdırma penceresinde önerilen PDF dosya adı sayfa başlığından gelir.
    const previous = document.title;
    const stamp = new Date().toISOString().slice(0, 10);
    document.title = `Yorunge-Rapor-${pin}-${stamp}`;
    const restore = () => {
      document.title = previous;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    try {
      window.print();
    } finally {
      setTimeout(restore, 1000);
    }
  }

  function heatColor(rate: number): string {
    if (rate >= 0.6) return '#ff2d92';
    if (rate >= 0.3) return '#ffb020';
    if (rate > 0) return '#a3ff12';
    return '#2de2ff';
  }

  return (
    <section id="teacher-report" className="card mt-4 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-neon-amber">
            {t('report.heading')}
          </p>
          <h2 className="mt-1 text-xl font-black text-white">{title}</h2>
          <p className="text-[11px] text-white/50">
            {t('report.meta', {
              pin,
              subject: report.subject,
              players: report.totalPlayers,
              questions: report.totalQuestions,
              accuracy: report.accuracy,
            })}
          </p>
          <p className="text-[10px] text-white/35">{t('report.date', { date: printedAt })}</p>
        </div>
        <button type="button" className="btn-primary no-print px-4 py-2 text-xs" onClick={handlePdf}>
          {t('report.pdf')}
        </button>
      </div>

      {resultLine && (
        <div className="rounded-xl border border-neon-amber/40 bg-neon-amber/10 p-3 text-sm font-bold text-neon-amber">
          {resultLine}
        </div>
      )}

      {/* Sınıf geneli göstergeler */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/45">{t('report.accuracy')}</p>
          <p className="mt-0.5 font-mono text-xl font-black text-neon-lime">%{report.accuracy}</p>
          <p className="text-[10px] text-white/45">
            {t('report.answersCorrect', {
              correct: overview.totalCorrect,
              answered: overview.totalAnswered,
            })}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/45">{t('report.avgScore')}</p>
          <p className="mt-0.5 font-mono text-xl font-black text-neon-cyan">{overview.avgScore}</p>
          <p className="text-[10px] text-white/45">{t('report.avgScoreSub', { n: report.totalPlayers })}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/45">{t('report.avgTime')}</p>
          <p className="mt-0.5 font-mono text-xl font-black text-white">
            {overview.avgMs > 0
              ? t('report.sec', { sec: (overview.avgMs / 1000).toFixed(1) })
              : '—'}
          </p>
          <p className="text-[10px] text-white/45">{t('report.perAnswer')}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/45">{t('report.fastest')}</p>
          <p className="mt-0.5 font-mono text-xl font-black text-neon-amber">
            {overview.fastest
              ? t('report.sec', { sec: (overview.fastest.ms / 1000).toFixed(1) })
              : '—'}
          </p>
          <p className="truncate text-[10px] text-white/45">
            {overview.fastest
              ? `${overview.fastest.realName}${
                  overview.fastest.questionIndex >= 0
                    ? ` · ${t('report.questionN', { n: overview.fastest.questionIndex + 1 })}`
                    : ''
                }`
              : t('report.noData')}
          </p>
        </div>
        <div className="col-span-2 rounded-xl border border-white/10 bg-white/5 p-3 sm:col-span-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/45">{t('report.hardest')}</p>
          <p className="mt-0.5 text-xl font-black text-neon-pink">
            {hardest ? t('report.questionN', { n: hardest.index + 1 }) : '—'}
          </p>
          <p className="text-[10px] text-white/45">
            {hardest
              ? t('report.wrongOf', { wrong: hardest.wrong, answered: hardest.answered })
              : t('report.notYet')}
          </p>
        </div>
      </div>

      {/* Takım modu özeti */}
      {report.teams && report.teams.length > 0 && (
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-white/55">
            {t('report.teamSummary')}
          </p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/15 text-[10px] uppercase tracking-widest text-white/45">
                  <th className="py-1.5 pr-2">{t('report.team')}</th>
                  <th className="py-1.5 pr-2">{t('report.members')}</th>
                  <th className="py-1.5 pr-2">{t('report.modules')}</th>
                  <th className="py-1.5 pr-2">{t('report.score')}</th>
                  <th className="py-1.5 pr-2">{t('report.correct')}</th>
                  <th className="py-1.5">{t('report.accuracyCol')}</th>
                </tr>
              </thead>
              <tbody>
                {[...report.teams]
                  .sort((a, b) => b.modules - a.modules || b.score - a.score)
                  .map((team) => (
                    <tr key={team.id} className="border-b border-white/5">
                      <td className="py-1.5 pr-2 font-semibold" style={{ color: team.color }}>
                        {team.name}
                      </td>
                      <td className="py-1.5 pr-2 text-white/70">{team.members}</td>
                      <td className="py-1.5 pr-2 font-mono text-white/85">{team.modules}</td>
                      <td className="py-1.5 pr-2 font-mono text-neon-cyan">{team.score}</td>
                      <td className="py-1.5 pr-2 text-white/70">{team.correctCount}</td>
                      <td className="py-1.5 text-white/70">%{team.accuracy}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Yapay zekâ destekli geri bildirim (kural tabanlı) */}
      <div className="rounded-xl border border-neon-cyan/35 p-3">
        <p className="text-xs font-bold uppercase tracking-widest text-neon-cyan">
          {t('report.feedback')}
        </p>
        <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-white/80">
          {report.feedback.map((line, index) => (
            <li key={index}>• {line}</li>
          ))}
        </ul>
      </div>

      {/* Zorlanılan konu ısı haritası */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-white/55">
          {t('report.heatmap')}
        </p>
        <p className="mt-0.5 text-[11px] text-white/45">{t('report.heatmapSub')}</p>
        <div className="mt-3 space-y-2">
          {report.questionStats.map((stat) => {
            const wrongNames = report.students
              .filter((student) => student.wrongQuestions.includes(stat.index))
              .map((student) => student.realName);
            return (
              <div key={stat.index} className="rounded-lg border border-white/10 px-3 py-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="min-w-0 flex-1 text-xs font-semibold text-white/85">
                    {stat.index + 1}. {stat.text}
                  </p>
                  <p className="shrink-0 text-[11px] font-semibold text-white/55">
                    {stat.answered > 0
                      ? t('report.wrongAvg', {
                          wrong: stat.wrong,
                          answered: stat.answered,
                          sec: (stat.avgMs / 1000).toFixed(1),
                        })
                      : t('report.unanswered')}
                  </p>
                </div>
                <div className="heat-bar mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-[width]"
                    style={{
                      width: `${stat.answered > 0 ? Math.max(3, stat.wrongRate * 100) : 0}%`,
                      backgroundColor: heatColor(stat.wrongRate),
                    }}
                  />
                </div>
                {stat.topWrong && (
                  <p className="mt-1 text-[10px] leading-relaxed text-white/60">
                    {t('report.topWrong', {
                      wrong: stat.topWrong.text,
                      n: stat.topWrong.count,
                      correct: stat.options[stat.correctOptionIndex] ?? '—',
                    })}
                  </p>
                )}
                {wrongNames.length > 0 && (
                  <p className="mt-1 text-[10px] leading-relaxed text-white/50">
                    {t('report.wrongNames', { names: wrongNames.join(', ') })}
                  </p>
                )}
                {(() => {
                  const skippedNames = report.students
                    .filter((student) => !student.answeredQuestions.includes(stat.index))
                    .map((student) => student.realName);
                  return skippedNames.length > 0 ? (
                    <p className="mt-1 text-[10px] leading-relaxed text-white/45">
                      {t('report.skippedNames', { names: skippedNames.join(', ') })}
                    </p>
                  ) : null;
                })()}
              </div>
            );
          })}
        </div>
      </div>

      {/* Öğrenci dökümü: gerçek ad (takma ad) */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-white/55">
          {t('report.students')}
        </p>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/15 text-[10px] uppercase tracking-widest text-white/45">
                <th className="py-1.5 pr-2">{t('report.student')}</th>
                <th className="py-1.5 pr-2">{t('report.score')}</th>
                <th className="py-1.5 pr-2">{t('report.correct')}</th>
                <th className="py-1.5 pr-2">{t('report.bestStreak')}</th>
                <th className="py-1.5 pr-2">{t('report.wrongQuestions')}</th>
                <th className="py-1.5">{t('report.avgTimeCol')}</th>
              </tr>
            </thead>
            <tbody>
              {report.students.map((student) => (
                <tr key={student.id} className="border-b border-white/5">
                  <td className="py-1.5 pr-2 font-semibold text-white/90">
                    {student.realName} ({student.nickname})
                  </td>
                  <td className="py-1.5 pr-2 font-mono text-neon-cyan">{student.score}</td>
                  <td className="py-1.5 pr-2">
                    {student.correctCount}/{student.answered} · %{student.accuracy}
                  </td>
                  <td className="py-1.5 pr-2 text-white/70">{student.bestStreak}</td>
                  <td className="py-1.5 pr-2 text-white/70">
                    {student.wrongQuestions.length > 0 ? (
                      <ul className="space-y-0.5">
                        {student.wrongQuestions.map((q) => {
                          const stat = report.questionStats[q];
                          const chosen = student.wrongChoices?.[q];
                          const chosenText = chosen !== undefined ? stat?.options?.[chosen] : undefined;
                          const correctText =
                            stat?.options?.[stat.correctOptionIndex] ?? undefined;
                          return (
                            <li key={q}>
                              <span className="font-semibold text-white/85">
                                {t('report.questionN', { n: q + 1 })}
                              </span>
                              {chosenText !== undefined && (
                                <span> · {t('report.chosen', { text: chosenText })}</span>
                              )}
                              {correctText !== undefined && (
                                <span> · {t('report.correctOpt', { text: correctText })}</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-1.5 text-white/60">
                    {student.avgMs > 0
                      ? t('report.sec', { sec: (student.avgMs / 1000).toFixed(1) })
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[10px] text-white/40">{t('report.privateNote')}</p>
      </div>
    </section>
  );
}
