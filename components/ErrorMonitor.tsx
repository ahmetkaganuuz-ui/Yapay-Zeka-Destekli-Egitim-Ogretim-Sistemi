'use client';

import { useEffect } from 'react';

const recent = new Map<string, number>();

/** Tarayıcı hatalarını sunucu günlüğüne bildirir (aynı hata 10 sn'de bir, sayfa başına en fazla 8). */
export function reportClientError(message: string, stack?: string, context = 'window') {
  if (typeof window === 'undefined') return;
  const text = message.slice(0, 500);
  if (!text) return;
  const key = `${context}:${text}`;
  const now = Date.now();
  if (now - (recent.get(key) ?? 0) < 10_000) return;
  recent.set(key, now);
  if (recent.size > 30) {
    for (const [item, at] of recent) {
      if (now - at > 60_000) recent.delete(item);
    }
  }
  void fetch('/api/client-error', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: text,
      stack: stack?.slice(0, 2000),
      url: window.location.href.slice(0, 500),
      context,
    }),
    keepalive: true,
  }).catch(() => {});
}

export function ErrorMonitor() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      reportClientError(
        event.message || 'Bilinmeyen komut dosyası hatası',
        event.error instanceof Error ? event.error.stack : undefined,
        'window',
      );
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      if (reason instanceof Error) {
        reportClientError(reason.message, reason.stack, 'promise');
      } else {
        reportClientError(String(reason ?? 'Promise reddi'), undefined, 'promise');
      }
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  return null;
}
