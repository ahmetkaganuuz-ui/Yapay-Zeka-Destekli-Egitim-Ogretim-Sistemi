'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CUSTOM_SKIN_STORAGE_KEY, SKINS, getSkin } from '@/lib/skins';
import { useI18n } from '@/lib/i18n';
import { readJson } from '@/lib/readJson';
import { SkinIcon } from './SkinIcon';

const PNG_MAX_BYTES = 2 * 1024 * 1024;
const PNG_SIZE = 128;

/** PNG dosyasını 128x128 saydam tuvale sığdırır (orantı korunur). */
async function resizePng(file: File, t: (key: string) => string): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(t('skin.pngReadErr')));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = PNG_SIZE;
    canvas.height = PNG_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error(t('skin.imageErr'));
    const scale = Math.min(PNG_SIZE / image.width, PNG_SIZE / image.height);
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    ctx.clearRect(0, 0, PNG_SIZE, PNG_SIZE);
    ctx.drawImage(image, (PNG_SIZE - width) / 2, (PNG_SIZE - height) / 2, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error(t('skin.convertErr'));
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

interface SkinChooserProps {
  skin: string;
  onChange: (skin: string) => void;
  showDrawLink?: boolean;
}

/** Karakter ızgarası + PNG yükleme. Katılım ekranı ve lobi aynı bileşeni kullanır. */
export function SkinChooser({ skin, onChange, showDrawLink = true }: SkinChooserProps) {
  const { t } = useI18n();
  const [customSkin, setCustomSkin] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      setCustomSkin(window.localStorage.getItem(CUSTOM_SKIN_STORAGE_KEY));
    } catch {
      setCustomSkin(null);
    }
  }, []);

  async function handlePng(file: File) {
    if (uploading) return;
    if (file.type !== 'image/png' || file.size > PNG_MAX_BYTES) {
      setError(t('play.pngErr'));
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const blob = await resizePng(file, t);
      const form = new FormData();
      form.append('file', new File([blob], 'karakter.png', { type: 'image/png' }));
      const response = await fetch('/api/skins', { method: 'POST', body: form });
      const payload = await readJson<{ skin?: string; error?: string }>(response);
      if (!response.ok || !payload?.skin) {
        throw new Error(payload?.error ?? t('play.pngErr'));
      }
      onChange(payload.skin);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('play.pngErr'));
    } finally {
      setUploading(false);
    }
  }

  const pngSelected = Boolean(getSkin(skin).image);

  return (
    <div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {customSkin && (
          <button
            type="button"
            onClick={() => onChange(customSkin)}
            aria-pressed={skin === customSkin}
            className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 transition duration-200 hover:-translate-y-0.5 ${
              skin === customSkin
                ? 'border-neon-cyan bg-neon-cyan/10 shadow-glow'
                : 'border-white/10 bg-space-900/40 hover:border-white/25'
            }`}
          >
            <SkinIcon skin={customSkin} size={28} />
            <span className="text-xs font-bold text-white/85">{t('play.customSkin')}</span>
            <span
              className="h-1.5 w-8 rounded-full"
              style={{ backgroundColor: getSkin(customSkin).color }}
            />
          </button>
        )}

        {SKINS.map((item) => {
          const active = item.id === skin;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-pressed={active}
              className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 transition duration-200 hover:-translate-y-0.5 ${
                active
                  ? 'border-neon-cyan bg-neon-cyan/10 shadow-glow'
                  : 'border-white/10 bg-space-900/40 hover:border-white/25'
              }`}
            >
              <span className="text-2xl" aria-hidden>
                {item.emoji}
              </span>
              <span className="text-xs font-bold text-white/85">{item.name}</span>
              <span
                className="h-1.5 w-8 rounded-full"
                style={{ backgroundColor: item.color }}
              />
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          aria-pressed={pngSelected}
          className={`flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-2 py-3 transition duration-200 hover:-translate-y-0.5 disabled:opacity-60 ${
            pngSelected
              ? 'border-neon-cyan bg-neon-cyan/10 shadow-glow'
              : 'border-white/25 bg-space-900/40 hover:border-neon-cyan/60'
          }`}
        >
          {pngSelected ? (
            <SkinIcon skin={skin} size={32} />
          ) : (
            <span className="text-2xl" aria-hidden>
              🖼️
            </span>
          )}
          <span className="text-xs font-bold text-white/85">
            {uploading ? t('play.pngUploading') : t('play.pngSkin')}
          </span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,.png"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handlePng(file);
          event.target.value = '';
        }}
      />

      <p className="mt-2 text-[11px] text-white/45">{t('play.pngNote')}</p>
      {error && <p className="mt-1 text-xs font-semibold text-neon-pink">{error}</p>}
      {showDrawLink && (
        <p className="mt-2 text-[11px] text-white/40">
          {t('play.skinNote')}{' '}
          <Link href="/hesap" className="font-semibold text-neon-cyan hover:underline">
            {t('play.drawSkin')}
          </Link>
        </p>
      )}
    </div>
  );
}
