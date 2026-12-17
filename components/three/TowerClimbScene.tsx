'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import type { Group } from 'three';
import { SkinCharacter } from './SkinCharacter';
import { SceneCanvas } from './SceneCanvas';
import { gridTexture, panelTexture } from '@/lib/textures';
import { PLAY } from '@/lib/gameplay';
import { useFpsMode } from '@/lib/graphics';
import type { PublicPlayer } from '@/lib/types';

const STEPS = PLAY.summitSteps;
const RADIUS = 2.6;
const STEP_HEIGHT = 8 / STEPS;

function stepPosition(index: number): [number, number, number] {
  const angle = index * 0.62;
  return [Math.cos(angle) * RADIUS, index * STEP_HEIGHT, Math.sin(angle) * RADIUS];
}

/** Zirvede dönen ışık halkası. */
function SummitHalo() {
  const ring = useRef<Group>(null);
  useFrame((state, delta) => {
    if (!ring.current) return;
    ring.current.rotation.y += delta * 0.7;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 2.2) * 0.06;
    ring.current.scale.setScalar(pulse);
  });
  return (
    <group ref={ring} position={[0, STEPS * STEP_HEIGHT + 0.25, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.9, 0.055, 10, 44]} />
        <meshStandardMaterial color="#ffb020" emissive="#ffb020" emissiveIntensity={1.3} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.9, 0.18, Math.sin(a) * 1.9]}>
            <sphereGeometry args={[0.1, 12, 12]} />
            <meshStandardMaterial color="#2de2ff" emissive="#2de2ff" emissiveIntensity={1.1} />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * Mod 1 — 3D Kule Tırmanışı.
 * Karakterin basamağı yalnızca doğru cevap + hız ile belirlenen puana bağlıdır.
 */
export function TowerClimbScene({ players }: { players: PublicPlayer[] }) {
  const sorted = [...players].sort((a, b) => b.progress - a.progress);
  const tower = useMemo(() => panelTexture('#141d45', '#2de2ff', 2), []);
  const ground = useMemo(() => gridTexture('#0b1230', '#a3ff12', 6), []);
  const fps = useFpsMode();

  return (
    <SceneCanvas
      cameraPosition={[8.5, 6, 11]}
      firstPerson={{ spawn: [5.2, 2.4, 6.4], lookAt: [0, 3.2, 0] }}
      className="h-[300px] w-full sm:h-[380px]"
    >
      {/* Zemin */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[7, 48]} />
        <meshStandardMaterial
          map={ground ?? undefined}
          color={ground ? '#ffffff' : '#0b1230'}
          roughness={0.85}
          metalness={0.2}
        />
      </mesh>

      {/* Kule gövdesi */}
      <mesh position={[0, (STEPS * STEP_HEIGHT) / 2, 0]}>
        <cylinderGeometry args={[1.3, 1.8, STEPS * STEP_HEIGHT + 0.4, 12]} />
        <meshStandardMaterial
          map={tower ?? undefined}
          color={tower ? '#ffffff' : '#141d45'}
          roughness={0.75}
          metalness={0.25}
        />
      </mesh>

      {/* Basamaklar */}
      {Array.from({ length: STEPS }, (_, i) => {
        const [x, y, z] = stepPosition(i);
        const nearSummit = i >= STEPS - 4;
        return (
          <mesh key={i} position={[x, y, z]} rotation={[0, -i * 0.62, 0]}>
            <boxGeometry args={[1.1, 0.14, 1.1]} />
            <meshStandardMaterial
              color={nearSummit ? '#ffb020' : i >= STEPS / 2 ? '#2de2ff' : '#1d2a5c'}
              emissive={nearSummit ? '#ffb020' : '#000000'}
              emissiveIntensity={nearSummit ? 0.45 : 0}
              roughness={0.5}
            />
          </mesh>
        );
      })}

      {/* Zirve bayrağı */}
      <mesh position={[0, STEPS * STEP_HEIGHT + 0.9, 0]}>
        <coneGeometry args={[0.35, 0.7, 4]} />
        <meshStandardMaterial color="#ff2d92" emissive="#ff2d92" emissiveIntensity={0.35} />
      </mesh>
      <SummitHalo />
      {!fps && (
        <>
          <Sparkles count={36} scale={[9, 12, 9]} position={[0, 4.5, 0]} size={3} speed={0.7} color="#a3ff12" />
          <Sparkles count={18} scale={[7, 10, 7]} position={[0, 5, 0]} size={2.5} speed={0.4} color="#ffb020" />
        </>
      )}

      {/* Karakterler */}
      {sorted.map((player, i) => {
        const step = Math.min(STEPS - 1, Math.max(0, Math.round(player.step ?? player.progress * (STEPS - 1))));
        const [x, y, z] = stepPosition(step);
        const angle = step * 0.62;
        const offset = ((i % 3) - 1) * 0.34;
        return (
          <group key={player.id}>
            <SkinCharacter
              skin={player.selectedSkin}
              position={[
                x + Math.cos(angle) * 0.55 + offset * 0.4,
                y + 0.1,
                z + Math.sin(angle) * 0.55 + offset,
              ]}
              scale={0.62}
              phase={i * 0.7}
            />
            {i < (fps ? 12 : 24) && (
              <Html center distanceFactor={13} position={[x, y + 0.95, z]}>
                <div className="whitespace-nowrap rounded-full bg-space-900/80 px-2 py-0.5 text-[10px] font-semibold text-neon-cyan">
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
