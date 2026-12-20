'use client';

import { getSkin } from '@/lib/skins';

/** Karakteri 2D arayüzde gösterir: PNG karakterde görsel, diğerlerinde emoji. */
export function SkinIcon({
  skin,
  size = 32,
  className = '',
}: {
  skin: string;
  size?: number;
  className?: string;
}) {
  const def = getSkin(skin);
  if (def.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={def.image}
        alt={def.name}
        width={size}
        height={size}
        draggable={false}
        className={`inline-block shrink-0 object-contain ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className={`inline-block shrink-0 leading-none ${className}`}
      style={{ fontSize: size }}
      aria-hidden
    >
      {def.emoji}
    </span>
  );
}
