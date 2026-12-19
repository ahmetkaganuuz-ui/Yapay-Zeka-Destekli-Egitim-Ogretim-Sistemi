'use client';

/**
 * Öğretmen rapor arşivi: biten oyunların özeti tarayıcıda saklanır.
 * Rapor her zaman sunucudaki oturumdan yeniden üretilebilir; burada yalnızca
 * PIN, host anahtarı ve kısa özet bilgisi tutulur.
 */
export interface ReportArchiveEntry {
  pin: string;
  hostToken: string;
  title: string;
  subject: string;
  finishedAt: string;
  accuracy: number;
  players: number;
}

const KEY = 'yorunge:report-archive';
const MAX_ENTRIES = 30;

export function listReportArchive(): ReportArchiveEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ReportArchiveEntry =>
          Boolean(item) &&
          typeof (item as ReportArchiveEntry).pin === 'string' &&
          typeof (item as ReportArchiveEntry).hostToken === 'string',
      )
      .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  } catch {
    return [];
  }
}

export function saveReportArchive(entry: ReportArchiveEntry): void {
  if (typeof window === 'undefined') return;
  try {
    const rest = listReportArchive().filter((item) => item.pin !== entry.pin);
    const next = [entry, ...rest].slice(0, MAX_ENTRIES);
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('yorunge:report-archive'));
  } catch {
    // depolama kapalıysa arşiv tutulmaz
  }
}
