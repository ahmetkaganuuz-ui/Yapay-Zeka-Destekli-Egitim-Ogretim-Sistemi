'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { readJson } from '@/lib/readJson';

const MAX_BYTES = 512 * 1024;

/** HTML kodunu içeren metin dosyasını seç, oyunu kaydet ve hemen oynat. */
export function GameUploader() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [html, setHtml] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | null) {
    setError(null);
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError('Dosya çok büyük (en fazla 512 KB).');
      return;
    }
    const text = await file.text();
    if (text.trim().length === 0) {
      setError('Dosya boş görünüyor.');
      return;
    }
    setHtml(text);
    setFileName(file.name);
    setTitle((current) => (current.length > 0 ? current : file.name.replace(/\.(txt|html?)$/i, '')));
  }

  async function upload() {
    if (!html) {
      setError('Önce bir dosya seç.');
      return;
    }
    if (title.trim().length === 0) {
      setError('Oyun adı gerekli.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/custom-games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), html }),
      });
      const payload = await readJson<{ game?: { id: string }; error?: string }>(response);
      if (!response.ok || !payload?.game) {
        throw new Error(payload?.error ?? `Oyun kaydedilemedi (HTTP ${response.status}).`);
      }
      router.push(`/oyun/${payload.game.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Oyun kaydedilemedi.');
      setBusy(false);
    }
  }

  return (
    <section className="card space-y-4">
      <div>
        <h2 className="text-lg font-black">Oyun ekle</h2>
        <p className="mt-1 text-xs leading-relaxed text-white/50">
          İçinde HTML kodun bulunduğu bir <code className="font-mono">.txt</code> veya{' '}
          <code className="font-mono">.html</code> dosyası seç. Oyun, uygulamanın içinde izole bir
          çerçevede açılır; oyuncular doğrudan oynayabilir.
        </p>
      </div>

      <div>
        <label className="label" htmlFor="game-file">
          Oyun dosyası
        </label>
        <input
          ref={inputRef}
          id="game-file"
          type="file"
          accept=".txt,.html,.htm,text/plain,text/html"
          className="w-full cursor-pointer rounded-xl border border-white/15 bg-space-900/70 px-3 py-2 text-xs text-white/70 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-neon-cyan/20 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-neon-cyan"
          onChange={(event) => void handleFile(event.target.files?.[0] ?? null)}
        />
        {fileName && (
          <p className="mt-1.5 text-[11px] text-white/45">
            Seçilen dosya: <span className="font-semibold text-white/70">{fileName}</span> ·{' '}
            {Math.round(new Blob([html]).size / 1024)} KB
          </p>
        )}
      </div>

      <div>
        <label className="label" htmlFor="game-title">
          Oyun adı
        </label>
        <input
          id="game-title"
          className="input"
          value={title}
          maxLength={80}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Örn: Gezegen Avı"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-primary px-4 py-2 text-sm"
          disabled={busy}
          onClick={() => void upload()}
        >
          {busy ? 'Yükleniyor…' : 'Yükle ve oynat'}
        </button>
        <button
          type="button"
          className="btn-secondary px-3 py-2 text-xs"
          onClick={() => {
            setHtml('');
            setFileName(null);
            setTitle('');
            setError(null);
            if (inputRef.current) inputRef.current.value = '';
          }}
        >
          Temizle
        </button>
      </div>

      {error && <p className="text-xs font-semibold text-neon-pink">{error}</p>}
    </section>
  );
}
