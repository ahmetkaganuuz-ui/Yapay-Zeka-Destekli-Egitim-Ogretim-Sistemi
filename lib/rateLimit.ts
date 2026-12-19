import type { NextRequest } from 'next/server';

/**
 * Basit bellek içi hız sınırı (sabit pencere).
 * Sunucusuz ortamda her örnek kendi sayacını tutar; yine de tek örnekten gelen
 * kötüye kullanımı ve kazara istek fırtınalarını engeller.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5000;

export interface RateResult {
  ok: boolean;
  retryAfterSec: number;
}

export function checkRateLimit(key: string, limit: number, windowMs: number): RateResult {
  const now = Date.now();
  if (buckets.size > MAX_BUCKETS) {
    for (const [item, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(item);
    }
    if (buckets.size > MAX_BUCKETS) buckets.clear();
  }
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  if (existing.count >= limit) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }
  existing.count += 1;
  return { ok: true, retryAfterSec: 0 };
}

/** İstemci IP'si (Vercel/proxy başlıkları dahil). */
export function clientKey(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  return ip || 'unknown';
}
