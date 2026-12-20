import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Oyuncu jetonu: yalnızca sunucunun bildiği hostToken ile imzalanır.
 * Aynı takma ad + gerçek adla gelen biri, jetonu yoksa mevcut oyuncunun
 * yerine geçemez. Veritabanı şeması değişmez; jeton istek üzerine hesaplanır.
 */
export function makePlayerToken(hostToken: string, sessionId: string, playerId: string): string {
  return createHmac('sha256', hostToken).update(`${sessionId}:${playerId}`).digest('hex');
}

export function verifyPlayerToken(
  hostToken: string,
  sessionId: string,
  playerId: string,
  token: unknown,
): boolean {
  if (typeof token !== 'string' || token.length !== 64) return false;
  const expected = makePlayerToken(hostToken, sessionId, playerId);
  try {
    return timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(token, 'utf8'));
  } catch {
    return false;
  }
}
