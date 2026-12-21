'use client';

import { useMemo } from 'react';
import { Html, Sparkles } from '@react-three/drei';
import { SkinCharacter } from './SkinCharacter';
import { SceneCanvas } from './SceneCanvas';
import { panelTexture, waveTexture } from '@/lib/textures';
import { PLAY } from '@/lib/gameplay';
import { useFpsMode } from '@/lib/graphics';
import type { PublicPlayer } from '@/lib/types';

const STEPS = PLAY.summitSteps;
const HEIGHT = 9;
const RADIUS = 2.9;

/** Buzul kulesi çevresinde sarmal buz basamakları. */
function iceStep(index: number): [number, number, number] {
  const angle = index * 0.6;
  const y = 0.2 + (index / STEPS) * HEIGHT;
  const radius = RADIUS - (index / STEPS) * 0.9;
  return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
}

/**
 * Mod 7 — 3D Buzul Tırmanışı.
 * Doğru cevaplar karakteri buz sütununda yukarı taşır; en yükseğe çıkan kazanır.
 */
export function IceScene({ players }: { players: PublicPlayer[] }) {
  const sorted = [...players].sort((a, b) => b.progress - a.progress);
  const ice = useMemo(() => panelTexture('#123a5c', '#9ff3ff', 2), []);
  const snow = useMemo(() => waveTexture('#e8f6ff', '#9ff3ff', 4), []);
  const fps = useFpsMode();

  return (
    <SceneCanvas
      cameraPosition={[9, 6.5, 11.5]}
      firstPerson={{ spawn: [5.5, 2.4, 6.8], lookAt: [0, 3.6, 0] }}
      className="h-[300px] w-full sm:h-[380px]"
    >
      {/* Karlı zemin */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[7.5, 48]} />
        <meshStandardMaterial
          map={snow ?? undefined}
          color={snow ? '#ffffff' : '#e8f6ff'}
          roughness={0.85}
        />
      </mesh>

      {/* Buzul sütunu */}
      <mesh position={[0, HEIGHT / 2, 0]}>
        <cylinderGeometry args={[1.1, 1.7, HEIGHT + 0.4, 6]} />
        <meshStandardMaterial
          map={ice ?? undefined}
          color={ice ? '#c9f4ff' : '#5bc8e8'}
          roughness={0.25}
          metalness={0.35}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Buz basamakları */}
      {Array.from({ length: STEPS }, (_, i) => {
        const [x, y, z] = iceStep(i);
        const top = i >= STEPS - 4;
        return (
          <mesh key={i} position={[x, y, z]} rotation={[0, -i * 0.6, 0]}>
            <boxGeometry args={[1.0, 0.16, 1.0]} />
            <meshStandardMaterial
              color={top ? '#ffffff' : '#8fe6ff'}
              emissive={top ? '#9ff3ff' : '#0b2a45'}
              emissiveIntensity={top ? 0.55 : 0.2}
              roughness={0.15}
              metalness={0.3}
            />
          </mesh>
        );
      })}

      {/* Zirve kristali */}
      <mesh position={[0, HEIGHT + 0.9, 0]}>
        <octahedronGeometry args={[0.55, 0]} />
        <meshStandardMaterial color="#2de2ff" emissive="#2de2ff" emissiveIntensity={0.9} roughness={0.15} metalness={0.4} />
      </mesh>

      {/* Buz sarkıtları */}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 5.6, 0.4, Math.sin(a) * 5.6]}>
            <coneGeometry args={[0.45, 1.4 + (i % 3) * 0.5, 6]} />
            <meshStandardMaterial color="#c9f4ff" roughness={0.2} metalness={0.3} />
          </mesh>
        );
      })}

      {!fps && (
        <>
          <Sparkles count={48} scale={[10, 11, 10]} position={[0, 4.5, 0]} size={2.6} speed={0.5} color="#ffffff" opacity={0.75} />
          <Sparkles count={20} scale={[8, 9, 8]} position={[0, 5, 0]} size={2.2} speed={0.35} color="#9ff3ff" opacity={0.6} />
        </>
      )}

      {sorted.map((player, i) => {
        const step = Math.min(STEPS, Math.max(0, Math.round(player.step ?? player.progress * STEPS)));
        const [x, y, z] = iceStep(Math.min(STEPS - 1, step));
        const offset = ((i % 3) - 1) * 0.22;
        return (
          <group key={player.id}>
            <SkinCharacter
              skin={player.selectedSkin}
              position={[x + offset, y + 0.14, z + offset * 0.6]}
              scale={0.6}
              phase={i * 0.7}
            />
            {i < (fps ? 12 : 24) && (
              <Html center distanceFactor={14} position={[x, y + 0.95, z]}>
                <div className="whitespace-nowrap rounded-full bg-space-900/80 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
                  {player.nickname}
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </SceneCanvas>
  );
}
