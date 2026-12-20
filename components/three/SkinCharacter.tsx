'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Group, Texture } from 'three';
import { getSkin } from '@/lib/skins';
import { characterTexture } from '@/lib/textures';

interface SkinCharacterProps {
  skin: string;
  position?: [number, number, number];
  scale?: number;
  /** Yerinde süzülme animasyonu */
  bob?: boolean;
  /** Kendi ekseninde yavaş dönüş (podyum) */
  spin?: boolean;
  phase?: number;
}

/**
 * Prosedürel düşük poligonlu karakter. Harici model dosyası yoktur;
 * renk ve siluet seçilen skinden gelir. PNG karakterde görsel bir sprite
 * olarak her zaman kameraya dönük çizilir.
 */
export function SkinCharacter({
  skin,
  position = [0, 0, 0],
  scale = 1,
  bob = true,
  spin = false,
  phase = 0,
}: SkinCharacterProps) {
  const def = getSkin(skin);
  const group = useRef<Group>(null);
  const baseY = position[1];
  const [imageTexture, setImageTexture] = useState<Texture | null>(null);

  const eyes = useMemo(() => [-0.14, 0.14], []);
  const bodyTexture = useMemo(() => characterTexture(def.color, def.accent), [def.color, def.accent]);

  // PNG karakter görseli yüklenir (data URL ya da HTTPS adresi).
  useEffect(() => {
    if (!def.image) {
      setImageTexture(null);
      return;
    }
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(def.image, (texture) => {
      if (!active) {
        texture.dispose();
        return;
      }
      texture.colorSpace = THREE.SRGBColorSpace;
      setImageTexture(texture);
    });
    return () => {
      active = false;
    };
  }, [def.image]);

  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    if (bob) group.current.position.y = baseY + Math.sin(t * 2 + phase) * 0.07;
    if (spin) group.current.rotation.y = t * 0.7 + phase;
  });

  return (
    <group ref={group} position={position} scale={scale}>
      {def.image ? (
        imageTexture ? (
          <sprite position={[0, 0.72, 0]} scale={[1.25, 1.25, 1]}>
            <spriteMaterial map={imageTexture} transparent alphaTest={0.05} depthWrite={false} />
          </sprite>
        ) : null
      ) : (
        <>
          {/* Gövde */}
          {def.shape === 'capsule' && (
            <mesh position={[0, 0.55, 0]} castShadow>
              <capsuleGeometry args={[0.3, 0.45, 6, 12]} />
              <meshStandardMaterial
                map={bodyTexture ?? undefined}
                color={bodyTexture ? '#ffffff' : def.color}
                roughness={0.4}
                metalness={0.2}
              />
            </mesh>
          )}
          {def.shape === 'orb' && (
            <mesh position={[0, 0.55, 0]} castShadow>
              <sphereGeometry args={[0.42, 16, 16]} />
              <meshStandardMaterial
                map={bodyTexture ?? undefined}
                color={bodyTexture ? '#ffffff' : def.color}
                roughness={0.28}
                metalness={0.4}
              />
            </mesh>
          )}
          {def.shape === 'crystal' && (
            <mesh position={[0, 0.6, 0]} castShadow>
              <octahedronGeometry args={[0.46, 0]} />
              <meshStandardMaterial
                color={def.color}
                roughness={0.2}
                metalness={0.5}
                emissive={def.color}
                emissiveIntensity={0.15}
              />
            </mesh>
          )}
          {def.shape === 'blob' && (
            <mesh position={[0, 0.52, 0]} scale={[1, 0.92, 1]} castShadow>
              <sphereGeometry args={[0.44, 14, 14]} />
              <meshStandardMaterial
                map={bodyTexture ?? undefined}
                color={bodyTexture ? '#ffffff' : def.color}
                roughness={0.55}
              />
            </mesh>
          )}

          {/* Gözler */}
          {eyes.map((x) => (
            <mesh key={x} position={[x, 0.68, 0.33]}>
              <sphereGeometry args={[0.055, 12, 12]} />
              <meshStandardMaterial color="#08101f" />
            </mesh>
          ))}

          {/* Aksesuar */}
          {def.hat === 'antenna' && (
            <>
              <mesh position={[0, 1.02, 0]}>
                <cylinderGeometry args={[0.02, 0.02, 0.18, 8]} />
                <meshStandardMaterial color={def.accent} />
              </mesh>
              <mesh position={[0, 1.14, 0]}>
                <sphereGeometry args={[0.07, 12, 12]} />
                <meshStandardMaterial color={def.color} emissive={def.color} emissiveIntensity={0.8} />
              </mesh>
            </>
          )}
          {def.hat === 'crown' && (
            <mesh position={[0, 1.0, 0]}>
              <coneGeometry args={[0.2, 0.22, 4]} />
              <meshStandardMaterial color="#ffb020" metalness={0.7} roughness={0.25} />
            </mesh>
          )}
          {def.hat === 'ears' && (
            <>
              <mesh position={[-0.22, 0.95, 0]} rotation={[0, 0, -0.25]}>
                <coneGeometry args={[0.1, 0.24, 8]} />
                <meshStandardMaterial color={def.accent} />
              </mesh>
              <mesh position={[0.22, 0.95, 0]} rotation={[0, 0, 0.25]}>
                <coneGeometry args={[0.1, 0.24, 8]} />
                <meshStandardMaterial color={def.accent} />
              </mesh>
            </>
          )}
        </>
      )}

      {/* Zemin gölgesi halkası */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.3, 0.42, 24]} />
        <meshBasicMaterial color={def.color} transparent opacity={0.35} />
      </mesh>
    </group>
  );
}
