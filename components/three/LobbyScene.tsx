'use client';

import { Html, OrbitControls, Sparkles } from '@react-three/drei';
import { SkinCharacter } from './SkinCharacter';
import { SceneCanvas } from './SceneCanvas';
import type { PublicPlayer } from '@/lib/types';

function LobbyRing({ players }: { players: PublicPlayer[] }) {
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
            <Html center distanceFactor={10} position={[0, 1.5, 0]}>
              <div className="whitespace-nowrap rounded-full border border-white/20 bg-space-900/85 px-2.5 py-1 text-[11px] font-semibold text-white">
                {player.nickname}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

export function LobbyScene({ players }: { players: PublicPlayer[] }) {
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

      {/* Zemin */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[9, 64]} />
        <meshStandardMaterial color="#0d1330" roughness={0.85} metalness={0.2} />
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

      <Sparkles count={60} scale={[16, 6, 16]} size={2.5} speed={0.4} color="#2de2ff" opacity={0.5} />

      {players.length === 0 ? (
        <SkinCharacter skin="astro" position={[0, 0.4, 0]} scale={1.3} phase={0} />
      ) : (
        <LobbyRing players={players} />
      )}
    </SceneCanvas>
  );
}
