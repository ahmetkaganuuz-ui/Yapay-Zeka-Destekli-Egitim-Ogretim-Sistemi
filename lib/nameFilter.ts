/**
 * Uygunsuz takma ad / görünen ad filtresi.
 * Ortak kelime denetimini (lib/profanity) kullanır.
 */
import { containsProfanity } from '@/lib/profanity';

export function hasOffensiveName(raw: string): boolean {
  return containsProfanity(raw);
}

export function isNameAllowed(raw: string): boolean {
  return !containsProfanity(raw);
}
