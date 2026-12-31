'use client';

import { useEffect, useState } from 'react';

/**
 * Yörünge Altını: oyun kazanınca ve sürpriz kutulardan kazanılan para.
 * Karakterler altınla satın alınır. Veriler tarayıcıda saklanır.
 */

const GOLD_KEY = 'yorunge:gold';
const OWNED_KEY = 'yorunge:ownedSkins';
const AWARDS_KEY = 'yorunge:awards';
const GOLD_EVENT = 'yorunge:gold';
const STARTING_GOLD = 250;

function readNumber(raw: string | null, fallback: number): number {
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback;
}

function readList(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function readAwards(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(AWARDS_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function emit(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(GOLD_EVENT));
}

export function getGold(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(GOLD_KEY);
    if (raw === null) {
      window.localStorage.setItem(GOLD_KEY, String(STARTING_GOLD));
      return STARTING_GOLD;
    }
    return readNumber(raw, 0);
  } catch {
    return 0;
  }
}

export function setGold(amount: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GOLD_KEY, String(Math.max(0, Math.floor(amount))));
    emit();
  } catch {
    // depolama kapalı
  }
}

export function addGold(amount: number): number {
  const next = getGold() + Math.max(0, Math.floor(amount));
  setGold(next);
  return next;
}

/** Aynı anahtar için altın yalnızca bir kez eklenir (çift ödül olmasın). */
export function awardGoldOnce(key: string, amount: number): number {
  if (!key || amount <= 0) return 0;
  const awards = readAwards();
  if (awards[key]) return 0;
  awards[key] = amount;
  try {
    window.localStorage.setItem(AWARDS_KEY, JSON.stringify(awards));
  } catch {
    // depolama kapalı
  }
  addGold(amount);
  return amount;
}

export function getOwnedSkins(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    return readList(window.localStorage.getItem(OWNED_KEY));
  } catch {
    return [];
  }
}

export function isSkinOwned(skinId: string, price: number): boolean {
  if (price <= 0) return true;
  return getOwnedSkins().includes(skinId);
}

/** Karakteri altınla satın alır; altın yetmezse false döner. */
export function buySkin(skinId: string, price: number): boolean {
  if (price <= 0) return true;
  const owned = getOwnedSkins();
  if (owned.includes(skinId)) return true;
  if (getGold() < price) return false;
  setGold(getGold() - price);
  try {
    window.localStorage.setItem(OWNED_KEY, JSON.stringify([...owned, skinId]));
  } catch {
    // depolama kapalı
  }
  emit();
  return true;
}

/** Altın, sahip olunan karakterler ve ödül kayıtlarını siler. */
export function resetGold(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GOLD_KEY);
    window.localStorage.removeItem(OWNED_KEY);
    window.localStorage.removeItem(AWARDS_KEY);
  } catch {
    // depolama kapalı
  }
  emit();
}

/** Bileşenlerde canlı altın ve sahip olunan karakterleri izler. */
export function useGold(): { gold: number; owned: string[]; buy: (id: string, price: number) => boolean } {
  const [gold, setGoldState] = useState(0);
  const [owned, setOwned] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => {
      setGoldState(getGold());
      setOwned(getOwnedSkins());
    };
    sync();
    window.addEventListener(GOLD_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(GOLD_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return {
    gold,
    owned,
    buy: (id: string, price: number) => {
      const ok = buySkin(id, price);
      if (ok) {
        setGoldState(getGold());
        setOwned(getOwnedSkins());
      }
      return ok;
    },
  };
}
