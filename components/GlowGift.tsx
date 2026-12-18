import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Theme } from '../themes';
import { TreeMode } from '../types';

interface GlowGiftProps {
  theme: Theme;
  mode: TreeMode;
  position?: [number, number, number];
  rotation?: number;
  scale?: number;
  variant?: 'light' | 'rose';
}

function makeGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.2, 'rgba(255,255,255,0.7)');
    gradient.addColorStop(0.48, 'rgba(255,255,255,0.2)');
    gradient.addColorStop(0.78, 'rgba(255,255,255,0.04)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * A luminous gift box resting on the velvet floor at the foot of the tree.
 * It appears when the tree is formed and fades away during chaos, echoing the
 * "gift of starlight" motif.
 */
/** A diffuse warm aura behind the tree, tinted by the active theme. */
export const TreeHalo: React.FC<{ theme: Theme }> = ({ theme }) => {
  const matRef = useRef<THREE.SpriteMaterial>(null);
  const glowTexture = useMemo(() => makeGlowTexture(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => () => glowTexture.dispose(), [glowTexture]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    if (!matRef.current) return;
    matRef.current.color.lerp(tempColor.set(theme.scene.starGlow), 1 - Math.exp(-dt * 2.2));
    matRef.current.opacity = 0.15 + 0.025 * Math.sin(time * 0.8);
  });

  return (
    <sprite position={[0, 3.2, -6]} scale={[30, 30, 1]} renderOrder={-2}>
      <spriteMaterial
        ref={matRef}
        map={glowTexture}
        color={theme.scene.starGlow}
        transparent
        opacity={0.15}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </sprite>
  );
};

export const GlowGift: React.FC<GlowGiftProps> = ({
  theme,
  mode,
  position = [5.15, -4.97, 1.55],
  rotation = -0.7,
  scale = 1,
  variant = 'light',
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const glowMatRef = useRef<THREE.SpriteMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const appearRef = useRef(mode === TreeMode.FORMED ? 1 : 0);
  const glowTexture = useMemo(() => makeGlowTexture(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  const boxColorKey = variant === 'light' ? 'garlandA' : 'garlandB';
  const ribbonColorKey = variant === 'light' ? 'starGlow' : 'garlandA';

  const boxMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(theme.scene[boxColorKey]),
        roughness: 0.3,
        metalness: 0.2,
        emissive: new THREE.Color(theme.scene.starGlow),
        emissiveIntensity: 0.2,
        envMapIntensity: 1.3,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const ribbonMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(theme.scene[ribbonColorKey]),
        roughness: 0.26,
        metalness: 0.58,
        emissive: new THREE.Color(theme.scene.starGlow),
        emissiveIntensity: 0.5,
        envMapIntensity: 1.4,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(
    () => () => {
      glowTexture.dispose();
      boxMaterial.dispose();
      ribbonMaterial.dispose();
    },
    [glowTexture, boxMaterial, ribbonMaterial]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    const target = mode === TreeMode.FORMED ? 1 : 0;
    appearRef.current = THREE.MathUtils.lerp(appearRef.current, target, 1 - Math.exp(-dt * 2.0));
    const s = appearRef.current;

    const group = groupRef.current;
    if (group) {
      group.visible = s > 0.015;
      group.scale.setScalar(Math.max(0.001, s * scale));
      group.position.set(position[0], position[1] - (1 - s) * 0.8 + Math.sin(time * 1.5) * 0.025, position[2]);
      group.rotation.y = rotation + Math.sin(time * 0.45) * 0.06;
    }

    const k = 1 - Math.exp(-dt * 2.2);
    boxMaterial.color.lerp(tempColor.set(theme.scene[boxColorKey]), k);
    boxMaterial.emissive.lerp(tempColor.set(theme.scene.starGlow), k);
    ribbonMaterial.color.lerp(tempColor.set(theme.scene[ribbonColorKey]), k);
    ribbonMaterial.emissive.lerp(tempColor.set(theme.scene.starGlow), k);

    if (glowMatRef.current) glowMatRef.current.opacity = (0.46 + 0.12 * Math.sin(time * 2.2)) * s;
    if (lightRef.current) lightRef.current.intensity = (1.7 + 0.4 * Math.sin(time * 2.2)) * s;
  });

  return (
    <group ref={groupRef} position={position} scale={0.001}>
      <sprite position={[0, 0.62, -0.18]} scale={[3.5, 3.5, 1]}>
        <spriteMaterial
          ref={glowMatRef}
          map={glowTexture}
          color={theme.scene.starGlow}
          transparent
          opacity={0.46}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      {/* Satin box body & lid */}
      <mesh position={[0, 0.42, 0]} material={boxMaterial}>
        <boxGeometry args={[0.92, 0.82, 0.92]} />
      </mesh>
      <mesh position={[0, 0.78, 0]} material={boxMaterial}>
        <boxGeometry args={[0.98, 0.16, 0.98]} />
      </mesh>

      {/* Ribbon wrap */}
      <mesh position={[0, 0.44, 0.468]} material={ribbonMaterial}>
        <boxGeometry args={[0.15, 0.86, 0.02]} />
      </mesh>
      <mesh position={[0, 0.44, -0.468]} material={ribbonMaterial}>
        <boxGeometry args={[0.15, 0.86, 0.02]} />
      </mesh>
      <mesh position={[0.468, 0.44, 0]} material={ribbonMaterial}>
        <boxGeometry args={[0.02, 0.86, 0.15]} />
      </mesh>
      <mesh position={[-0.468, 0.44, 0]} material={ribbonMaterial}>
        <boxGeometry args={[0.02, 0.86, 0.15]} />
      </mesh>
      <mesh position={[0, 0.865, 0]} material={ribbonMaterial}>
        <boxGeometry args={[0.15, 0.02, 0.98]} />
      </mesh>
      <mesh position={[0, 0.865, 0]} material={ribbonMaterial}>
        <boxGeometry args={[0.98, 0.02, 0.15]} />
      </mesh>

      {/* Bow loops */}
      <mesh position={[-0.15, 1.03, 0.02]} rotation={[Math.PI / 2, 0.15, 0.55]} scale={[1, 0.66, 0.6]} material={ribbonMaterial}>
        <torusGeometry args={[0.16, 0.045, 10, 26]} />
      </mesh>
      <mesh position={[0.15, 1.03, 0.02]} rotation={[Math.PI / 2, -0.15, -0.55]} scale={[1, 0.66, 0.6]} material={ribbonMaterial}>
        <torusGeometry args={[0.16, 0.045, 10, 26]} />
      </mesh>
      <mesh position={[0, 1.04, 0.02]} material={ribbonMaterial}>
        <sphereGeometry args={[0.105, 16, 12]} />
      </mesh>

      {/* Trailing ribbon ends */}
      <mesh position={[-0.15, 0.9, 0.492]} rotation={[0, 0, 0.55]} material={ribbonMaterial}>
        <boxGeometry args={[0.085, 0.34, 0.018]} />
      </mesh>
      <mesh position={[0.15, 0.9, 0.492]} rotation={[0, 0, -0.55]} material={ribbonMaterial}>
        <boxGeometry args={[0.085, 0.34, 0.018]} />
      </mesh>

      <pointLight ref={lightRef} position={[0, 0.86, 0.7]} color={theme.scene.starGlow} intensity={1.7} distance={6.5} decay={2} />
    </group>
  );
};
