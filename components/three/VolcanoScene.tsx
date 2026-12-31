'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import type { Mesh } from 'three';
import { SkinCharacter } from './SkinCharacter';
import { SceneCanvas } from './SceneCanvas';
import { lavaTexture, rockTexture } from '@/lib/textures';
import { PLAY } from '@/lib/gameplay';
import { useFpsMode } from '@/lib/graphics';
import type { PublicPlayer } from '@/lib/types';

const STEPS = PLAY.summitSteps;
const CONE_HEIGHT = 9;
const CONE_RADIUS = 5.2;

/** Volkanın yüksekliğine göre konik yüzey yarıçapı. */
function coneRadiusAt(y: number): number {
  const ratio = Math.max(0, Math.min(1, y / CONE_HEIGHT));
  return CONE_RADIUS * (1 - ratio * 0.88) + 0.25;
}

/** Basamak -> volkan yüzeyindeki konum (sarmal patika). */
function pathPosition(index: number): [number, number, number] {
  const y = 0.35 + (index / STEPS) * (CONE_HEIGHT * 0.82);
  const angle = index * 0.58;
  const radius = coneRadiusAt(y) + 0.45;
  return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
}

/** Patlamada yükselen kor parçacıkları. */
function LavaGlow() {
  const ember = useRef<Mesh>(null);
  useFrame((state) => {
    if (!ember.current) return;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 2.4) * 0.08;
    ember.current.scale.setScalar(pulse);
  });
  return (
    <mesh ref={ember} position={[0, CONE_HEIGHT * 0.86, 0]}>
      <sphereGeometry args={[0.55, 16, 16]} />
      <meshStandardMaterial color="#ff5a1f" emissive="#ff5a1f" emissiveIntensity={1.6} />
    </mesh>
  );
}

/** Yavaşça yükselen lav gölü: oyun boyunca volkanın eteğine doğru tırmanır. */
function RisingLava({ speed = 0.045, maxY = 2.4 }: { speed?: number; maxY?: number }) {
  const lavaRef = useRef<Mesh>(null);
  const lava = useMemo(() => lavaTexture('#3a0d05', '#ff7a18', 3), []);
  useFrame((state) => {
    if (!lavaRef.current) return;
    // Yavaşça yükselir: saniyede ~0,045 birim, en fazla maxY'ye ulaşır.
    lavaRef.current.position.y = Math.min(maxY, -0.05 + state.clock.elapsedTime * speed);
  });
  return (
    <mesh ref={lavaRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
      <circleGeometry args={[9, 48]} />
      <meshStandardMaterial
        map={lava ?? undefined}
        color={lava ? '#ffffff' : '#3a0d05'}
        emissive="#ff5a1f"
        emissiveIntensity={0.45}
        roughness={0.6}
      />
    </mesh>
  );
}

/**
 * Mod 5 — 3D Volkan Kaçışı.
 * Doğru cevaplarla volkanın sarmal patikasında yukarı tırmanılır; lavlar yavaşça
 * yükselir, oyun ancak herkes bitirince sona erer.
 */
export function VolcanoScene({ players }: { players: PublicPlayer[] }) {
  const sorted = [...players].sort((a, b) => b.progress - a.progress);
  const rock = useMemo(() => rockTexture('#2a1a18', '#ff7a18', 3), []);
  const fps = useFpsMode();

  return (
    <SceneCanvas
      cameraPosition={[10.5, 7.5, 12]}
      firstPerson={{ spawn: [7.5, 2.6, 7.5], lookAt: [0, 4.2, 0] }}
      className="h-[300px] w-full sm:h-[380px]"
    >
      {/* Yavaşça yükselen lav gölü */}
      <RisingLava />

      {/* Volkan konisi */}
      <mesh position={[0, CONE_HEIGHT / 2 - 0.3, 0]}>
        <coneGeometry args={[CONE_RADIUS, CONE_HEIGHT, 28]} />
        <meshStandardMaterial
          map={rock ?? undefined}
          color={rock ? '#ffffff' : '#2a1a18'}
          roughness={0.9}
          metalness={0.1}
        />
      </mesh>

      {/* Sarmal patika basamakları */}
      {Array.from({ length: STEPS }, (_, i) => {
        const [x, y, z] = pathPosition(i);
        const nearTop = i >= STEPS - 5;
        return (
          <mesh key={i} position={[x, y, z]}>
            <boxGeometry args={[0.95, 0.12, 0.75]} />
            <meshStandardMaterial
              color={nearTop ? '#ffb020' : i >= STEPS / 2 ? '#ff7a18' : '#5a3a30'}
              emissive={nearTop ? '#ffb020' : '#000000'}
              emissiveIntensity={nearTop ? 0.6 : 0}
              roughness={0.7}
            />
          </mesh>
        );
      })}

      <LavaGlow />
      {!fps && (
        <>
          <Sparkles count={46} scale={[10, 11, 10]} position={[0, 4.5, 0]} size={3} speed={0.9} color="#ff7a18" />
          <Sparkles count={20} scale={[8, 8, 8]} position={[0, 6, 0]} size={2.5} speed={0.6} color="#ffb020" />
        </>
      )}

      {/* Karakterler */}
      {sorted.map((player, i) => {
        const step = Math.min(STEPS, Math.max(0, Math.round(player.step ?? player.progress * STEPS)));
        const [x, y, z] = pathPosition(step);
        const angle = step * 0.58;
        const offset = ((i % 3) - 1) * 0.22;
        return (
          <group key={player.id}>
            <SkinCharacter
              skin={player.selectedSkin}
              position={[x + offset, y + 0.12, z - offset * 0.5]}
              scale={0.6}
              phase={i * 0.7}
            />
            {i < (fps ? 12 : 24) && (
              <Html center distanceFactor={15} position={[x, y + 0.95, z]}>
                <div className="whitespace-nowrap rounded-full bg-space-900/80 px-2 py-0.5 text-[10px] font-semibold text-orange-300">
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
