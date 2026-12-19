'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import type { ReactNode } from 'react';
import { FirstPersonRig, type FirstPersonView } from './FirstPersonRig';
import { useFpsMode } from '@/lib/graphics';

/** Canvas yeniden çizilse de aynı nesne kullanılsın diye modül düzeyinde sabit. */
const GL_OPTIONS = { antialias: true, powerPreference: 'high-performance' as const };
/** Hafif mod: kenar yumuşatma kapalı (zayıf cihazlarda daha akıcı). */
const GL_OPTIONS_LITE = { antialias: false, powerPreference: 'low-power' as const };

interface SceneCanvasProps {
  children: ReactNode;
  cameraPosition?: [number, number, number];
  className?: string;
  /** Verilirse sahne 1. şahıs bakış + WASD ile gezilir. */
  firstPerson?: FirstPersonView;
}

/** Fare kilidi açıkken gösterilen ipucu. */
function LookHint() {
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const update = () => setLocked(Boolean(document.pointerLockElement));
    document.addEventListener('pointerlockchange', update);
    update();
    return () => document.removeEventListener('pointerlockchange', update);
  }, [setLocked]);

  if (locked) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
      <span className="rounded-full bg-space-900/85 px-3 py-1 text-[11px] font-semibold text-white/80">
        🖱️ Sahneye tıkla → 1. şahıs bakış · WASD yürü · Shift koş · ESC çık
      </span>
    </div>
  );
}

/**
 * R3F, konteynerini ilk anda 0x0 ölçerse renderer'ı hiç başlatmıyor ve canvas
 * 300x150 varsayılanında kalıyor. Konteynerimizin gerçek ölçüsünü kendimiz
 * izleyip R3F'nin ölçümünü pencere resize olayı ile tazeliyoruz.
 */
export function SceneCanvas({
  children,
  cameraPosition = [0, 4, 9],
  className = 'h-[360px] w-full',
  firstPerson,
}: SceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fps = useFpsMode();
  const glOptions = useMemo(() => (fps ? GL_OPTIONS_LITE : GL_OPTIONS), [fps]);

  useEffect(() => {
    const nudge = () => window.dispatchEvent(new Event('resize'));

    const frame = requestAnimationFrame(nudge);
    const timers = [setTimeout(nudge, 120), setTimeout(nudge, 400)];

    const element = containerRef.current;
    let observer: ResizeObserver | undefined;
    if (element && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => nudge());
      observer.observe(element);
    }

    return () => {
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      observer?.disconnect();
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <Canvas
        camera={firstPerson ? { fov: 70 } : { position: cameraPosition, fov: 48 }}
        dpr={fps ? [0.5, 0.85] : [1, 1.25]}
        gl={glOptions}
      >
        <color attach="background" args={['#070b1d']} />
        <fog attach="fog" args={['#070b1d', 12, 34]} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[6, 10, 6]} intensity={1.6} color="#ffffff" />
        <pointLight position={[-6, 4, -4]} intensity={40} color="#ff2d92" distance={20} />
        <pointLight position={[6, 3, 4]} intensity={30} color="#2de2ff" distance={20} />
        {firstPerson ? <FirstPersonRig spawn={firstPerson.spawn} lookAt={firstPerson.lookAt} /> : null}
        {children}
      </Canvas>
      {firstPerson ? <LookHint /> : null}
    </div>
  );
}
