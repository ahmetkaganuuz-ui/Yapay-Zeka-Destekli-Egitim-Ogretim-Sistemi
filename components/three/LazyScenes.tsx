'use client';

import dynamic from 'next/dynamic';

/**
 * three.js içeren sahneler ayrı pakette yüklenir; sayfanın ilk açılışı hafifler.
 * Sahneler yalnızca tarayıcıda çizilir (SSR yok).
 */
function ScenePlaceholder() {
  return (
    <div className="flex h-[300px] w-full items-center justify-center text-xs text-white/45 sm:h-[380px]">
      3D sahne yükleniyor…
    </div>
  );
}

export const GameScene = dynamic(
  () => import('@/components/three/GameScene').then((mod) => mod.GameScene),
  { ssr: false, loading: ScenePlaceholder },
);

export const DemoPlaygroundScene = dynamic(
  () => import('@/components/three/DemoPlaygroundScene').then((mod) => mod.DemoPlaygroundScene),
  { ssr: false, loading: () => <div className="h-[320px] w-full sm:h-[400px]" /> },
);
