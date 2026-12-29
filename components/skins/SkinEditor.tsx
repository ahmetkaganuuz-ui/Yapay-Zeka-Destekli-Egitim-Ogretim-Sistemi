'use client';

import { useState } from 'react';
import { SceneCanvas } from '@/components/three/SceneCanvas';
import { SkinCharacter } from '@/components/three/SkinCharacter';
import { readJson } from '@/lib/readJson';
import { useI18n } from '@/lib/i18n';
import {
  CUSTOM_SKIN_STORAGE_KEY,
  SKIN_HATS,
  SKIN_SHAPES,
  encodeCustomSkin,
  type CustomSkin,
} from '@/lib/skins';

interface SkinEditorProps {
  initial: CustomSkin;
  signedIn: boolean;
  onSaved?: (encoded: string) => void;
}

/** Kendi karakterini çiz: gövde, renkler ve aksesuar; canlı 3B önizleme ile. */
export function SkinEditor({ initial, signedIn, onSaved }: SkinEditorProps) {
  const { t } = useI18n();
  const [skin, setSkin] = useState<CustomSkin>(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const encoded = encodeCustomSkin(skin);

  async function save() {
    setMessage(null);
    try {
      window.localStorage.setItem(CUSTOM_SKIN_STORAGE_KEY, encoded);
    } catch {
      // depolama kapalı olabilir
    }
    onSaved?.(encoded);

    if (!signedIn) {
      setMessage(t('account.skinLocalSaved'));
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/auth/skin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skin: encoded }),
      });
      const payload = await readJson<{ error?: string }>(response);
      if (!response.ok) {
        throw new Error(payload?.error ?? t('account.skinSaveFailHttp', { status: response.status }));
      }
      setMessage(t('account.skinAccountSaved'));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('account.skinSaveFail'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card space-y-4">
      <div>
        <h2 className="text-lg font-black">{t('account.skinTitle')}</h2>
        <p className="mt-1 text-xs text-white/50">{t('account.skinSub')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <SceneCanvas cameraPosition={[0, 1.5, 3.2]} className="h-[240px] w-full">
            <SkinCharacter skin={encoded} position={[0, 0, 0]} scale={1.25} spin bob={false} />
          </SceneCanvas>
        </div>

        <div className="space-y-3">
          <div>
            <p className="label">{t('account.skinShape')}</p>
            <div className="grid grid-cols-2 gap-2">
              {SKIN_SHAPES.map((shape) => (
                <button
                  key={shape.id}
                  type="button"
                  onClick={() => setSkin({ ...skin, shape: shape.id })}
                  aria-pressed={skin.shape === shape.id}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${
                    skin.shape === shape.id
                      ? 'border-neon-cyan bg-neon-cyan/10 text-white'
                      : 'border-white/10 bg-space-900/40 text-white/70 hover:border-white/25'
                  }`}
                >
                  {t(`skin.shape.${shape.id}`)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="label">{t('account.skinHat')}</p>
            <div className="grid grid-cols-2 gap-2">
              {SKIN_HATS.map((hat) => (
                <button
                  key={hat.id}
                  type="button"
                  onClick={() => setSkin({ ...skin, hat: hat.id })}
                  aria-pressed={skin.hat === hat.id}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${
                    skin.hat === hat.id
                      ? 'border-neon-cyan bg-neon-cyan/10 text-white'
                      : 'border-white/10 bg-space-900/40 text-white/70 hover:border-white/25'
                  }`}
                >
                  {t(`skin.hat.${hat.id}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-semibold text-white/60">
              {t('account.skinBodyColor')}
              <input
                type="color"
                value={skin.color}
                onChange={(event) => setSkin({ ...skin, color: event.target.value })}
                className="mt-1 h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-space-900"
              />
            </label>
            <label className="text-xs font-semibold text-white/60">
              {t('account.skinAccentColor')}
              <input
                type="color"
                value={skin.accent}
                onChange={(event) => setSkin({ ...skin, accent: event.target.value })}
                className="mt-1 h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-space-900"
              />
            </label>
          </div>

          <button
            type="button"
            className="btn-primary w-full py-2 text-sm"
            disabled={saving}
            onClick={() => void save()}
          >
            {saving ? t('account.saving') : t('account.skinSave')}
          </button>

          {message && <p className="text-xs text-white/60">{message}</p>}
        </div>
      </div>
    </section>
  );
}
