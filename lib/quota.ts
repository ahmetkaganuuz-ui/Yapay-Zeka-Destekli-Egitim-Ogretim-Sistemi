import type { NextRequest } from 'next/server';

/**
 * Basit, bellek içi sabit pencereli AI kotası.
 *
 * Her istek hem istemci IP'sinde hem de (varsa) öğretmen e-postasında sayılır;
 * böylece e-posta alanını değiştirerek kota atlatılamaz. İki sayaçtan biri
 * dolduysa istek reddedilir ve hiçbir sayaç artırılmaz.
 *
 * Not: Süreç başına çalışır; sunucu yeniden başladığında sayaçlar sıfırlanır
 * ve çok örnekli (multi-instance) dağıtımda her örnek kendi sayacını tutar.
 */

const WINDOW_MS = 60 * 60 * 1000; // 1 saat
const MAX_KEYS = 5000;

interface QuotaBucket {
  count: number;
  resetAt: number;
}

const globalForQuota = globalThis as unknown as { __tubitakQuota?: Map<string, QuotaBucket> };

function store(): Map<string, QuotaBucket> {
  if (!globalForQuota.__tubitakQuota) globalForQuota.__tubitakQuota = new Map();
  return globalForQuota.__tubitakQuota;
}

function prune(now: number) {
  const map = store();
  for (const [key, bucket] of map) {
    if (bucket.resetAt <= now) map.delete(key);
  }
}

export interface QuotaDecision {
  ok: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Verilen kimliklerin tümü için kotayı tüketir. Kimliklerden birinin penceresi
 * dolmuşsa istek reddedilir ve sayaçların hiçbiri artırılmaz.
 */
export function consumeQuota(keys: string[], limit: number): QuotaDecision {
  const map = store();
  const now = Date.now();
  const effectiveLimit = Math.max(1, Math.round(limit));
  const uniqueKeys = [...new Set(keys)];

  let blockedUntil = 0;
  for (const key of uniqueKeys) {
    const bucket = map.get(key);
    if (bucket && bucket.resetAt > now && bucket.count >= effectiveLimit) {
      blockedUntil = Math.max(blockedUntil, bucket.resetAt);
    }
  }
  if (blockedUntil > now) {
    return {
      ok: false,
      limit: effectiveLimit,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((blockedUntil - now) / 1000)),
    };
  }

  if (map.size + uniqueKeys.length > MAX_KEYS) prune(now);

  let remaining = effectiveLimit - 1;
  for (const key of uniqueKeys) {
    const bucket = map.get(key);
    if (!bucket || bucket.resetAt <= now) {
      map.set(key, { count: 1, resetAt: now + WINDOW_MS });
    } else {
      bucket.count += 1;
      remaining = Math.min(remaining, effectiveLimit - bucket.count);
    }
  }

  return { ok: true, limit: effectiveLimit, remaining, retryAfterSeconds: 0 };
}

export function quotaLimitFromEnv(name: string, fallback: number): number {
  const raw = Number(process.env[name]);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : fallback;
}

function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip')?.trim() || 'bilinmeyen';
}

/**
 * Kota anahtarları: istemci IP'si her zaman, öğretmen e-postası (gönderildiyse)
 * ayrıca sayılır. İki anahtarın biri dolduğunda istek reddedilir.
 */
export function quotaIdentities(
  request: NextRequest,
  scope: string,
  email?: string | null,
): string[] {
  const keys = [`${scope}:ip:${clientIp(request)}`];
  const who = (email ?? '').trim().toLowerCase();
  if (who) keys.push(`${scope}:email:${who}`);
  return keys;
}
