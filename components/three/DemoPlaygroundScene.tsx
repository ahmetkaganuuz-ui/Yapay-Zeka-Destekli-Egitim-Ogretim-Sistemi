'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { SceneCanvas } from './SceneCanvas';
import { SkinCharacter } from './SkinCharacter';
import { gridTexture, panelTexture, starTexture } from '@/lib/textures';
import { useFpsMode } from '@/lib/graphics';

/**
 * Deneme modu sahnesi: karakter sorularla değil, WASD / ok tuşlarıyla
 * serbestçe yürütülür. Kamera karakteri arkadan takip eder.
 */
function PlayerRig({ skin }: { skin: string }) {
  const group = useRef<THREE.Group>(null);
  const keys = useRef<Set<string>>(new Set());
  const { camera } = useThree();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code.startsWith('Arrow')) event.preventDefault();
      keys.current.add(event.code);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      keys.current.delete(event.code);
    };
    const clear = () => keys.current.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clear);
    };
  }, []);

  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;

    const pressed = keys.current;
    const forward =
      (pressed.has('KeyW') || pressed.has('ArrowUp') ? 1 : 0) -
      (pressed.has('KeyS') || pressed.has('ArrowDown') ? 1 : 0);
    const strafe =
      (pressed.has('KeyD') || pressed.has('ArrowRight') ? 1 : 0) -
      (pressed.has('KeyA') || pressed.has('ArrowLeft') ? 1 : 0);

    if (forward !== 0 || strafe !== 0) {
      const length = Math.hypot(forward, strafe) || 1;
      const speed = 4.4 * Math.min(delta, 0.05);
      node.position.x = THREE.MathUtils.clamp(node.position.x + (strafe / length) * speed, -7.5, 7.5);
      node.position.z = THREE.MathUtils.clamp(node.position.z + (forward / length) * speed, -7.5, 7.5);
      const targetRotation = Math.atan2(strafe, forward);
      node.rotation.y = THREE.MathUtils.lerp(node.rotation.y, targetRotation, Math.min(1, delta * 10));
    }

    const desiredX = node.position.x;
    const desiredY = 3.4;
    const desiredZ = node.position.z + 6.4;
    camera.position.x += (desiredX - camera.position.x) * Math.min(1, delta * 3);
    camera.position.y += (desiredY - camera.position.y) * Math.min(1, delta * 3);
    camera.position.z += (desiredZ - camera.position.z) * Math.min(1, delta * 3);
    camera.lookAt(node.position.x, 1.1, node.position.z);
  });

  return (
    <group ref={group} position={[0, 0, 0]}>
      <SkinCharacter skin={skin} scale={1.1} phase={0} />
      <pointLight position={[0, 1.8, 0]} intensity={10} color="#2de2ff" distance={6} />
    </group>
  );
}

export function DemoPlaygroundScene({ skin }: { skin: string }) {
  const ground = useMemo(() => gridTexture('#0b1230', '#2de2ff', 8), []);
  const stars = useMemo(() => starTexture(), []);
  const pillar = useMemo(() => panelTexture('#141d45', '#ff2d92', 1), []);
  const fps = useFpsMode();

  const pillars: Array<[number, number]> = [
    [-8, -8],
    [8, -8],
    [-8, 8],
    [8, 8],
  ];

  return (
    <div className="relative">
      <SceneCanvas cameraPosition={[0, 3.4, 6.4]} className="h-[320px] w-full sm:h-[400px]">
        {stars && (
          <mesh>
            <sphereGeometry args={[40, 16, 16]} />
            <meshBasicMaterial map={stars} side={THREE.BackSide} fog={false} />
          </mesh>
        )}

        {/* Dokulu zemin */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[22, 22]} />
          <meshStandardMaterial
            map={ground ?? undefined}
            color={ground ? '#ffffff' : '#0d1330'}
            roughness={0.65}
            metalness={0.25}
          />
        </mesh>

        {/* Işıklı sınır halkası */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[7.6, 7.9, 64]} />
          <meshBasicMaterial color="#a3ff12" transparent opacity={0.5} />
        </mesh>

        {/* Dokulu sütunlar */}
        {pillars.map(([x, z], index) => (
          <mesh key={index} position={[x, 1.6, z]}>
            <boxGeometry args={[0.9, 3.2, 0.9]} />
            <meshStandardMaterial
              map={pillar ?? undefined}
              color={pillar ? '#ffffff' : index % 2 ? '#1d2a5c' : '#141d45'}
              emissive={index % 2 ? '#2de2ff' : '#ff2d92'}
              emissiveIntensity={0.25}
              roughness={0.5}
              metalness={0.3}
            />
          </mesh>
        ))}

        {!fps && (
          <>
            <Sparkles count={50} scale={[18, 6, 18]} position={[0, 3, 0]} size={2.5} speed={0.5} color="#2de2ff" opacity={0.6} />
            <Sparkles count={26} scale={[16, 5, 16]} position={[0, 2.5, 0]} size={2} speed={0.4} color="#ff2d92" opacity={0.5} />
          </>
        )}

        <PlayerRig skin={skin} />
      </SceneCanvas>

      <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
        <span className="rounded-full bg-space-900/85 px-3 py-1 text-[11px] font-semibold text-white/85">
          🎮 WASD / ok tuşları ile karakteri sen yönet
        </span>
      </div>
    </div>
  );
}
