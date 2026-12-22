import { packValues } from './extraKeys';
import { GROUP_A } from './groupA';
import { GROUP_B } from './groupB';
import { GROUP_C } from './groupC';
import { GROUP_D } from './groupD';
import { GROUP_E } from './groupE';
import { GROUP_F } from './groupF';
import { GROUP_G } from './groupG';
import type { Lang } from '../i18n';

const RAW: Record<string, string[]> = {
  ...GROUP_A,
  ...GROUP_B,
  ...GROUP_C,
  ...GROUP_D,
  ...GROUP_E,
  ...GROUP_F,
  ...GROUP_G,
};

/** Yeni diller için tamamlayıcı sözlükler (ayarlar, katılım, lobi). */
export const LOCALE_EXTRAS: Partial<Record<Lang, Record<string, string>>> = Object.fromEntries(
  Object.entries(RAW).map(([code, values]) => [code, packValues(values)]),
) as Partial<Record<Lang, Record<string, string>>>;
