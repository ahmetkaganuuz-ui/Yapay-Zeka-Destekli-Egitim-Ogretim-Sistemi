'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { Group } from 'three';
import { SceneCanvas } from './SceneCanvas';
import { gridTexture, panelTexture, starTexture } from '@/lib/textures';
import { MAX_MODULES, MODULE_KINDS } from '@/lib/teams';
import { useFpsMode } from '@/lib/graphics';
import type { TeamState } from '@/lib/types';

const TEAM_POSITIONS: Array<[number, number, number]> = [
  [-3.3, 0, -1.6],
  [3.3, 0, -1.6],
  [-3.3, 0, 2.4],
  [3.3, 0, 2.4],
];
const TRIANGLE_POSITIONS: Array<[number, number, number]> = [
  [0, 0, -2.4],
  [-3.6, 0, 2.2],
  [3.6, 0, 2.2],
];

function stationPositions(count: number): Array<[number, number, number]> {
  if (count <= 3) return TRIANGLE_POSITIONS.slice(0, Math.max(1, count));
  return TEAM_POSITIONS.slice(0, count);
}

/** Tek bir uzay istasyonu: çekirdek + takımın doğru cevaplarıyla eklenen modüller. */
function Station({
  team,
  index,
  panel,
  solar,
  active,
}: {
  team: TeamState;
  index: number;
  panel: THREE.CanvasTexture | null;
  solar: THREE.CanvasTexture | null;
  active: boolean;
}) {
  const ringRef = useRef<Group>(null);
  const coreRef = useRef<Group>(null);

  useFrame((state, delta) => {
    if (ringRef.current) ringRef.current.rotation.y += delta * (active ? 0.35 : 0.18);
    if (coreRef.current) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 1.8 + index) * 0.025;
      coreRef.current.scale.setScalar(pulse);
    }
  });

  const modules = Array.from({ length: Math.min(MAX_MODULES, team.modules) }, (_, m) => {
    const kind = MODULE_KINDS[m % MODULE_KINDS.length];
    const ring = Math.floor(m / 6);
    const slot = m % 6;
    const angle = (slot / 6) * Math.PI * 2 + ring * 0.5;
    const distance = 1.25 + ring * 0.62;
    const y = 0.05 + ring * 0.5;
    return { m, kind, x: Math.cos(angle) * distance, z: Math.sin(angle) * distance, y, angle };
  });

  return (
    <group>
      {/* İstasyon çekirdeği */}
      <group ref={coreRef}>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 1.3, 16]} />
          <meshStandardMaterial
            map={panel ?? undefined}
            color={panel ? '#ffffff' : '#dfe7f5'}
            metalness={0.55}
            roughness={0.35}
            emissive={team.color}
            emissiveIntensity={0.12}
          />
        </mesh>
        <mesh position={[0, 1.22, 0]}>
          <sphereGeometry args={[0.32, 18, 18]} />
          <meshStandardMaterial
            color={team.color}
            emissive={team.color}
            emissiveIntensity={0.7}
            metalness={0.3}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* Işıklı takım halkası */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[2.45, 2.62, 56]} />
        <meshBasicMaterial color={team.color} transparent opacity={0.45} />
      </mesh>

      {/* Modüller */}
      <group ref={ringRef}>
        {modules.map(({ m, kind, x, y, z, angle }) => (
          <group key={m} position={[x, y, z]} rotation={[0, -angle, 0]}>
            {kind === 'solar' && (
              <mesh rotation={[-0.35, 0, 0]}>
                <boxGeometry args={[0.95, 0.07, 0.62]} />
                <meshStandardMaterial
                  map={solar ?? undefined}
                  color={solar ? '#ffffff' : '#2447ff'}
                  metalness={0.5}
                  roughness={0.3}
                  emissive="#1a3bff"
                  emissiveIntensity={0.25}
                />
              </mesh>
            )}
            {kind === 'habitat' && (
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.24, 0.5, 6, 14]} />
                <meshStandardMaterial color="#eef2fb" metalness={0.25} roughness={0.5} />
              </mesh>
            )}
            {kind === 'antenna' && (
              <group>
                <mesh>
                  <coneGeometry args={[0.3, 0.36, 14, 1, true]} />
                  <meshStandardMaterial
                    color="#c9d3e6"
                    side={THREE.DoubleSide}
                    metalness={0.6}
                    roughness={0.3}
                  />
                </mesh>
                <mesh position={[0, 0.26, 0]}>
                  <sphereGeometry args={[0.07, 10, 10]} />
                  <meshStandardMaterial
                    color={team.color}
                    emissive={team.color}
                    emissiveIntensity={1.1}
                  />
                </mesh>
              </group>
            )}
            {kind === 'lab' && (
              <mesh>
                <boxGeometry args={[0.55, 0.5, 0.55]} />
                <meshStandardMaterial
                  color="#bcd0f0"
                  metalness={0.35}
                  roughness={0.4}
                  emissive={team.color}
                  emissiveIntensity={0.12}
                />
              </mesh>
            )}
            {/* Modül bağlantı çubuğu */}
            <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.035, 0.035, 0.55, 6]} />
              <meshStandardMaterial color="#8793ab" metalness={0.6} roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>

      <Html center distanceFactor={18} position={[0, 2.35, 0]}>
        <div
          className="flex flex-col items-center gap-0.5 rounded-xl border bg-space-900/90 px-2.5 py-1 text-center"
          style={{ borderColor: team.color }}
        >
          <span className="whitespace-nowrap text-[11px] font-black text-white">
            {team.leading ? '👑 ' : ''}
            {team.name}
          </span>
          <span className="whitespace-nowrap text-[10px] font-semibold" style={{ color: team.color }}>
            {team.modules} modül · {team.score} puan
          </span>
        </div>
      </Html>
    </group>
  );
}

/**
 * Takım modu sahnesi — "Uzay İstasyonu İnşası".
 * Sınıf 3-4 takıma bölünür; takımın doğru cevapları kendi istasyonuna
 * güneş paneli, yaşam kapsülü, anten ve laboratuvar modülleri ekler.
 */
export function StationScene({ teams }: { teams: TeamState[] }) {
  const stars = useMemo(() => starTexture(), []);
  const panel = useMemo(() => panelTexture('#dfe7f5', '#8793ab', 1), []);
  const solar = useMemo(() => gridTexture('#0f2470', '#4f7dff', 2), []);
  const fps = useFpsMode();
  const positions = stationPositions(teams.length);
  const leader = teams[0];

  if (teams.length === 0) {
    return (
      <SceneCanvas cameraPosition={[0, 6, 12]} className="h-[300px] w-full sm:h-[380px]">
        <Html center>
          <p className="rounded-full bg-space-900/85 px-3 py-1 text-xs font-semibold text-white/80">
            Takımlar oyuncular katılınca belli olur.
          </p>
        </Html>
      </SceneCanvas>
    );
  }

  return (
    <SceneCanvas cameraPosition={[0, 6.4, 12.5]} className="h-[300px] w-full sm:h-[380px]">
      <OrbitControls
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.3}
        minPolarAngle={0.4}
        maxPolarAngle={1.4}
        minDistance={7}
        maxDistance={20}
      />

      {stars && (
        <mesh>
          <sphereGeometry args={[46, 24, 24]} />
          <meshBasicMaterial map={stars} side={THREE.BackSide} fog={false} />
        </mesh>
      )}

      {/* Uzay istasyonlarının üzerinde süzüldüğü platform */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[8.5, 56]} />
        <meshBasicMaterial color="#0b1230" transparent opacity={0.55} />
      </mesh>

      {teams.map((team, index) => {
        const [x, y, z] = positions[index] ?? [0, 0, 0];
        return (
          <group key={team.id} position={[x, y, z]}>
            <Station
              team={team}
              index={index}
              panel={panel}
              solar={solar}
              active={leader?.id === team.id && team.leading}
            />
          </group>
        );
      })}

      {!fps && (
        <>
          <Sparkles count={40} scale={[16, 7, 14]} size={2.4} speed={0.5} color="#2de2ff" opacity={0.55} />
          <Sparkles count={24} scale={[14, 6, 12]} size={2} speed={0.35} color="#ff2d92" opacity={0.45} />
        </>
      )}
    </SceneCanvas>
  );
}

