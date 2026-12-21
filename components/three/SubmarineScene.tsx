'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import type { Group } from 'three';
import { SkinCharacter } from './SkinCharacter';
import { SceneCanvas } from './SceneCanvas';
import { panelTexture, waveTexture } from '@/lib/textures';
import { useFpsMode } from '@/lib/graphics';
import type { PublicPlayer } from '@/lib/types';

const TOP_Y = 2.2;
const DEPTH = 6.4;

function playerColor(skin: string): string {
  const map: Record<string, string> = {
    astro: '#2de2ff',
    roxy: '#ff2d92',
    leo: '#ffb020',
    byte: '#a3ff12',
    nina: '#9b6bff',
    tako: '#ff6b6b',
    pixel: '#3ddc84',
    nova: '#f5f7ff',
  };
  return map[skin] ?? '#2de2ff';
}

/** Yüzen balonlar. */
function Bubbles({ x }: { x: number }) {
  const group = useRef<Group>(null);
  useFrame((state) => {
    if (!group.current) return;
    group.current.position.y = ((state.clock.elapsedTime * 0.9) % 1) * 0.6;
  });
  return (
    <group ref={group} position={[x, -0.2, 0.6]}>
      {[0, 0.35, 0.7].map((o, i) => (
        <mesh key={i} position={[o - 0.3, i * 0.4, 0]}>
          <sphereGeometry args={[0.07 + i * 0.015, 10, 10]} />
          <meshStandardMaterial color="#9ff3ff" transparent opacity={0.55} roughness={0.1} metalness={0.2} />
        </mesh>
      ))}
    </group>
  );
}

/** Takip eden mini denizaltı: cam kubbe içinde karakter. */
function Submarine({
  color,
  x,
  progress,
  skin,
  index,
}: {
  color: string;
  x: number;
  progress: number;
  skin: string;
  index: number;
}) {
  const group = useRef<Group>(null);
  const targetY = TOP_Y - progress * DEPTH;

  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.position.y += (targetY - group.current.position.y) * Math.min(1, delta * 6);
    group.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.6 + index) * 0.05;
  });

  return (
    <group ref={group} position={[x, TOP_Y, 0]}>
      {/* Gövde */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.55, 0]}>
        <capsuleGeometry args={[0.3, 0.55, 8, 16]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
      </mesh>
      {/* Pervane */}
      <mesh position={[0, -1.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.18, 0.3, 10]} />
        <meshStandardMaterial color="#ffb020" emissive="#ffb020" emissiveIntensity={0.8} />
      </mesh>
      {/* Cam kubbe ve karakter */}
      <mesh position={[0, 0.15, 0]}>
        <sphereGeometry args={[0.46, 20, 20]} />
        <meshStandardMaterial color="#9ff3ff" transparent opacity={0.28} roughness={0.05} metalness={0.1} />
      </mesh>
      <SkinCharacter skin={skin} position={[0, -0.28, 0]} scale={0.42} phase={index * 0.8} />
      {/* Işık */}
      <mesh position={[0, -1.0, 0]}>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshStandardMaterial color="#fff6b0" emissive="#fff6b0" emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

/**
 * Mod 6 — 3D Denizaltı Dalışı.
 * Doğru cevaplar denizaltıyı derinliğe indirir; en derine inen oyuncu kazanır.
 */
export function SubmarineScene({ players }: { players: PublicPlayer[] }) {
  const laneWidth = 1.6;
  const totalWidth = Math.max(4, players.length * laneWidth);
  const sea = useMemo(() => waveTexture('#06203a', '#2de2ff', 6), []);
  const floor = useMemo(() => panelTexture('#0a2a3a', '#1f6b6b', 3), []);
  const fps = useFpsMode();

  return (
    <SceneCanvas
      cameraPosition={[0, 2.6, 11]}
      firstPerson={{ spawn: [0, 0.6, 8], lookAt: [0, -1.5, -2] }}
      className="h-[300px] w-full sm:h-[380px]"
    >
      {/* Su yüzeyi */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, TOP_Y + 1.4, 0]}>
        <planeGeometry args={[30, 24]} />
        <meshStandardMaterial
          map={sea ?? undefined}
          color={sea ? '#ffffff' : '#06203a'}
          transparent
          opacity={0.45}
          roughness={0.2}
          metalness={0.3}
        />
      </mesh>

      {/* Deniz tabanı */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.6, 0]}>
        <planeGeometry args={[30, 24]} />
        <meshStandardMaterial
          map={floor ?? undefined}
          color={floor ? '#ffffff' : '#0a2a3a'}
          roughness={0.9}
        />
      </mesh>

      {/* Deniz yosunları */}
      {[-5, -3.4, 3.4, 5].map((x, i) => (
        <mesh key={i} position={[x, -3.6, -2 - (i % 2) * 2]} rotation={[0, 0, 0.15 * (i % 2 ? 1 : -1)]}>
          <cylinderGeometry args={[0.1, 0.16, 1.8, 8]} />
          <meshStandardMaterial color="#1f9b6b" emissive="#1f9b6b" emissiveIntensity={0.2} roughness={0.7} />
        </mesh>
      ))}

      {/* İniş çizgileri */}
      {Array.from({ length: players.length + 1 }, (_, i) => {
        const x = (i - players.length / 2) * laneWidth;
        return (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, TOP_Y + 1.38, 0]}>
            <planeGeometry args={[0.05, 14]} />
            <meshBasicMaterial color="#2de2ff" transparent opacity={0.25} />
          </mesh>
        );
      })}

      {players.map((player, i) => {
        const lane = (i - (players.length - 1) / 2) * laneWidth;
        return (
          <group key={player.id}>
            <Submarine
              color={playerColor(player.selectedSkin)}
              x={lane}
              progress={player.progress}
              skin={player.selectedSkin}
              index={i}
            />
            <Bubbles x={lane} />
            {i < (fps ? 12 : 24) && (
              <Html
                center
                distanceFactor={16}
                position={[lane, TOP_Y - player.progress * DEPTH + 0.95, 0]}
              >
                <div className="whitespace-nowrap rounded-full bg-space-900/80 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                  {player.nickname}
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {!fps && (
        <>
          <Sparkles count={60} scale={[totalWidth + 4, 7, 10]} position={[0, -1.5, 0]} size={2.4} speed={1.2} color="#9ff3ff" opacity={0.6} />
          <Sparkles count={26} scale={[totalWidth + 2, 6, 8]} position={[0, 0.5, 0]} size={2} speed={0.7} color="#2de2ff" opacity={0.5} />
        </>
      )}
    </SceneCanvas>
  );
}
