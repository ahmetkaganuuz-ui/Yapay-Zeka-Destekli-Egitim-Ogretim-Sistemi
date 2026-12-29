'use client';

import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { localDateKey } from '@/lib/dailyStreak';
import { dailyQuestionFor, type DailyQuestionItem } from '@/lib/dailyQuestion';

/**
 * Günün sorusu: her gün aynı soru. Seçeneklerden biri seçilince doğru cevap
 * işaretlenir ve kısa bir bilgi gösterilir. Yeni özellik: tek dosyada durur.
 */
export function DailyQuestion() {
  const { t } = useI18n();
  const [question, setQuestion] = useState<DailyQuestionItem | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);

  useEffect(() => {
    setQuestion(dailyQuestionFor(localDateKey(new Date())));
  }, []);

  if (!question) {
    return (
      <div className="card mt-6 animate-pulse">
        <div className="h-4 w-32 rounded bg-white/10" />
        <div className="mt-3 h-5 w-3/4 rounded bg-white/10" />
        <div className="mt-3 h-9 w-full rounded bg-white/5" />
      </div>
    );
  }

  const answered = chosen !== null;
  const correct = chosen === question.correctOptionIndex;

  return (
    <section className="card mt-6 animate-fade-up" aria-label={t('home.dailyTitle')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-widest text-neon-cyan">
          🗓️ {t('home.dailyTitle')}
        </p>
        <p className="text-[11px] text-white/40">{t('home.dailySub')}</p>
      </div>
      <p className="mt-3 text-sm font-bold leading-snug text-white/90">{question.text}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {question.options.map((option, index) => {
          const isCorrect = index === question.correctOptionIndex;
          const isChosen = index === chosen;
          let style = 'border-white/10 bg-space-900/50 text-white/80 hover:border-white/30';
          if (answered) {
            if (isCorrect) style = 'border-neon-lime/70 bg-neon-lime/15 font-bold text-neon-lime';
            else if (isChosen) style = 'border-neon-pink/70 bg-neon-pink/15 text-neon-pink';
            else style = 'border-white/10 bg-space-900/30 text-white/40';
          }
          return (
            <button
              key={option}
              type="button"
              disabled={answered}
              onClick={() => setChosen(index)}
              className={`rounded-xl border px-3 py-2 text-left text-sm transition ${style}`}
            >
              {option}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-relaxed text-white/70 animate-pop-in">
          <span className={correct ? 'font-bold text-neon-lime' : 'font-bold text-neon-pink'}>
            {correct ? t('home.dailyCorrect') : t('home.dailyWrong')}
          </span>{' '}
          {question.fact}{' '}
          <span className="block pt-1 text-white/40">{t('home.dailyNext')}</span>
        </div>
      )}
    </section>
  );
}
