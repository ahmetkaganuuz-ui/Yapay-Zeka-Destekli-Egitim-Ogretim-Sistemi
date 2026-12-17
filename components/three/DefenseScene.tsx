'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import type { Mesh } from 'three';
import { SkinCharacter } from './SkinCharacter';
import { SceneCanvas } from './SceneCanvas';
import { grassTexture, panelTexture, waveTexture } from '@/lib/textures';
import { useFpsMode } from '@/lib/graphics';
import type { PublicPlayer } from '@/lib/types';

const MAX_BLOCKS = 12;

/** Adaların çevresinde dönen koruma halkası. */
function ShieldRing({ index }: { index: number }) {
  const ring = useRef<Mesh>(null);
  useFrame((state, delta) => {
    if (!ring.current) return;
    ring.current.rotation.z += delta * 0.5;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 1.8 + index) * 0.04;
    ring.current.scale.setScalar(pulse);
  });
  return (
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0]}>
      <ringGeometry args={[1.62, 1.78, 40]} />
      <meshBasicMaterial color="#2de2ff" transparent opacity={0.45} />
    </mesh>
  );
}

/**
 * Mod 3 — 3D Kale Savunması.
 * Her doğru cevap kaleye bir blok ekler; blok sayısı yalnızca doğru cevap
 * sayısı ve hıza bağlı puandan gelir.
 */
export function DefenseScene({ players }: { players: PublicPlayer[] }) {
  const columns = Math.min(4, Math.max(1, players.length));
  const spacingX = 3.2;
  const spacingZ = 3.4;
  const sea = useMemo(() => waveTexture('#0a1a3a', '#2de2ff', 8), []);
  const grass = useMemo(() => grassTexture(), []);
  const block = useMemo(() => panelTexture('#1d2a5c', '#2de2ff', 1), []);
  const fps = useFpsMode();

  return (
    <SceneCanvas
      cameraPosition={[0, 9, 12]}
      firstPerson={{ spawn: [0, 2.8, 9.5], lookAt: [0, 1.2, 0] }}
      className="h-[300px] w-full sm:h-[380px]"
    >
      {/* Ortak deniz */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial
          map={sea ?? undefined}
          color={sea ? '#ffffff' : '#0a1a3a'}
          roughness={0.45}
          metalness={0.5}
        />
      </mesh>

      {players.map((player, i) => {
        const col = i % columns;
        const row = Math.floor(i / columns);
        const x = (col - (columns - 1) / 2) * spacingX;
        const z = (row - 1) * spacingZ;
        const blocks = Math.max(1, Math.round(player.progress * MAX_BLOCKS));

        return (
          <group key={player.id} position={[x, 0, z]}>
            {/* Ada */}
            <mesh position={[0, -0.15, 0]}>
              <cylinderGeometry args={[1.4, 1.6, 0.4, 8]} />
              <meshStandardMaterial
                map={grass ?? undefined}
                color={grass ? '#ffffff' : '#123a2a'}
                roughness={0.85}
              />
            </mesh>
            <ShieldRing index={i} />

            {/* Savunma blokları */}
            {Array.from({ length: blocks }, (_, b) => (
              <mesh key={b} position={[0, 0.35 + b * 0.32, 0]} rotation={[0, b * 0.22, 0]}>
                <boxGeometry args={[1.0 - b * 0.03, 0.3, 1.0 - b * 0.03]} />
                <meshStandardMaterial
                  map={block ?? undefined}
                  color={block ? '#ffffff' : b >= MAX_BLOCKS - 2 ? '#ffb020' : '#2de2ff'}
                  emissive={b >= MAX_BLOCKS - 2 ? '#ffb020' : '#2de2ff'}
                  emissiveIntensity={0.25}
                  roughness={0.4}
                  metalness={0.35}
                />
              </mesh>
            ))}

            <SkinCharacter
              skin={player.selectedSkin}
              position={[1.35, 0.05, 0.9]}
              scale={0.6}
              phase={i * 0.8}
            />

            {i < (fps ? 12 : 24) && (
              <Html center distanceFactor={14} position={[0, 0.35 + blocks * 0.32 + 0.8, 0]}>
                <div className="whitespace-nowrap rounded-full bg-space-900/80 px-2 py-0.5 text-[10px] font-semibold text-neon-lime">
                  {player.nickname} · {blocks} blok
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {!fps && (
        <>
          <Sparkles count={54} scale={[14, 6, 14]} size={2.5} speed={0.6} color="#a3ff12" />
          <Sparkles count={24} scale={[12, 5, 12]} size={2} speed={0.4} color="#2de2ff" opacity={0.6} />
        </>
      )}
    </SceneCanvas>
  );
}
