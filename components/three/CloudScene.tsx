'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { Group } from 'three';
import { SkinCharacter } from './SkinCharacter';
import { SceneCanvas } from './SceneCanvas';
import { cloudSkyTexture } from '@/lib/textures';
import { PLAY } from '@/lib/gameplay';
import { useFpsMode } from '@/lib/graphics';
import type { PublicPlayer } from '@/lib/types';

const STEPS = PLAY.summitSteps;
const HEIGHT = 8.5;

/** Bulut adasının rastgele olmayan, sabit sarmal konumu. */
function cloudPlatform(index: number): [number, number, number] {
  const angle = index * 0.55;
  const y = 0.3 + (index / STEPS) * HEIGHT;
  const radius = 2.7 - (index / STEPS) * 0.8;
  return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
}

/** Yumuşak bulut: birkaç küreden oluşan küme. */
function CloudPuff({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh>
        <sphereGeometry args={[0.62, 14, 14]} />
        <meshStandardMaterial color="#ffffff" roughness={0.95} />
      </mesh>
      <mesh position={[0.45, -0.08, 0.1]}>
        <sphereGeometry args={[0.42, 12, 12]} />
        <meshStandardMaterial color="#e6efff" roughness={0.95} />
      </mesh>
      <mesh position={[-0.45, -0.1, -0.05]}>
        <sphereGeometry args={[0.4, 12, 12]} />
        <meshStandardMaterial color="#f2f7ff" roughness={0.95} />
      </mesh>
    </group>
  );
}

/** Yukarıda süzülen yıldız hedef. */
function GoalStar() {
  const star = useRef<Group>(null);
  useFrame((state, delta) => {
    if (!star.current) return;
    star.current.rotation.y += delta * 0.9;
    star.current.position.y = HEIGHT + 1.7 + Math.sin(state.clock.elapsedTime * 2) * 0.12;
  });
  return (
    <group ref={star} position={[0, HEIGHT + 1.7, 0]}>
      <mesh>
        <octahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color="#ffd24a" emissive="#ffb020" emissiveIntensity={1.1} roughness={0.2} metalness={0.4} />
      </mesh>
    </group>
  );
}

/**
 * Mod 8 — 3D Bulut Koşusu.
 * Doğru cevaplar karakteri bulut basamaklarında gökyüzüne taşır.
 */
export function CloudScene({ players }: { players: PublicPlayer[] }) {
  const sorted = [...players].sort((a, b) => b.progress - a.progress);
  const sky = useMemo(() => cloudSkyTexture(), []);
  const fps = useFpsMode();

  return (
    <SceneCanvas
      cameraPosition={[9, 6.5, 11.5]}
      firstPerson={{ spawn: [5.4, 2.4, 6.6], lookAt: [0, 3.6, 0] }}
      className="h-[300px] w-full sm:h-[380px]"
    >
      {sky && (
        <mesh>
          <sphereGeometry args={[42, 16, 16]} />
          <meshBasicMaterial map={sky} side={THREE.BackSide} fog={false} />
        </mesh>
      )}

      {/* Güneş */}
      <mesh position={[-7, 9, -12]}>
        <sphereGeometry args={[1.5, 20, 20]} />
        <meshBasicMaterial color="#ffd24a" />
      </mesh>

      {/* Başlangıç bulutu */}
      <CloudPuff position={[0, -0.25, 0]} scale={2} />

      {/* Bulut basamakları */}
      {Array.from({ length: STEPS }, (_, i) => {
        const [x, y, z] = cloudPlatform(i);
        const top = i >= STEPS - 4;
        return (
          <group key={i} position={[x, y, z]}>
            <mesh>
              <cylinderGeometry args={[0.5, 0.42, 0.16, 12]} />
              <meshStandardMaterial
                color={top ? '#ffd24a' : '#ffffff'}
                emissive={top ? '#ffb020' : '#9fc7ff'}
                emissiveIntensity={top ? 0.5 : 0.18}
                roughness={0.9}
              />
            </mesh>
          </group>
        );
      })}

      {/* Arka plan bulutları */}
      {[[-5.5, 4, -7, 2.4], [5.5, 5.5, -8, 2.8], [0, 7.5, -10, 3.2]].map(([x, y, z, s], i) => (
        <CloudPuff key={i} position={[x, y, z]} scale={s} />
      ))}

      <GoalStar />

      {!fps && (
        <>
          <Sparkles count={44} scale={[10, 11, 10]} position={[0, 4.5, 0]} size={2.4} speed={0.5} color="#ffffff" opacity={0.7} />
          <Sparkles count={18} scale={[8, 9, 8]} position={[0, 5, 0]} size={2.2} speed={0.4} color="#ffd24a" opacity={0.6} />
        </>
      )}

      {sorted.map((player, i) => {
        const step = Math.min(STEPS, Math.max(0, Math.round(player.step ?? player.progress * STEPS)));
        const [x, y, z] = cloudPlatform(Math.min(STEPS - 1, step));
        const offset = ((i % 3) - 1) * 0.2;
        return (
          <group key={player.id}>
            <SkinCharacter
              skin={player.selectedSkin}
              position={[x + offset, y + 0.14, z + offset * 0.5]}
              scale={0.6}
              phase={i * 0.7}
            />
            {i < (fps ? 12 : 24) && (
              <Html center distanceFactor={14} position={[x, y + 0.95, z]}>
                <div className="whitespace-nowrap rounded-full bg-space-900/80 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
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
