'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import type { Group } from 'three';
import { SkinCharacter } from './SkinCharacter';
import { SceneCanvas } from './SceneCanvas';
import { grassTexture, waveTexture } from '@/lib/textures';
import { useFpsMode } from '@/lib/graphics';
import type { PublicPlayer } from '@/lib/types';

const TRACK_LENGTH = 22;

/** Vaha: su birikintisi ve palmiyeler. */
function Oasis() {
  const palm = useRef<Group>(null);
  useFrame((state) => {
    if (!palm.current) return;
    palm.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.1) * 0.04;
  });
  return (
    <group position={[0, 0, -TRACK_LENGTH - 1.5]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[2.1, 32]} />
        <meshStandardMaterial color="#2de2ff" emissive="#2de2ff" emissiveIntensity={0.35} roughness={0.15} metalness={0.4} />
      </mesh>
      {[-1.4, 1.5].map((x, i) => (
        <group key={i} position={[x, 0, -0.4 - i * 0.5]}>
          <group ref={i === 0 ? palm : undefined}>
            <mesh position={[0, 1.1, 0]} rotation={[0, 0, x > 0 ? 0.14 : -0.14]}>
              <cylinderGeometry args={[0.1, 0.16, 2.2, 8]} />
              <meshStandardMaterial color="#8a5a2b" roughness={0.85} />
            </mesh>
            {[0, 1, 2, 3, 4].map((f) => {
              const a = (f / 5) * Math.PI * 2;
              return (
                <mesh key={f} position={[Math.cos(a) * 0.55, 2.2, Math.sin(a) * 0.55]} rotation={[0, -a, 0.5]}>
                  <coneGeometry args={[0.16, 1.05, 6]} />
                  <meshStandardMaterial color="#1f9b6b" roughness={0.7} />
                </mesh>
              );
            })}
          </group>
        </group>
      ))}
    </group>
  );
}

/** Yol boyunca progress'e göre ilerleyen karakter. */
function Traveler({
  skin,
  x,
  progress,
  index,
}: {
  skin: string;
  x: number;
  progress: number;
  index: number;
}) {
  const group = useRef<Group>(null);
  const targetZ = -progress * TRACK_LENGTH;

  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.position.z += (targetZ - group.current.position.z) * Math.min(1, delta * 6);
    group.current.position.y = 0.08 + Math.abs(Math.sin(state.clock.elapsedTime * 6 + index)) * 0.06;
  });

  return (
    <group ref={group} position={[x, 0.08, 0]}>
      <SkinCharacter skin={skin} position={[0, 0, 0]} scale={0.62} phase={index * 0.8} />
    </group>
  );
}

/**
 * Mod 9 — 3D Çöl Kervanı.
 * Doğru cevaplar kervanı kum tepelerinden vahaya doğru ilerletir.
 */
export function DesertScene({ players }: { players: PublicPlayer[] }) {
  const laneWidth = 1.45;
  const totalWidth = Math.max(4, players.length * laneWidth);
  const sand = useMemo(() => grassTexture('#c98b3a', '#e0a654', 4), []);
  const water = useMemo(() => waveTexture('#0d6b7a', '#2de2ff', 4), []);
  const fps = useFpsMode();

  return (
    <SceneCanvas
      cameraPosition={[0, 7.5, 11]}
      firstPerson={{ spawn: [0, 2.4, 7.5], lookAt: [0, 0.6, -10] }}
      className="h-[300px] w-full sm:h-[380px]"
    >
      {/* Çöl zemini */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, -TRACK_LENGTH / 2 + 3]}>
        <planeGeometry args={[46, 52]} />
        <meshStandardMaterial
          map={sand ?? undefined}
          color={sand ? '#ffffff' : '#c98b3a'}
          roughness={0.95}
        />
      </mesh>

      {/* Kum tepeleri */}
      {[
        [-8, -4, 3.6],
        [8.5, -9, 4.2],
        [-7, -16, 3.2],
        [7, -20, 3.4],
      ].map(([x, z, r], i) => (
        <mesh key={i} position={[x, -r * 0.55, z]} scale={[1.5, 0.6, 1]}>
          <sphereGeometry args={[r, 20, 16]} />
          <meshStandardMaterial color={i % 2 ? '#d49a45' : '#bd7f31'} roughness={0.95} />
        </mesh>
      ))}

      {/* Vaha gölü */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -TRACK_LENGTH - 1.5]}>
        <planeGeometry args={[5.5, 4.5]} />
        <meshStandardMaterial
          map={water ?? undefined}
          color={water ? '#ffffff' : '#0d6b7a'}
          roughness={0.2}
          metalness={0.3}
          transparent
          opacity={0.9}
        />
      </mesh>
      <Oasis />

      {/* Patika çizgileri */}
      {Array.from({ length: players.length + 1 }, (_, i) => {
        const x = (i - players.length / 2) * laneWidth;
        return (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, -TRACK_LENGTH / 2]}>
            <planeGeometry args={[0.05, TRACK_LENGTH + 2]} />
            <meshBasicMaterial color="#fff3c4" transparent opacity={0.22} />
          </mesh>
        );
      })}

      {/* Başlangıç / vaha çizgileri */}
      {[0.4, -TRACK_LENGTH].map((z, i) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, z]}>
          <planeGeometry args={[totalWidth + 2, 0.35]} />
          <meshBasicMaterial color={i === 0 ? '#a3ff12' : '#ffb020'} transparent opacity={0.55} />
        </mesh>
      ))}

      {/* Güneş */}
      <mesh position={[-9, 8, -24]}>
        <sphereGeometry args={[2, 20, 20]} />
        <meshBasicMaterial color="#ffd24a" />
      </mesh>

      {players.map((player, i) => {
        const lane = (i - (players.length - 1) / 2) * laneWidth;
        return (
          <group key={player.id}>
            <Traveler skin={player.selectedSkin} x={lane} progress={player.progress} index={i} />
            {i < (fps ? 12 : 24) && (
              <Html center distanceFactor={15} position={[lane, 1.35, -player.progress * TRACK_LENGTH]}>
                <div className="whitespace-nowrap rounded-full bg-space-900/80 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                  {player.nickname}
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {!fps && (
        <>
          <Sparkles count={46} scale={[totalWidth + 6, 4, 16]} position={[0, 1.6, -8]} size={2.2} speed={0.5} color="#ffe8a3" opacity={0.55} />
          <Sparkles count={18} scale={[totalWidth + 4, 3, 10]} position={[0, 2.2, -10]} size={2} speed={0.35} color="#ffb020" opacity={0.5} />
        </>
      )}
    </SceneCanvas>
  );
}
