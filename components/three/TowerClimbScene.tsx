'use client';

import { Html, Sparkles } from '@react-three/drei';
import { SkinCharacter } from './SkinCharacter';
import { SceneCanvas } from './SceneCanvas';
import { PLAY } from '@/lib/gameplay';
import type { PublicPlayer } from '@/lib/types';

const STEPS = PLAY.summitSteps;
const RADIUS = 2.6;
const STEP_HEIGHT = 8 / STEPS;

function stepPosition(index: number): [number, number, number] {
  const angle = index * 0.62;
  return [Math.cos(angle) * RADIUS, index * STEP_HEIGHT, Math.sin(angle) * RADIUS];
}

/**
 * Mod 1 — 3D Kule Tırmanışı.
 * Karakterin basamağı yalnızca doğru cevap + hız ile belirlenen puana bağlıdır.
 */
export function TowerClimbScene({ players }: { players: PublicPlayer[] }) {
  const sorted = [...players].sort((a, b) => b.progress - a.progress);

  return (
    <SceneCanvas
      cameraPosition={[8.5, 6, 11]}
      firstPerson={{ spawn: [5.2, 2.4, 6.4], lookAt: [0, 3.2, 0] }}
      className="h-[300px] w-full sm:h-[380px]"
    >
      {/* Kule gövdesi */}
      <mesh position={[0, (STEPS * STEP_HEIGHT) / 2, 0]}>
        <cylinderGeometry args={[1.3, 1.8, STEPS * STEP_HEIGHT + 0.4, 12]} />
        <meshStandardMaterial color="#141d45" roughness={0.9} />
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
      <Sparkles count={45} scale={[9, 12, 9]} position={[0, 4.5, 0]} size={3} speed={0.6} color="#a3ff12" />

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
            <Html center distanceFactor={13} position={[x, y + 0.95, z]}>
              <div className="whitespace-nowrap rounded-full bg-space-900/80 px-2 py-0.5 text-[10px] font-semibold text-neon-cyan">
                {player.nickname}
              </div>
            </Html>
          </group>
        );
      })}
    </SceneCanvas>
  );
}
