'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SKINS } from '@/lib/skins';
import { readJson } from '@/lib/readJson';
import { hasOffensiveName } from '@/lib/nameFilter';
import { useI18n } from '@/lib/i18n';
import { readStoredPlayer, saveStoredPlayer } from '@/lib/playerSession';
import { SkinChooser } from '@/components/skins/SkinChooser';

export function JoinForm({ initialPin }: { initialPin: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const [pin, setPin] = useState(initialPin);
  const [nickname, setNickname] = useState('');
  const [realName, setRealName] = useState('');
  const [skin, setSkin] = useState(SKINS[0].id);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  // Varsa hesap adı otomatik gelir.
  useEffect(() => {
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
      // Bu tarayıcıda bu PIN'e ait kayıt varsa jetonu gönder: aynı adla gelen
      // başkası senin yerine geçemesin.
      const previous = readStoredPlayer(pin);
      const response = await fetch(`/api/games/${pin}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'join',
          nickname: nickname.trim(),
          realName: cleanRealName,
          skin,
          playerToken: previous?.token,
        }),
      });
      const payload = await readJson<{
        playerId: string;
        nickname: string;
        skin: string;
        playerToken?: string;
        error?: string;
      }>(response);
      if (!response.ok || !payload) {
        throw new Error(payload?.error ?? `${t('play.errJoin')} (HTTP ${response.status})`);
      }

      saveStoredPlayer(pin, {
        playerId: payload.playerId,
        nickname: payload.nickname,
        skin: payload.skin,
        token: payload.playerToken,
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
          <SkinChooser skin={skin} onChange={setSkin} />
        </div>
      </div>
    </main>
  );
}
