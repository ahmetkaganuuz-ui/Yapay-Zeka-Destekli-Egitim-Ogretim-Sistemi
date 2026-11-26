'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ACTION_LABELS,
  DEFAULT_KEYBINDS,
  DEFAULT_SENSITIVITY,
  keyLabel,
  loadKeybinds,
  loadSensitivity,
  saveKeybinds,
  saveSensitivity,
  type ActionKey,
  type Keybinds,
} from '@/lib/keybinds';

const ACTIONS: ActionKey[] = ['forward', 'back', 'left', 'right', 'sprint'];

export function KeybindMenu() {
  const [binds, setBinds] = useState<Keybinds>(DEFAULT_KEYBINDS);
  const [capturing, setCapturing] = useState<ActionKey | null>(null);
  const [sensitivity, setSensitivity] = useState(DEFAULT_SENSITIVITY);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setBinds(loadKeybinds());
    setSensitivity(loadSensitivity());
  }, []);

  useEffect(() => {
    if (!capturing) return;

    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.code === 'Escape') {
        setCapturing(null);
        return;
      }
      const next = { ...binds, [capturing]: event.code };
      setBinds(next);
      saveKeybinds(next);
      setCapturing(null);
      setSaved(true);
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [capturing, binds]);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 1600);
    return () => clearTimeout(timer);
  }, [saved]);

  function reset() {
    setBinds({ ...DEFAULT_KEYBINDS });
    saveKeybinds({ ...DEFAULT_KEYBINDS });
    setSensitivity(DEFAULT_SENSITIVITY);
    saveSensitivity(DEFAULT_SENSITIVITY);
    setSaved(true);
  }

  return (
    <section className="card space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-black">Tuş Atamaları</h2>
          <p className="mt-1 text-xs text-white/50">
            Oyun sahnesinde 1. şahıs kontrolleri bu tuşlarla çalışır. Değiştirmek için “Değiştir”e
            bas ve yeni tuşa dokun (ESC = vazgeç).
          </p>
        </div>
        {saved && <span className="badge text-neon-lime">Kaydedildi</span>}
      </div>

      <ul className="space-y-2">
        {ACTIONS.map((action) => (
          <li
            key={action}
            className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-space-900/50 px-3 py-2"
          >
            <span className="text-sm font-semibold text-white/85">{ACTION_LABELS[action]}</span>
            <div className="flex items-center gap-2">
              <span className="min-w-[92px] rounded-lg border border-neon-cyan/35 bg-neon-cyan/10 px-3 py-1 text-center font-mono text-sm font-bold text-neon-cyan">
                {capturing === action ? '…' : keyLabel(binds[action])}
              </span>
              <button
                type="button"
                className="btn-secondary px-3 py-1 text-xs"
                onClick={() => setCapturing(action)}
              >
                {capturing === action ? 'Tuş bekle' : 'Değiştir'}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div>
        <div className="flex items-center justify-between">
          <label className="label mb-0" htmlFor="sensitivity">
            Fare hassasiyeti
          </label>
          <span className="font-mono text-sm font-bold text-neon-cyan">
            {sensitivity.toFixed(1)}×
          </span>
        </div>
        <input
          id="sensitivity"
          type="range"
          min={0.3}
          max={2.5}
          step={0.1}
          value={sensitivity}
          className="mt-2 w-full accent-neon-cyan"
          onChange={(event) => {
            const value = Number(event.target.value);
            setSensitivity(value);
            saveSensitivity(value);
          }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
        <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={reset}>
          Varsayılana dön
        </button>
        <Link href="/hesap" className="text-xs font-semibold text-neon-cyan hover:underline">
          Hesabım ve karakterim →
        </Link>
      </div>
    </section>
  );
}
