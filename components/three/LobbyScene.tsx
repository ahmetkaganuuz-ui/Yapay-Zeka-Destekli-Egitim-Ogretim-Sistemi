'use client';

import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Group, Mesh } from 'three';
import { SceneCanvas } from './SceneCanvas';
import { starTexture } from '@/lib/textures';
import { PLANETS, type PlanetInfo } from '@/lib/planets';
import { useFpsMode } from '@/lib/graphics';

/** Güneş: parlak küre + ışık kaynağı. */
function Sun() {
  const mesh = useRef<Mesh>(null);
  useFrame((state) => {
    if (mesh.current) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 1.6) * 0.03;
      mesh.current.scale.setScalar(pulse);
    }
  });
  return (
    <group>
      <mesh ref={mesh}>
        <sphereGeometry args={[1.1, 24, 24]} />
        <meshBasicMaterial color="#ffb020" />
      </mesh>
      <pointLight intensity={60} color="#ffb020" distance={30} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.3, 1.42, 48]} />
        <meshBasicMaterial color="#ffd24a" transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** Tek gezegen: yörüngesinde döner, tıklanınca bilgi kartı açılır. */
function Planet({
  planet,
  index,
  active,
  onSelect,
}: {
  planet: PlanetInfo;
  index: number;
  active: boolean;
  onSelect: (planet: PlanetInfo) => void;
}) {
  const orbitRef = useRef<Group>(null);
  const spinRef = useRef<Mesh>(null);
  const initialAngle = (index / PLANETS.length) * Math.PI * 2;

  useFrame((_, delta) => {
    if (orbitRef.current) orbitRef.current.rotation.y += delta * planet.speed * 0.35;
    if (spinRef.current) spinRef.current.rotation.y += delta * 0.8;
  });

  return (
    <group ref={orbitRef} rotation={[0, initialAngle, 0]}>
      {/* Yörünge çizgisi */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[planet.orbit - 0.012, planet.orbit + 0.012, 96]} />
        <meshBasicMaterial color={planet.color} transparent opacity={0.16} side={THREE.DoubleSide} />
      </mesh>
      <group position={[planet.orbit, 0, 0]}>
        <mesh
          ref={spinRef}
          onClick={(event) => {
            event.stopPropagation();
            onSelect(planet);
          }}
          onPointerOver={(event) => {
            event.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
          }}
        >
          <sphereGeometry args={[planet.radius, 16, 16]} />
          <meshStandardMaterial
            color={planet.color}
            emissive={planet.color}
            emissiveIntensity={active ? 0.75 : 0.25}
            roughness={0.55}
            metalness={0.15}
          />
        </mesh>
        {planet.id === 'saturn' && (
          <mesh rotation={[Math.PI / 2.4, 0, 0]}>
            <ringGeometry args={[planet.radius * 1.5, planet.radius * 2.3, 40]} />
            <meshBasicMaterial color="#f3e2b3" transparent opacity={0.7} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/**
 * Lobi bekleme sahnesi: öğrenciler öğretmenin oyunu başlatmasını beklerken
 * 3D güneş sistemini fareyle döndürüp gezegenlere tıklayarak bilgi kartı okur.
 * Gezegen adları sahne içi Html yerine alttaki hafif düğmelerde gösterilir
 * (her karede DOM güncellemesi yapılmaz).
 */
export function LobbyScene() {
  const stars = useMemo(() => starTexture(), []);
  const fps = useFpsMode();
  const [selected, setSelected] = useState<PlanetInfo | null>(null);

  return (
    <div className="relative">
      <SceneCanvas cameraPosition={[0, 7.5, 14]} className="h-[340px] w-full sm:h-[420px]">
        <OrbitControls
          enablePan={false}
          autoRotate
          autoRotateSpeed={0.35}
          minPolarAngle={0.35}
          maxPolarAngle={1.45}
          minDistance={7}
          maxDistance={22}
        />

        {stars && (
          <mesh>
            <sphereGeometry args={[46, 16, 16]} />
            <meshBasicMaterial map={stars} side={THREE.BackSide} fog={false} />
          </mesh>
        )}

        <Sun />

        {PLANETS.map((planet, index) => (
          <Planet
            key={planet.id}
            planet={planet}
            index={index}
            active={selected?.id === planet.id}
            onSelect={setSelected}
          />
        ))}

        {!fps && (
          <Sparkles count={50} scale={[26, 10, 26]} size={2.2} speed={0.4} color="#2de2ff" opacity={0.5} />
        )}
      </SceneCanvas>

      {!selected && (
        <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
          <span className="rounded-full bg-space-900/85 px-3 py-1 text-[11px] font-semibold text-white/85">
            🪐 Gezegenlere tıkla → bilgi kartı · fareyle sürükle → döndür
          </span>
        </div>
      )}

      {selected && (
        <div className="absolute left-2 right-2 top-2 mx-auto max-w-md rounded-2xl border border-neon-cyan/40 bg-space-900/95 p-3 shadow-xl backdrop-blur sm:left-3 sm:right-auto">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-4 w-4 rounded-full border border-white/40"
                style={{ backgroundColor: selected.color }}
                aria-hidden
              />
              <p className="text-sm font-black text-white">{selected.name}</p>
            </div>
            <button
              type="button"
              className="text-xs font-bold text-white/50 hover:text-white"
              onClick={() => setSelected(null)}
              aria-label="Kapat"
            >
              ✕
            </button>
          </div>
          <p className="mt-1 text-[11px] font-semibold text-neon-cyan">Çap: {selected.diameter}</p>
          <p className="mt-1 text-xs leading-relaxed text-white/75">{selected.fact}</p>
        </div>
      )}

      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {PLANETS.map((planet) => {
          const active = selected?.id === planet.id;
          return (
            <button
              key={planet.id}
              type="button"
              onClick={() => setSelected(active ? null : planet)}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                active
                  ? 'border-neon-cyan bg-neon-cyan/20 text-white'
                  : 'border-white/15 bg-white/5 text-white/75 hover:border-neon-cyan/50'
              }`}
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: planet.color }}
                aria-hidden
              />
              {planet.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
