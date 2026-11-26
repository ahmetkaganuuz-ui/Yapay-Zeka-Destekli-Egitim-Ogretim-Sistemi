'use client';

import { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import type { ReactNode } from 'react';

interface SceneCanvasProps {
  children: ReactNode;
  cameraPosition?: [number, number, number];
  className?: string;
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
}: SceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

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
    <div ref={containerRef} className={className}>
      <Canvas
        camera={{ position: cameraPosition, fov: 48 }}
        dpr={[1, 1.8]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#070b1d']} />
        <fog attach="fog" args={['#070b1d', 12, 34]} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[6, 10, 6]} intensity={1.6} color="#ffffff" />
        <pointLight position={[-6, 4, -4]} intensity={40} color="#ff2d92" distance={20} />
        <pointLight position={[6, 3, 4]} intensity={30} color="#2de2ff" distance={20} />
        {children}
      </Canvas>
    </div>
  );
}
