'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Sparkles } from '@react-three/drei';
import type { Group } from 'three';
import { SkinCharacter } from './SkinCharacter';
import { SceneCanvas } from './SceneCanvas';
import { gridTexture } from '@/lib/textures';
import { useFpsMode } from '@/lib/graphics';
import type { PublicPlayer } from '@/lib/types';

/** Podyumun üzerinde dönen ışık halkaları. */
function PodiumRings() {
  const ringA = useRef<Group>(null);
  const ringB = useRef<Group>(null);
  useFrame((state, delta) => {
    if (ringA.current) ringA.current.rotation.y += delta * 0.45;
    if (ringB.current) {
      ringB.current.rotation.y -= delta * 0.3;
      ringB.current.position.y = 4.6 + Math.sin(state.clock.elapsedTime * 1.4) * 0.25;
    }
  });
  return (
    <>
      <group ref={ringA} position={[0, 3.4, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.4, 0.04, 8, 48]} />
          <meshStandardMaterial color="#ffb020" emissive="#ffb020" emissiveIntensity={1.1} />
        </mesh>
      </group>
      <group ref={ringB} position={[0, 4.6, 0]}>
        <mesh rotation={[Math.PI / 2.3, 0.4, 0]}>
          <torusGeometry args={[4.2, 0.035, 8, 48]} />
          <meshStandardMaterial color="#2de2ff" emissive="#2de2ff" emissiveIntensity={1} />
        </mesh>
      </group>
    </>
  );
}

const TIERS = [
  { height: 1.9, x: 0 },
  { height: 1.3, x: -2.1 },
  { height: 0.9, x: 2.1 },
];

const MEDALS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };
const TIER_COLORS: Record<number, string> = { 1: '#ffb020', 2: '#c9d3e6', 3: '#c98a4b' };

interface PodiumSlot {
  player: PublicPlayer;
  /** Paylaşılan sıra: aynı puandaki oyuncular aynı sırayı alır. */
  rank: number;
  /** Bu gruptan podyuma sığmayan oyuncu sayısı (yoksa 0). */
  extra: number;
}

/** Oyuncuları puana göre sıralar; eşit puandaki oyuncular aynı sırayı paylaşır. */
function buildSlots(players: PublicPlayer[]): (PodiumSlot | null)[] {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  const slots: (PodiumSlot | null)[] = TIERS.map(() => null);
  let i = 0;
  let slotIndex = 0;
  while (i < sorted.length && slotIndex < TIERS.length) {
    const score = sorted[i].score;
    const rank = sorted.findIndex((p) => p.score === score) + 1;
    let end = i;
    while (end < sorted.length && sorted[end].score === score) end += 1;
    const groupSize = end - i;
    const room = TIERS.length - slotIndex;
    const shown = Math.min(groupSize, room);
    for (let k = 0; k < shown; k += 1) {
      slots[slotIndex + k] = {
        player: sorted[i + k],
        rank,
        extra: k === shown - 1 ? groupSize - shown : 0,
      };
    }
    slotIndex += shown;
    i = end;
  }
  return slots;
}

/** Oyun sonu — ilk 3 karakter konfeti eşliğinde 3D podyumda. */
export function PodiumScene({ players }: { players: PublicPlayer[] }) {
  const slots = buildSlots(players);
  const floor = useMemo(() => gridTexture('#0d1330', '#ffb020', 5), []);
  const fps = useFpsMode();

  return (
    <SceneCanvas cameraPosition={[0, 4.2, 9]} className="h-[340px] w-full sm:h-[440px]">
      {TIERS.map((tier, index) => {
        const slot = slots[index];
        // Beraberlikte aynı sıradaki oyuncular aynı yükseklikte ve renkte durur.
        const height = slot ? TIERS[slot.rank - 1].height : tier.height;
        const color = slot ? TIER_COLORS[slot.rank] : index === 0 ? '#ffb020' : index === 1 ? '#c9d3e6' : '#c98a4b';
        return (
          <group key={index} position={[tier.x, 0, 0]}>
            <mesh position={[0, height / 2, 0]}>
              <boxGeometry args={[1.9, height, 1.9]} />
              <meshStandardMaterial color={color} roughness={0.35} metalness={0.6} />
            </mesh>
            {slot && (
              <>
                <SkinCharacter
                  skin={slot.player.selectedSkin}
                  position={[0, height + 0.05, 0]}
                  scale={1.05}
                  spin
                  phase={index * 1.4}
                />
                <Html center distanceFactor={11} position={[0, height + 1.45, 0]}>
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="text-2xl">{MEDALS[slot.rank]}</span>
                    <span className="whitespace-nowrap rounded-full bg-space-900/85 px-2.5 py-1 text-[11px] font-bold text-white">
                      {slot.rank}. {slot.player.nickname} · {slot.player.score}
                      {slot.extra > 0 ? ` +${slot.extra}` : ''}
                    </span>
                  </div>
                </Html>
              </>
            )}
          </group>
        );
      })}

      {/* Podyum zemini */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[7, 48]} />
        <meshStandardMaterial
          map={floor ?? undefined}
          color={floor ? '#ffffff' : '#0d1330'}
          roughness={0.7}
          metalness={0.3}
        />
      </mesh>

      <PodiumRings />
      {!fps && (
        <>
          <Sparkles count={80} scale={[12, 10, 8]} position={[0, 5, 0]} size={5} speed={1.6} color="#ffb020" opacity={0.9} />
          <Sparkles count={60} scale={[14, 12, 9]} position={[0, 6, 0]} size={4} speed={2.2} color="#ff2d92" />
          <Sparkles count={60} scale={[10, 8, 8]} position={[0, 4, 0]} size={4} speed={1.2} color="#2de2ff" />
        </>
      )}
    </SceneCanvas>
  );
}
