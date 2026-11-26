'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';

export interface FirstPersonView {
  /** Kameranın başlangıç konumu [x, y, z]. */
  spawn: [number, number, number];
  /** Kameranın başlangıçta bakacağı nokta [x, y, z]. */
  lookAt: [number, number, number];
}

const MOVE_KEYS = new Set([
  'w',
  'a',
  's',
  'd',
  'arrowup',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'shift',
]);

/**
 * 1. şahıs bakış: sahneye tıklanınca fare kilidi alınır, fare ile bakılır,
 * WASD / ok tuşları ile yürünür, Shift ile hızlanılır, ESC ile çıkılır.
 */
export function FirstPersonRig({ spawn, lookAt }: FirstPersonView) {
  const { camera, gl } = useThree();
  const yaw = useRef(0);
  const pitch = useRef(0);
  const keys = useRef<Set<string>>(new Set());
  const placed = useRef(false);

  useEffect(() => {
    if (placed.current) return;
    placed.current = true;

    camera.position.set(spawn[0], spawn[1], spawn[2]);
    const direction = new Vector3(
      lookAt[0] - spawn[0],
      lookAt[1] - spawn[1],
      lookAt[2] - spawn[2],
    ).normalize();

    yaw.current = Math.atan2(-direction.x, -direction.z);
    pitch.current = Math.asin(Math.max(-1, Math.min(1, direction.y)));

    camera.rotation.order = 'YXZ';
    camera.rotation.set(pitch.current, yaw.current, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);

  useEffect(() => {
    const canvas = gl.domElement;

    const onPointerMove = (event: MouseEvent) => {
      if (document.pointerLockElement !== canvas) return;
      yaw.current -= event.movementX * 0.0026;
      pitch.current = Math.max(-1.15, Math.min(1.15, pitch.current - event.movementY * 0.0022));
      camera.rotation.set(pitch.current, yaw.current, 0);
    };

    const requestLock = () => {
      if (document.pointerLockElement === canvas) return;
      try {
        void canvas.requestPointerLock();
      } catch {
        /* Tarayıcı kilidi reddetti — sahne yine de görünür kalır. */
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!MOVE_KEYS.has(key)) return;
      keys.current.add(key);
      if (document.pointerLockElement === canvas && key.startsWith('arrow')) {
        event.preventDefault();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      keys.current.delete(event.key.toLowerCase());
    };

    const clearKeys = () => keys.current.clear();

    canvas.addEventListener('click', requestLock);
    document.addEventListener('mousemove', onPointerMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);

    return () => {
      canvas.removeEventListener('click', requestLock);
      document.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, [camera, gl]);

  useFrame((_, delta) => {
    if (document.pointerLockElement !== gl.domElement) return;

    const pressed = keys.current;
    const forward =
      (pressed.has('w') || pressed.has('arrowup') ? 1 : 0) -
      (pressed.has('s') || pressed.has('arrowdown') ? 1 : 0);
    const strafe =
      (pressed.has('d') || pressed.has('arrowright') ? 1 : 0) -
      (pressed.has('a') || pressed.has('arrowleft') ? 1 : 0);
    if (!forward && !strafe) return;

    const speed = (pressed.has('shift') ? 6.4 : 3.2) * Math.min(delta, 0.05);
    const sin = Math.sin(yaw.current);
    const cos = Math.cos(yaw.current);

    camera.position.x += (-sin * forward + cos * strafe) * speed;
    camera.position.z += (-cos * forward - sin * strafe) * speed;
  });

  return null;
}
