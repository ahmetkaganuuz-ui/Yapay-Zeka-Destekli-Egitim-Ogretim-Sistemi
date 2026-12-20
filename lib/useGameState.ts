'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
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
 * Sekme gizliyken yoklama durur; Realtime olayları 200 ms'de bir demetlenir.
 */
export function useGameState(pin: string, options: Options = {}) {
  const { playerId, hostToken, pollMs } = options;
  const [state, setState] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [realtime, setRealtime] = useState<RealtimeStatus>('connecting');
  const [serverOffset, setServerOffset] = useState(0);
  const [online, setOnline] = useState(true);
  const mounted = useRef(true);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  const pending = useRef(false);
  const lastPayload = useRef<string | null>(null);
  // Kuyrukta bekleyen yenileme en güncel parametrelerle (playerId/hostToken) çalışsın.
  const refreshRef = useRef<() => Promise<void>>(async () => {});

  const refresh = useCallback(async () => {
    // Aynı anda birden fazla istek gitmesin; sonuç gelince sıradaki çalışır.
    if (inFlight.current) {
      pending.current = true;
      return;
    }
    inFlight.current = true;
    try {
      const params = new URLSearchParams();
      if (playerId) params.set('playerId', playerId);
      if (hostToken) params.set('hostToken', hostToken);
      const response = await fetch(`/api/games/${pin}?${params.toString()}`, { cache: 'no-store' });
      const payload = await response.json();
      if (!mounted.current) return;
      if (!response.ok) {
        lastPayload.current = null;
        setError(payload?.error ?? 'Oyun bulunamadı.');
      } else {
        // Sunucu saati ile cihaz saati arasındaki farkı her yanıtta güncelle.
        const serverNow = Number(payload?.session?.serverNow);
        if (Number.isFinite(serverNow) && serverNow > 0) {
          setServerOffset(serverNow - Date.now());
        }
        // Veri değişmediyse aynı referansı koru: sayfa ve 3D sahne boşuna yeniden çizilmez.
        const serialized = JSON.stringify(payload);
        if (serialized !== lastPayload.current) {
          lastPayload.current = serialized;
          setState(payload as GameState);
        }
        setError(null);
      }
    } catch {
      if (mounted.current) setError('Sunucuya ulaşılamadı.');
    } finally {
      inFlight.current = false;
      if (mounted.current) setLoading(false);
      if (pending.current) {
        pending.current = false;
        void refreshRef.current();
      }
    }
  }, [pin, playerId, hostToken]);

  refreshRef.current = refresh;

  // Realtime olaylarını demetle: çok oyuncu aynı anda cevap verince tek istek gider.
  // Rastgele gecikme, aynı anda gelen onlarca istemcinin sunucuya yığılmasını önler.
  // Ev sahibi ekranı hızlı güncellenir; oyuncuların yenilemesi 1,5 sn'ye yayılır.
  const scheduleRefresh = useCallback(() => {
    if (refreshTimer.current) return;
    const spread = hostToken ? 150 : 1200;
    refreshTimer.current = setTimeout(() => {
      refreshTimer.current = null;
      void refresh();
    }, 300 + Math.floor(Math.random() * spread));
  }, [refresh, hostToken]);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => {
      mounted.current = false;
      if (refreshTimer.current) {
        clearTimeout(refreshTimer.current);
        refreshTimer.current = null;
      }
    };
  }, [refresh]);

  // Realtime yedeklemesi. Realtime bağlıyken değişiklikler anında gelir; yoklama
  // yalnızca güvenlik ağıdır ve seyrek yapılır (kalabalıkta sunucu yükü azalır).
  // Realtime yoksa soru süresi kaçmasın diye sık yoklanır.
  const interval = pollMs ?? (realtime === 'subscribed' ? 5000 : 1500);
  // Oyun bittikten sonra durum değişmez; boşuna yoklama yapılmaz.
  const finished = state?.session.status === 'finished';
  useEffect(() => {
    if (finished) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (!timer) timer = setInterval(() => void refresh(), interval);
    };
    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        void refresh();
        start();
      }
    };
    if (typeof document === 'undefined' || !document.hidden) start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refresh, interval, finished]);

  // Ağ kopunca şikâyet etme, dönünce hemen tazele.
  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      void refreshRef.current();
    };
    const onOffline = () => setOnline(false);
    setOnline(typeof navigator === 'undefined' ? true : navigator.onLine !== false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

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

      // Supabase istemcisi yalnızca gerektiğinde indirilir; ilk sayfa yükü hafif kalır.
      const { createClient } = await import('@supabase/supabase-js');
      if (cancelled) return;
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
          () => scheduleRefresh(),
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'game_sessions',
            ...(sessionId ? { filter: `id=eq.${sessionId}` } : {}),
          },
          () => scheduleRefresh(),
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'game_chat', ...sessionFilter },
          () => scheduleRefresh(),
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
  }, [pin, scheduleRefresh, sessionId]);

  return { state, error, loading, realtime, online, serverOffset, refresh };
}
