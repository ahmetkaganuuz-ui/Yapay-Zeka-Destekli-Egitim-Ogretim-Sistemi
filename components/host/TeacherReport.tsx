'use client';

import type { TeacherReport as TeacherReportData } from '@/lib/types';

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
}: {
  report: TeacherReportData | null;
  title: string;
  pin: string;
}) {
  if (!report) return null;

  function handlePdf() {
    window.print();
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
            👩‍🏫 Öğretmene özel özet
          </p>
          <h2 className="mt-1 text-xl font-black text-white">{title}</h2>
          <p className="text-[11px] text-white/50">
            PIN {pin} · {report.subject} · {report.totalPlayers} öğrenci ·{' '}
            {report.totalQuestions} soru · genel doğruluk %{report.accuracy}
          </p>
        </div>
        <button type="button" className="btn-primary no-print px-4 py-2 text-xs" onClick={handlePdf}>
          📄 PDF olarak indir
        </button>
      </div>

      {/* Yapay zekâ destekli geri bildirim (kural tabanlı) */}
      <div className="rounded-xl border border-neon-cyan/35 p-3">
        <p className="text-xs font-bold uppercase tracking-widest text-neon-cyan">
          🤖 Yapay zekâ geri bildirimi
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
          🔥 Zorlanılan sorular ısı haritası
        </p>
        <p className="mt-0.5 text-[11px] text-white/45">
          Çubuk uzunluğu sınıfın o sorudaki yanlış oranını gösterir. Kırmızı = çoğu yanlış, yeşil = az yanlış.
        </p>
        <div className="mt-3 space-y-2">
          {report.questionStats.map((stat) => (
            <div key={stat.index} className="rounded-lg border border-white/10 px-3 py-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="min-w-0 flex-1 truncate text-xs font-semibold text-white/85">
                  {stat.index + 1}. {stat.text}
                </p>
                <p className="shrink-0 text-[11px] font-semibold text-white/55">
                  {stat.answered > 0
                    ? `${stat.wrong}/${stat.answered} yanlış · ort. ${(stat.avgMs / 1000).toFixed(1)} sn`
                    : 'cevapsız'}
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
            </div>
          ))}
        </div>
      </div>

      {/* Öğrenci dökümü: gerçek ad (takma ad) */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-white/55">
          🧑‍🎓 Öğrenci dökümü · gerçek ad (takma ad)
        </p>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/15 text-[10px] uppercase tracking-widest text-white/45">
                <th className="py-1.5 pr-2">Öğrenci</th>
                <th className="py-1.5 pr-2">Puan</th>
                <th className="py-1.5 pr-2">Doğru</th>
                <th className="py-1.5 pr-2">Yanlış yaptığı sorular</th>
                <th className="py-1.5">Ort. süre</th>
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
                    {student.correctCount}/{student.answered}
                  </td>
                  <td className="py-1.5 pr-2 text-white/70">
                    {student.wrongQuestions.length > 0
                      ? student.wrongQuestions.map((q) => q + 1).join(', ')
                      : '—'}
                  </td>
                  <td className="py-1.5 text-white/60">
                    {student.avgMs > 0 ? `${(student.avgMs / 1000).toFixed(1)} sn` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[10px] text-white/40">
          Bu özet yalnızca öğretmen ekranında görünür; öğrencilere gönderilmez.
        </p>
      </div>
    </section>
  );
}
