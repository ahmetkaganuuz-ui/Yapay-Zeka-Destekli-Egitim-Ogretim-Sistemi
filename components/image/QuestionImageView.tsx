'use client';

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { readJson } from '@/lib/readJson';

interface Props {
  pin: string;
  hostToken: string;
  questionIndex: number;
  src: string | null;
  /** Görsel en az bir kez değiştirildi mi? (Yedek sunucuda saklanır.) */
  overridden: boolean;
  alt: string;
  onChanged: () => Promise<void> | void;
}

function legacyBackupKey(pin: string, index: number): string {
  return `yorunge:img:${pin}:${index}`;
}

/**
 * Oyun ekranındaki soru görseli (ev sahibi için).
 * Öğretmen kendi resmini yükleyebilir veya soru için hazır gelen yedek görsele dönebilir.
 * Yedek adres sunucuda saklanır; tarayıcı hafızasına bağlı değildir.
 */
export function QuestionImageView({
  pin,
  hostToken,
  questionIndex,
  src,
  overridden,
  alt,
  onChanged,
}: Props) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const migratingRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [pin, questionIndex]);

  // Eski sürümden kalan tarayıcı yedeği varsa bir kez sunucuya taşı.
  useEffect(() => {
    if (overridden || migratingRef.current) return;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(legacyBackupKey(pin, questionIndex));
    } catch {
      return;
    }
    if (raw === null) return;
    const legacy = raw === '' ? null : raw;
    const removeLegacy = () => {
      try {
        window.localStorage.removeItem(legacyBackupKey(pin, questionIndex));
      } catch {
        // yoksay
      }
    };
    if ((legacy ?? null) === (src ?? null)) {
      removeLegacy();
      return;
    }
    migratingRef.current = true;
    void (async () => {
      try {
        const response = await fetch(`/api/games/${pin}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'questionImage',
            hostToken,
            adoptBackup: true,
            imageUrl: legacy,
          }),
        });
        if (response.ok) {
          removeLegacy();
          await onChanged();
        }
      } catch {
        // Sunucuya taşınamazsa eski yedek tarayıcıda kalır; bir sonraki açılışta yeniden denenir.
      } finally {
        migratingRef.current = false;
      }
    })();
  }, [pin, hostToken, questionIndex, src, overridden, onChanged]);

  async function post(extra: { imageUrl?: string | null; restore?: boolean }) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/games/${pin}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'questionImage', hostToken, ...extra }),
      });
      const payload = await readJson<{ error?: string }>(response);
      if (!response.ok) throw new Error(payload?.error ?? t('host.imageChangeFail'));
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('host.imageChangeFail'));
    } finally {
      setBusy(false);
    }
  }

  async function handleFile(file: File) {
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
      setError(t('host.imageBadType'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(t('host.imageTooBig'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const response = await fetch('/api/uploads', { method: 'POST', body: form });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload?.url) throw new Error(payload?.error ?? t('host.imageUploadFail'));
      await post({ imageUrl: payload.url });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('host.imageUploadFail'));
      setBusy(false);
    }
  }

  return (
    <div className="mt-3">
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt={alt}
          className="animate-img-in mx-auto max-h-64 w-auto max-w-full rounded-xl border border-white/10 bg-white p-1 object-contain"
        />
      )}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          className="btn-secondary px-2.5 py-1 text-[11px]"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? t('host.imageSaving') : src ? `🖼 ${t('host.imageChange')}` : `🖼 ${t('host.imageAdd')}`}
        </button>
        {overridden && (
          <button
            type="button"
            className="btn-secondary px-2.5 py-1 text-[11px]"
            disabled={busy}
            onClick={() => void post({ restore: true })}
          >
            ↺ {t('host.imageRestore')}
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.currentTarget.value = '';
            if (file) void handleFile(file);
          }}
        />
      </div>
      {error && <p className="mt-1 text-center text-[11px] text-neon-pink">{error}</p>}
    </div>
  );
}
