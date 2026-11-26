'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { SkinEditor } from '@/components/skins/SkinEditor';
import { readJson } from '@/lib/readJson';
import {
  CUSTOM_SKIN_STORAGE_KEY,
  DEFAULT_CUSTOM_SKIN,
  decodeCustomSkin,
  encodeCustomSkin,
} from '@/lib/skins';

interface AccountData {
  id: string;
  email: string;
  displayName: string;
  customSkin: string | null;
  stats: { wins: number; games: number; bestScore: number };
}

export function AccountPanel() {
  const [account, setAccount] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store' });
        const payload = await readJson<{ account?: AccountData | null }>(response);
        if (alive) setAccount(payload?.account ?? null);
      } catch {
        if (alive) setAccount(null);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  function rememberSkin(skin: string | null) {
    if (!skin) return;
    window.localStorage.setItem(CUSTOM_SKIN_STORAGE_KEY, skin);
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login' ? { email, password } : { email, displayName, password };
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await readJson<{ account?: AccountData; error?: string }>(response);
      if (!response.ok || !payload?.account) {
        throw new Error(payload?.error ?? `İşlem başarısız (HTTP ${response.status}).`);
      }
      setAccount(payload.account);
      rememberSkin(payload.account.customSkin ?? null);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İşlem başarısız.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setAccount(null);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="py-16 text-center text-sm text-white/50">Hesap bilgisi yükleniyor…</p>;
  }

  if (!account) {
    return (
      <div className="mx-auto w-full max-w-md">
        <div className="card space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(['login', 'register'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setMode(item);
                  setError(null);
                }}
                className={`rounded-xl border px-3 py-2 text-sm font-bold transition ${
                  mode === item
                    ? 'border-neon-cyan bg-neon-cyan/10 text-white'
                    : 'border-white/10 bg-space-900/40 text-white/60 hover:border-white/25'
                }`}
              >
                {item === 'login' ? 'Giriş Yap' : 'Hesap Aç'}
              </button>
            ))}
          </div>

          <div>
            <label className="label" htmlFor="account-email">
              E-posta
            </label>
            <input
              id="account-email"
              className="input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ornek@okul.k12.tr"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="label" htmlFor="account-name">
                Görünen ad
              </label>
              <input
                id="account-name"
                className="input"
                value={displayName}
                maxLength={24}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Örn: BeeWarL0rd"
              />
            </div>
          )}

          <div>
            <label className="label" htmlFor="account-password">
              Şifre
            </label>
            <input
              id="account-password"
              className="input"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void submit();
              }}
              placeholder="En az 6 karakter"
            />
          </div>

          <button
            type="button"
            className="btn-primary w-full py-2.5"
            disabled={busy}
            onClick={() => void submit()}
          >
            {busy ? 'İşleniyor…' : mode === 'login' ? 'Giriş Yap' : 'Hesabımı Aç'}
          </button>

          {error && <p className="text-xs font-semibold text-neon-pink">{error}</p>}

          <p className="text-[11px] leading-relaxed text-white/40">
            Hesap açtığında kaç oyun kazandığın ve çizdiğin karakter hesabına kaydedilir. Hesap
            açmadan da oynayabilirsin.
          </p>
        </div>

        <SkinEditor initial={DEFAULT_CUSTOM_SKIN} signedIn={false} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-white/40">Hesabım</p>
            <h2 className="mt-1 text-2xl font-black">{account.displayName}</h2>
            <p className="text-xs text-white/50">{account.email}</p>
          </div>
          <button
            type="button"
            className="btn-secondary px-3 py-1.5 text-xs"
            disabled={busy}
            onClick={() => void logout()}
          >
            Çıkış yap
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-neon-lime/30 bg-neon-lime/10 p-3 text-center">
            <p className="font-mono text-2xl font-black text-neon-lime">{account.stats.wins}</p>
            <p className="text-[11px] font-semibold text-white/60">Kazanılan oyun</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-space-900/50 p-3 text-center">
            <p className="font-mono text-2xl font-black text-white">{account.stats.games}</p>
            <p className="text-[11px] font-semibold text-white/60">Oynanan oyun</p>
          </div>
          <div className="rounded-xl border border-neon-cyan/30 bg-neon-cyan/10 p-3 text-center">
            <p className="font-mono text-2xl font-black text-neon-cyan">{account.stats.bestScore}</p>
            <p className="text-[11px] font-semibold text-white/60">En yüksek puan</p>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-white/40">
          Kazanılan oyun sayısı, bitmiş oyunlarda en yüksek puanı aldığın oturumlardan hesaplanır.
          Oyuna girerken bu hesapla giriş yapmış olman yeterli.
        </p>
      </section>

      <SkinEditor
        initial={decodeCustomSkin(account.customSkin) ?? DEFAULT_CUSTOM_SKIN}
        signedIn
        onSaved={(encoded) => setAccount({ ...account, customSkin: encoded })}
      />

      <div className="flex flex-wrap gap-2">
        <Link href="/play" className="btn-primary px-4 py-2 text-sm">
          Oyuna Katıl
        </Link>
        <Link href="/ayarlar" className="btn-secondary px-4 py-2 text-sm">
          Tuş atamaları
        </Link>
      </div>
    </div>
  );
}
