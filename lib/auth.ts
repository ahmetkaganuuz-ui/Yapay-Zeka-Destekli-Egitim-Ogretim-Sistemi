import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'tubitak_session';

const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 gün
const SECRET =
  process.env.AUTH_SECRET ??
  createHash('sha256')
    .update(`${process.env.DATABASE_URL ?? 'tubitak'}:tubitak-session`)
    .digest('hex');

/** Parola: scrypt$<salt>$<hash> biçiminde saklanır. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

/** Oturum çerezi: <accountId>.<son kullanma ms>.<hmac> */
export function signSession(accountId: string): string {
  const expires = Date.now() + SESSION_MAX_AGE * 1000;
  const payload = `${accountId}.${expires}`;
  const signature = createHmac('sha256', SECRET).update(payload).digest('hex');
  return `${payload}.${signature}`;
}

export function verifySession(token: string | undefined | null): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [accountId, expires, signature] = parts;
  const expected = createHmac('sha256', SECRET).update(`${accountId}.${expires}`).digest('hex');
  if (signature.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  if (Number(expires) < Date.now()) return null;
  return accountId;
}

function secureFlag(): string {
  return process.env.NODE_ENV === 'production' ? '; Secure' : '';
}

export function sessionCookie(token: string): string {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}${secureFlag()}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag()}`;
}

/** İstekteki oturum çerezinden hesap kimliğini okur. */
export function currentAccountId(): string | null {
  return verifySession(cookies().get(SESSION_COOKIE)?.value);
}
