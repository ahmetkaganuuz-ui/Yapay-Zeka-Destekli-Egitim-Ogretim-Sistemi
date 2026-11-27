'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { GameState } from '@/lib/types';

interface Options {
  playerId?: string | null;
  hostToken?: string | null;
  /** Realtime kurulamazsa kullanılan yedek yoklama aralığı. */
  pollMs?: number;
}

export type RealtimeStatus = 'connecting' | 'subscribed' | 'error' | 'disabled';

interface BrowserConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

let configPromise: Promise<BrowserConfig | null> | null = null;

/**
 * Tarayıcı için Supabase yapılandırmasını sunucudan alır.
 * NEXT_PUBLIC_* değişkenleri derleme anında gömülmediyse de çalışır,
 * çünkü /api/config yalnızca anon anahtarı döndürür.
 */
function loadBrowserConfig(): Promise<BrowserConfig | null> {
  if (!configPromise) {
    configPromise = fetch('/api/config', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return null;
        const payload = (await response.json()) as Partial<BrowserConfig>;
        if (!payload.supabaseUrl || !payload.supabaseAnonKey) return null;
        return { supabaseUrl: payload.supabaseUrl, supabaseAnonKey: payload.supabaseAnonKey };
      })
      .catch(() => null);
  }
  return configPromise;
}

/**
 * Oyun durumunu canlı tutar.
 * Supabase yapılandırılmışsa Realtime aboneliği kurulur; abonelik koptuğunda
 * ya da Realtime yoksa hafif yoklama yedek olarak devam eder.
 */
export function useGameState(pin: string, options: Options = {}) {
  const { playerId, hostToken, pollMs } = options;
  const [state, setState] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [realtime, setRealtime] = useState<RealtimeStatus>('connecting');
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (playerId) params.set('playerId', playerId);
      if (hostToken) params.set('hostToken', hostToken);
      const response = await fetch(`/api/games/${pin}?${params.toString()}`, { cache: 'no-store' });
      const payload = await response.json();
      if (!mounted.current) return;
      if (!response.ok) {
        setError(payload?.error ?? 'Oyun bulunamadı.');
      } else {
        setState(payload as GameState);
        setError(null);
      }
    } catch {
      if (mounted.current) setError('Sunucuya ulaşılamadı.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [pin, playerId, hostToken]);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => {
      mounted.current = false;
    };
  }, [refresh]);

  // Realtime yedeklemesi. Sorular 15 sn'de bir otomatik ilerlediği için
  // yoklama aralığı kısa tutulur; aksi halde süresi dolmuş soru ekranda kalır.
  const interval = pollMs ?? (realtime === 'subscribed' ? 2500 : 1500);
  // Oyun bittikten sonra durum değişmez; boşuna yoklama yapılmaz.
  const finished = state?.session.status === 'finished';
  useEffect(() => {
    if (finished) return;
    const timer = setInterval(() => void refresh(), interval);
    return () => clearInterval(timer);
  }, [refresh, interval, finished]);

  const sessionId = state?.session.id ?? null;

  // Supabase Realtime: bu oturumun oyuncu ve durum değişimlerini anında yansıt.
  useEffect(() => {
    let cancelled = false;
    let client: SupabaseClient | null = null;

    setRealtime('connecting');

    void (async () => {
      const config = await loadBrowserConfig();
      if (cancelled) return;
      if (!config) {
        setRealtime('disabled');
        return;
      }

      client = createClient(config.supabaseUrl, config.supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        realtime: { params: { eventsPerSecond: 10 } },
      });

      const sessionFilter = sessionId ? { filter: `session_id=eq.${sessionId}` } : {};
      const channel = client
        .channel(`tubitak:${pin}:${sessionId ?? 'lobby'}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'players', ...sessionFilter },
          () => void refresh(),
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'game_sessions',
            ...(sessionId ? { filter: `id=eq.${sessionId}` } : {}),
          },
          () => void refresh(),
        )
        .subscribe((status) => {
          if (cancelled) return;
          if (status === 'SUBSCRIBED') setRealtime('subscribed');
          else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setRealtime('error');
          else setRealtime('connecting');
        });

      if (cancelled) {
        void client.removeChannel(channel);
        return;
      }
    })();

    return () => {
      cancelled = true;
      if (client) {
        void client.removeAllChannels();
        client.realtime.disconnect();
      }
    };
  }, [pin, refresh, sessionId]);

  return { state, error, loading, realtime, refresh };
}
