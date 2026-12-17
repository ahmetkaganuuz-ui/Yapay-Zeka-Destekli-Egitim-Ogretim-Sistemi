'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { Group } from 'three';
import { SceneCanvas } from './SceneCanvas';
import { gridTexture, starTexture } from '@/lib/textures';
import { useFpsMode } from '@/lib/graphics';
import type { PublicPlayer } from '@/lib/types';

const TRACK_LENGTH = 26;

/** Pistin üzerinde süzülen dönen gezegenler ve yıldız tozu. */
function SpaceDecor() {
  const group = useRef<Group>(null);
  useFrame((state, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.22;
  });
  const bodies = [
    { pos: [-7, 5.2, -14] as [number, number, number], r: 0.9, color: '#9b6bff' },
    { pos: [7.5, 4.4, -18] as [number, number, number], r: 0.7, color: '#ff2d92' },
    { pos: [-5, 3.8, -24] as [number, number, number], r: 0.55, color: '#2de2ff' },
  ];
  return (
    <group ref={group}>
      {bodies.map((body, index) => (
        <mesh key={index} position={body.pos}>
          <sphereGeometry args={[body.r, 20, 20]} />
          <meshStandardMaterial
            color={body.color}
            emissive={body.color}
            emissiveIntensity={0.55}
            roughness={0.6}
          />
        </mesh>
      ))}
    </group>
  );
}

function Rocket({
  color,
  lane,
  progress,
  index,
}: {
  color: string;
  lane: number;
  progress: number;
  index: number;
}) {
  const group = useRef<Group>(null);
  const targetZ = -progress * TRACK_LENGTH;

  useFrame((state, delta) => {
    if (!group.current) return;
    // Yumuşak takip: sunucudan gelen ilerlemeye doğru kayar.
    group.current.position.z += (targetZ - group.current.position.z) * Math.min(1, delta * 6);
    group.current.position.y = 0.42 + Math.sin(state.clock.elapsedTime * 3 + index) * 0.04;
  });

  return (
    <group ref={group} position={[lane, 0.42, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.26, 0.7, 12]} />
        <meshStandardMaterial color={color} metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.32]}>
        <capsuleGeometry args={[0.16, 0.3, 6, 12]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.72]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.16, 0.4, 10]} />
        <meshStandardMaterial color="#ffb020" emissive="#ffb020" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

/**
 * Mod 2 — 3D Uzay / Pist Yarışı.
 * Doğru cevap sabit hız takviyesi verir, yanlış cevap hız kaybettirir (şans yok).
 */
export function RaceScene({ players }: { players: PublicPlayer[] }) {
  const laneWidth = 1.5;
  const totalWidth = Math.max(4, players.length * laneWidth);
  const track = useMemo(() => gridTexture('#0d1330', '#2de2ff', 8), []);
  const stars = useMemo(() => starTexture(), []);
  const fps = useFpsMode();

  return (
    <SceneCanvas
      cameraPosition={[0, 7, 10]}
      firstPerson={{ spawn: [0, 2.4, 7.5], lookAt: [0, 1.4, -8] }}
      className="h-[300px] w-full sm:h-[380px]"
    >
      {stars && (
        <mesh>
          <sphereGeometry args={[40, 16, 16]} />
          <meshBasicMaterial map={stars} side={THREE.BackSide} fog={false} />
        </mesh>
      )}

      {/* Pist */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -TRACK_LENGTH / 2]}>
        <planeGeometry args={[totalWidth + 3, TRACK_LENGTH + 8]} />
        <meshStandardMaterial
          map={track ?? undefined}
          color={track ? '#ffffff' : '#0d1330'}
          roughness={0.85}
          metalness={0.2}
        />
      </mesh>

      {/* Şeritler */}
      {Array.from({ length: players.length + 1 }, (_, i) => {
        const x = (i - players.length / 2) * laneWidth;
        return (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, -TRACK_LENGTH / 2]}>
            <planeGeometry args={[0.06, TRACK_LENGTH + 8]} />
            <meshBasicMaterial color="#2de2ff" transparent opacity={0.25} />
          </mesh>
        );
      })}

      {/* Başlangıç / bitiş çizgileri */}
      {[0.4, -TRACK_LENGTH].map((z, i) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, z]}>
          <planeGeometry args={[totalWidth + 3, 0.5]} />
          <meshBasicMaterial color={i === 0 ? '#a3ff12' : '#ff2d92'} transparent opacity={0.55} />
        </mesh>
      ))}

      <SpaceDecor />
      {!fps && (
        <>
          <Sparkles count={70} scale={[totalWidth + 2, 5, 16]} position={[0, 3, -12]} size={2} speed={1.5} color="#ffffff" opacity={0.65} />
          <Sparkles count={30} scale={[totalWidth + 4, 6, 14]} position={[0, 4, -10]} size={2.5} speed={1.8} color="#2de2ff" opacity={0.55} />
        </>
      )}

      {players.map((player, i) => {
        const lane = (i - (players.length - 1) / 2) * laneWidth;
        return (
          <group key={player.id}>
            <Rocket
              color={playerColor(player.selectedSkin)}
              lane={lane}
              progress={player.progress}
              index={i}
            />
            {i < (fps ? 12 : 24) && (
              <Html center distanceFactor={16} position={[lane, 1.4, -player.progress * TRACK_LENGTH]}>
                <div className="whitespace-nowrap rounded-full bg-space-900/80 px-2 py-0.5 text-[10px] font-semibold text-white">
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
