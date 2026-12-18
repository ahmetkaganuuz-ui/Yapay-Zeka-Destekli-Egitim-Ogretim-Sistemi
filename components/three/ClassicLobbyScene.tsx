'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { Group } from 'three';
import { SkinCharacter } from './SkinCharacter';
import { SceneCanvas } from './SceneCanvas';
import { gridTexture, starTexture } from '@/lib/textures';
import { useFpsMode } from '@/lib/graphics';
import type { PublicPlayer } from '@/lib/types';

/** Klasik lobide sahnenin üzerinde dönen gezegen yörüngeleri. */
function LobbyOrbits() {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.35;
  });
  const planets = [
    { r: 5.2, y: 3.2, size: 0.26, color: '#ff2d92' },
    { r: 6.1, y: 4.1, size: 0.2, color: '#2de2ff' },
    { r: 4.4, y: 4.6, size: 0.17, color: '#ffb020' },
  ];
  return (
    <group ref={group}>
      {planets.map((planet, index) => {
        const angle = (index / planets.length) * Math.PI * 2;
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * planet.r, planet.y, Math.sin(angle) * planet.r]}
          >
            <sphereGeometry args={[planet.size, 18, 18]} />
            <meshStandardMaterial
              color={planet.color}
              emissive={planet.color}
              emissiveIntensity={0.8}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function LobbyRing({ players, showNames }: { players: PublicPlayer[]; showNames: boolean }) {
  const radius = Math.max(2.2, Math.min(4.4, players.length * 0.32));

  return (
    <group position={[0, 0, 0]}>
      {players.map((player, index) => {
        const angle = (index / Math.max(1, players.length)) * Math.PI * 2;
        return (
          <group
            key={player.id}
            position={[Math.cos(angle) * radius, 0, Math.sin(angle) * radius]}
          >
            <SkinCharacter skin={player.selectedSkin} phase={index * 0.9} scale={0.9} />
            {showNames && players.length <= 24 && (
              <Html center distanceFactor={10} position={[0, 1.5, 0]}>
                <div className="whitespace-nowrap rounded-full border border-white/20 bg-space-900/85 px-2.5 py-1 text-[11px] font-semibold text-white">
                  {player.nickname}
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

/**
 * Eski (klasik) lobi: karakterler öğretmenin oyunu başlatmasını beklerken
 * halka biçiminde dizilir. "Normal" lobi seçildiğinde gösterilir.
 */
export function ClassicLobbyScene({ players }: { players: PublicPlayer[] }) {
  const ground = useMemo(() => gridTexture('#0d1330', '#2de2ff', 6), []);
  const stars = useMemo(() => starTexture(), []);
  const fps = useFpsMode();

  return (
    <SceneCanvas cameraPosition={[0, 4.2, 8.5]} className="h-[340px] w-full sm:h-[420px]">
      <OrbitControls
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.6}
        minPolarAngle={0.5}
        maxPolarAngle={1.4}
        minDistance={5}
        maxDistance={14}
      />

      {stars && (
        <mesh>
          <sphereGeometry args={[40, fps ? 16 : 24, fps ? 16 : 24]} />
          <meshBasicMaterial map={stars} side={THREE.BackSide} fog={false} />
        </mesh>
      )}

      {/* Zemin */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[9, 64]} />
        <meshStandardMaterial
          map={ground ?? undefined}
          color={ground ? '#ffffff' : '#0d1330'}
          roughness={0.8}
          metalness={0.25}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <ringGeometry args={[2.6, 6.4, 64]} />
        <meshBasicMaterial color="#2de2ff" transparent opacity={0.08} />
      </mesh>

      {/* Dekoratif sütunlar */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(angle) * 8, 1.2, Math.sin(angle) * 8]}>
            <boxGeometry args={[0.5, 2.4, 0.5]} />
            <meshStandardMaterial
              color={i % 2 ? '#1d2a5c' : '#141d45'}
              emissive={i % 2 ? '#2de2ff' : '#ff2d92'}
              emissiveIntensity={0.15}
            />
          </mesh>
        );
      })}

      <LobbyOrbits />
      {!fps && (
        <>
          <Sparkles count={64} scale={[16, 6, 16]} size={2.5} speed={0.5} color="#2de2ff" opacity={0.55} />
          <Sparkles count={36} scale={[14, 5, 14]} size={2} speed={0.35} color="#ff2d92" opacity={0.45} />
        </>
      )}

      {players.length === 0 ? (
        <SkinCharacter skin="astro" position={[0, 0.4, 0]} scale={1.3} phase={0} />
      ) : (
        <LobbyRing players={players} showNames={!fps} />
      )}
    </SceneCanvas>
  );
}
