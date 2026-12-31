'use client';

import { useEffect, useRef, useState } from 'react';
import { CHAT_MIN_INTERVAL_MS } from '@/lib/gameplay';
import { readJson } from '@/lib/readJson';
import { useI18n } from '@/lib/i18n';
import { containsProfanity, maskProfanity } from '@/lib/profanity';
import type { ChatMessage } from '@/lib/types';

interface LobbyChatProps {
  pin: string;
  playerId: string;
  playerToken?: string;
  messages: ChatMessage[];
  open: boolean;
  onClose: () => void;
  onRefresh: () => void | Promise<void>;
}

/** Lobi sohbeti: herkesin mesajı aynı listede. T tuşu açar/kapatır. */
export function LobbyChat({
  pin,
  playerId,
  playerToken,
  messages,
  open,
  onClose,
  onRefresh,
}: LobbyChatProps) {
  const { t } = useI18n();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [muted, setMuted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Panel açılınca yazı alanına odaklan; sayfa aşağı kaymasın.
  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  // İki mesaj arasında en az 2 saniye bekleme sayacı.
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // Panel açıkken yedek yoklama: Realtime gecikse de mesajlar gelir.
  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => void onRefresh(), 1200);
    return () => clearInterval(timer);
  }, [open, onRefresh]);

  // Yeni mesajda listeyi en alta kaydır.
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages.length, open]);

  const hasBadWord = containsProfanity(text);

  async function send() {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean || sending || !playerToken || muted || cooldown > 0) return;
    if (containsProfanity(clean)) {
      setError(t('room.chatBad'));
      return;
    }
    setSending(true);
    setError(null);
    try {
      const response = await fetch(`/api/games/${pin}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'chat', playerId, playerToken, text: clean }),
      });
      const payload = await readJson<{ error?: string }>(response);
      if (!response.ok) {
        const message = payload?.error ?? t('room.chatErr');
        if (response.status === 403) setMuted(true);
        throw new Error(message);
      }
      setText('');
      setCooldown(Math.ceil(CHAT_MIN_INTERVAL_MS / 1000));
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('room.chatErr'));
    } finally {
      setSending(false);
      inputRef.current?.focus({ preventScroll: true });
    }
  }

  if (!open) return null;

  return (
    <section className="card animate-slide-up">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-widest text-white/45">
          💬 {t('room.chat')} · {t('room.chatHint')}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-2 py-0.5 text-xs font-bold text-white/50 transition hover:bg-white/10 hover:text-white"
          aria-label={t('room.chatClose')}
        >
          ✕
        </button>
      </div>

      <ul
        ref={listRef}
        className="mt-2 flex max-h-52 min-h-[64px] flex-col gap-1.5 overflow-y-auto rounded-xl bg-space-900/50 p-2.5"
      >
        {messages.length === 0 && (
          <li className="py-3 text-center text-xs text-white/40">{t('room.chatEmpty')}</li>
        )}
        {messages.map((message) => {
          const mine = message.playerId === playerId;
          return (
            <li
              key={message.id}
              className={`max-w-[92%] rounded-xl px-2.5 py-1.5 text-sm leading-snug animate-pop-in ${
                mine
                  ? 'self-end border border-neon-cyan/35 bg-neon-cyan/10 text-white'
                  : 'self-start border border-white/10 bg-white/5 text-white/85'
              }`}
            >
              <span className="mr-1.5 text-[11px] font-black text-neon-cyan">{maskProfanity(message.nickname)}</span>
              <span className="break-words">{maskProfanity(message.text)}</span>
            </li>
          );
        })}
      </ul>

      <form
        className="mt-2 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <input
          ref={inputRef}
          className="input flex-1"
          value={text}
          maxLength={200}
          disabled={muted}
          onChange={(event) => {
            setText(event.target.value);
            if (error) setError(null);
          }}
          placeholder={muted ? 'Sohbetten susturuldun.' : t('room.chatPlaceholder')}
          aria-label={t('room.chatPlaceholder')}
          aria-invalid={hasBadWord}
        />
        <button
          type="submit"
          className="btn-primary px-4"
          disabled={sending || muted || cooldown > 0 || !playerToken || text.trim().length === 0 || hasBadWord}
        >
          {sending
            ? t('room.sending')
            : cooldown > 0
              ? `${cooldown}s`
              : t('room.chatSend')}
        </button>
      </form>
      <p className="mt-1.5 text-[11px] text-white/40">
        Mesajlar arasında en az 2 saniye beklenir. 3 kez hızlı yazarsan oyun boyunca susturulursun.
      </p>
      {hasBadWord && <p className="mt-2 text-xs font-semibold text-neon-pink">{t('room.chatBad')}</p>}
      {error && !hasBadWord && <p className="mt-2 text-xs font-semibold text-neon-pink">{error}</p>}
    </section>
  );
}
