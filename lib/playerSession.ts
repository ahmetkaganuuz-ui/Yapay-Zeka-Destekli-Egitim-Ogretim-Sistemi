'use client';

export interface StoredPlayer {
  playerId: string;
  nickname: string;
  skin: string;
  /** Oyuncu jetonu: aynı adla gelen başkası senin yerine geçemesin. */
  token?: string;
}

/**
 * Öğrenci oturumu: önce sekme belleğine (sessionStorage), sonra kalıcı depoya
 * (localStorage) yazılır. Sekme kapansa bile öğrenci geri dönebilir.
 */
export function saveStoredPlayer(pin: string, player: StoredPlayer): void {
  const raw = JSON.stringify(player);
  const key = `tubitak:player:${pin}`;
  try {
    window.sessionStorage.setItem(key, raw);
  } catch {
    // depolama kapalı olabilir
  }
  try {
    window.localStorage.setItem(key, raw);
  } catch {
    // depolama kapalı olabilir
  }
}

export function readStoredPlayer(pin: string): StoredPlayer | null {
  const key = `tubitak:player:${pin}`;
  for (const storage of [window.sessionStorage, window.localStorage]) {
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as StoredPlayer;
      if (parsed && typeof parsed.playerId === 'string' && parsed.playerId.length > 0) {
        return parsed;
      }
    } catch {
      // bozuk kayıt: sıradaki depoyu dene
    }
  }
  return null;
}
