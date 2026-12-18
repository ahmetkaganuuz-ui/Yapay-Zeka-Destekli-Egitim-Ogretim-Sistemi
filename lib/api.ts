import { NextResponse } from 'next/server';

/** Tüm API uç noktaları Freebuff / harici istemcilerden çağrılabilir. */
export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

export function json(
  data: unknown,
  status = 200,
  headers: Record<string, string> = {},
): NextResponse {
  return NextResponse.json(data, { status, headers: { ...CORS_HEADERS, ...headers } });
}

export function errorJson(
  message: string,
  status = 400,
  headers: Record<string, string> = {},
): NextResponse {
  return NextResponse.json({ error: message }, { status, headers: { ...CORS_HEADERS, ...headers } });
}

export function preflight(): NextResponse {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

/**
 * Veritabanı bağlantı havuzu geçici olarak doluysa (kalabalık oyunda çok sayıda
 * sunucusuz örnek aynı anda bağlanınca) isteği kısa bir bekleme ile tekrar dener.
 * Bu hata bağlantı alınırken, ilk sorguda oluşur; bu yüzden tekrar denemek güvenlidir.
 */
export function isDbBusyError(error: unknown): boolean {
  const message = String((error as { message?: string } | null)?.message ?? '');
  return /EMAXCONN|max client connections/i.test(message);
}

export async function withDbRetry<T>(work: () => Promise<T>, attempts = 5): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await work();
    } catch (error) {
      lastError = error;
      if (!isDbBusyError(error) || attempt === attempts - 1) throw error;
      await new Promise((resolve) =>
        setTimeout(resolve, 250 + attempt * 350 + Math.floor(Math.random() * 250)),
      );
    }
  }
  throw lastError;
}
