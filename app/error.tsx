'use client';

import { useEffect } from 'react';
import { reportClientError } from '@/components/ErrorMonitor';

/** Beklenmeyen sayfa hatasında kullanıcıya sade bir mesaj ve yenileme düğmesi gösterir. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientError(error.message || 'Sayfa hatası', error.stack, 'error-boundary');
  }, [error]);

  return (
    <main className="mx-auto max-w-md px-5 py-20 text-center">
      <p className="text-4xl" aria-hidden>
        ⚠️
      </p>
      <h1 className="mt-3 text-xl font-black text-white">Bir şeyler ters gitti</h1>
      <p className="mt-2 text-sm text-white/55">
        Sayfa yüklenirken beklenmeyen bir hata oluştu. Hata teknik ekibe bildirildi.
      </p>
      <button type="button" className="btn-primary mt-6" onClick={reset}>
        Tekrar dene
      </button>
    </main>
  );
}
