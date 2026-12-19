'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CUSTOM_SKIN_STORAGE_KEY, SKINS, getSkin } from '@/lib/skins';
import { readJson } from '@/lib/readJson';
import { hasOffensiveName } from '@/lib/nameFilter';
import { useI18n } from '@/lib/i18n';
import { saveStoredPlayer } from '@/lib/playerSession';

export function JoinForm({ initialPin }: { initialPin: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const [pin, setPin] = useState(initialPin);
  const [nickname, setNickname] = useState('');
  const [realName, setRealName] = useState('');
  const [skin, setSkin] = useState(SKINS[0].id);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [customSkin, setCustomSkin] = useState<string | null>(null);

  // Çizilen karakter ve varsa hesap adı otomatik gelir.
  useEffect(() => {
    setCustomSkin(window.localStorage.getItem(CUSTOM_SKIN_STORAGE_KEY));
    void fetch('/api/auth/me', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        const name = payload?.account?.displayName;
        if (typeof name === 'string' && name.length > 0) {
          setNickname((current) => (current.length > 0 ? current : name.slice(0, 24)));
        }
      })
      .catch(() => {});
  }, []);

  async function handleJoin() {
    if (pin.length !== 6) {
      setError(t('play.errPin'));
      return;
    }
    const cleanRealName = realName.replace(/\s+/g, ' ').trim();
    if (cleanRealName.length < 2) {
      setError(t('play.errRealName'));
      return;
    }
    if (hasOffensiveName(cleanRealName)) {
      setError(t('play.errRealName'));
      return;
    }
    if (nickname.trim().length < 1) {
      setError(t('play.errNick'));
      return;
    }
    if (hasOffensiveName(nickname)) {
      setError(t('play.errNickBad'));
      return;
    }

    setJoining(true);
    setError(null);
    try {
      const response = await fetch(`/api/games/${pin}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join', nickname: nickname.trim(), realName: cleanRealName, skin }),
      });
      const payload = await readJson<{
        playerId: string;
        nickname: string;
        skin: string;
        error?: string;
      }>(response);
      if (!response.ok || !payload) {
        throw new Error(payload?.error ?? `Oyuna katılınamadı (HTTP ${response.status}).`);
      }

      saveStoredPlayer(pin, {
        playerId: payload.playerId,
        nickname: payload.nickname,
        skin: payload.skin,
      });
      router.push(`/play/${pin}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('play.errJoin'));
      setJoining(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8">
      <Link href="/" className="text-xs font-semibold text-neon-cyan hover:underline">
        ← {t('nav.home')}
      </Link>

      <div className="mt-3">
        <h1 className="text-3xl font-black">{t('play.title')}</h1>
        <p className="mt-1 text-sm text-white/55">{t('play.sub')}</p>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-[260px_1fr]">
        <div className="space-y-4">
          <div className="card">
            <label className="label">{t('play.pin')}</label>
            <input
              className="input text-center font-mono text-2xl font-black tracking-[0.3em]"
              value={pin}
              inputMode="numeric"
              maxLength={6}
              onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
            />
            <label className="label mt-4">{t('play.realName')}</label>
            <input
              className="input"
              value={realName}
              maxLength={40}
              onChange={(event) => setRealName(event.target.value)}
              placeholder={t('play.realNamePlaceholder')}
              autoComplete="name"
            />
            <p className="mt-1 text-[11px] text-white/40">{t('play.realNameNote')}</p>
            <label className="label mt-4">{t('play.nick')}</label>
            <input
              className="input"
              value={nickname}
              maxLength={24}
              onChange={(event) => setNickname(event.target.value)}
              placeholder={t('play.nickPlaceholder')}
            />
            <button
              type="button"
              className="btn-primary mt-4 w-full py-3"
              onClick={handleJoin}
              disabled={joining}
            >
              {joining ? t('play.joining') : t('play.enter')}
            </button>
            {error && <p className="mt-3 text-xs font-semibold text-neon-pink">{error}</p>}
          </div>
        </div>

        <div className="card">
          <p className="text-xs font-bold uppercase tracking-widest text-white/45">
            {t('play.pickSkin')}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {customSkin && (
              <button
                type="button"
                onClick={() => setSkin(customSkin)}
                aria-pressed={skin === customSkin}
                className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 transition ${
                  skin === customSkin
                    ? 'border-neon-cyan bg-neon-cyan/10 shadow-glow'
                    : 'border-white/10 bg-space-900/40 hover:border-white/25'
                }`}
              >
                <span className="text-2xl" aria-hidden>
                  🎨
                </span>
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
                  onClick={() => setSkin(item.id)}
                  aria-pressed={active}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 transition ${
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
          </div>
          <p className="mt-3 text-[11px] text-white/40">
            {t('play.skinNote')}{' '}
            <Link href="/hesap" className="font-semibold text-neon-cyan hover:underline">
              {t('play.drawSkin')}
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
