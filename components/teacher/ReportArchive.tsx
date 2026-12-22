'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { listReportArchive, type ReportArchiveEntry } from '@/lib/reportArchive';
import { useI18n } from '@/lib/i18n';

/** Bu tarayıcıda bitirilen oyunların öğretmen raporlarına hızlı erişim. */
export function ReportArchive() {
  const { t } = useI18n();
  const [entries, setEntries] = useState<ReportArchiveEntry[]>([]);

  useEffect(() => {
    const sync = () => setEntries(listReportArchive());
    sync();
    window.addEventListener('yorunge:report-archive', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('yorunge:report-archive', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (entries.length === 0) return null;

  return (
    <section className="card mt-5">
      <p className="text-xs font-bold uppercase tracking-widest text-white/45">
        {t('teacher.archiveTitle')}
      </p>
      <ul className="mt-2 max-h-56 space-y-1.5 overflow-y-auto pr-1">
        {entries.map((entry) => (
          <li
            key={entry.pin}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/5 px-3 py-2 text-sm"
          >
            <span className="min-w-0">
              <span className="font-semibold text-white/90">{entry.title}</span>
              <span className="ml-2 text-[11px] text-white/45">
                {t('teacher.archiveMeta', {
                  pin: entry.pin,
                  date: new Date(entry.finishedAt).toLocaleString('tr-TR'),
                  players: entry.players,
                  accuracy: entry.accuracy,
                })}
              </span>
            </span>
            <Link
              href={`/host/${entry.pin}?host=${encodeURIComponent(entry.hostToken)}`}
              className="btn-secondary px-3 py-1 text-xs"
            >
              {t('teacher.openReport')}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
