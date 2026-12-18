import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeMode } from '../types';
import { Theme } from '../themes';

interface TreeStarProps {
  mode: TreeMode;
  theme: Theme;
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
    gradient.addColorStop(0.18, 'rgba(255,255,255,0.72)');
    gradient.addColorStop(0.45, 'rgba(255,255,255,0.2)');
    gradient.addColorStop(0.75, 'rgba(255,255,255,0.045)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeFlareTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(size / 2, size / 2);

    // Soft core bloom
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, 72);
    core.addColorStop(0, 'rgba(255,255,255,0.95)');
    core.addColorStop(0.25, 'rgba(255,255,255,0.5)');
    core.addColorStop(0.6, 'rgba(255,240,248,0.12)');
    core.addColorStop(1, 'rgba(255,240,248,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 72, 0, Math.PI * 2);
    ctx.fill();

    // Four-point star-burst rays
    const drawRay = (angle: number, length: number, thickness: number, alpha: number) => {
      ctx.save();
      ctx.rotate(angle);
      ctx.scale(length, thickness);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 124);
      g.addColorStop(0, `rgba(255,255,255,${alpha})`);
      g.addColorStop(0.3, `rgba(255,246,252,${alpha * 0.55})`);
      g.addColorStop(0.7, `rgba(255,225,242,${alpha * 0.14})`);
      g.addColorStop(1, 'rgba(255,225,242,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 124, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawRay(0, 1, 0.036, 0.95);
    drawRay(Math.PI / 2, 1, 0.036, 0.95);
    drawRay(Math.PI / 4, 0.62, 0.026, 0.55);
    drawRay(-Math.PI / 4, 0.62, 0.026, 0.55);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export const TreeStar: React.FC<TreeStarProps> = ({ mode, theme }) => {
  const starRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const meshMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const haloMatRef = useRef<THREE.SpriteMaterial>(null);
  const flareMatRef = useRef<THREE.SpriteMaterial>(null);

  const glowTexture = useMemo(() => makeGlowTexture(), []);
  const flareTexture = useMemo(() => makeFlareTexture(), []);
  React.useEffect(
    () => () => {
      glowTexture.dispose();
      flareTexture.dispose();
    },
    [glowTexture, flareTexture]
  );

  const starShape = useMemo(() => {
    const shape = new THREE.Shape();
    const outerRadius = 0.72;
    const innerRadius = 0.29;
    const points = 5;
    for (let i = 0; i < points * 2; i++) {
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }, []);

  const extrudeSettings = useMemo(
    () => ({
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 3,
    }),
    []
  );

  const formedPos = useMemo(() => new THREE.Vector3(0, 13, 0), []);
  const chaosPos = useMemo(() => new THREE.Vector3(7.5, 15.5, -3), []);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    if (!starRef.current) return;
    const dt = Math.min(delta, 0.05);
    const isFormed = mode === TreeMode.FORMED;
    const time = state.clock.elapsedTime;

    if (isFormed) {
      targetPos.copy(formedPos);
      targetPos.y += Math.sin(time * 1.8) * 0.09;
    } else {
      targetPos.copy(chaosPos);
      targetPos.x += Math.sin(time * 0.35) * 0.8;
      targetPos.y += Math.cos(time * 0.3) * 0.5;
    }
    starRef.current.position.lerp(targetPos, 1 - Math.exp(-dt * 1.8));

    if (isFormed) {
      starRef.current.rotation.z += dt * 0.35;
      starRef.current.rotation.x = THREE.MathUtils.lerp(starRef.current.rotation.x, 0, 1 - Math.exp(-dt * 2));
      starRef.current.rotation.y = THREE.MathUtils.lerp(starRef.current.rotation.y, 0, 1 - Math.exp(-dt * 2));
    } else {
      starRef.current.rotation.x += dt * 1.7;
      starRef.current.rotation.y += dt * 2.3;
      starRef.current.rotation.z += dt * 0.6;
    }

    const pulse = 1.7 + Math.sin(time * 3.0) * 0.4;
    if (lightRef.current) lightRef.current.intensity = pulse;

    const k = 1 - Math.exp(-dt * 2.2);
    if (meshMatRef.current) {
      meshMatRef.current.color.lerp(tempColor.set(theme.scene.star), k);
      meshMatRef.current.emissive.lerp(tempColor.set(theme.scene.starGlow), k);
    }
    if (haloMatRef.current) haloMatRef.current.color.lerp(tempColor.set(theme.scene.starGlow), k);
    if (flareMatRef.current) {
      flareMatRef.current.color.lerp(tempColor.set(theme.scene.star), k);
      flareMatRef.current.rotation = time * 0.06;
    }
  });

  return (
    <group ref={starRef} position={[7.5, 15.5, -3]}>
      <mesh scale={0.92}>
        <extrudeGeometry args={[starShape, extrudeSettings]} />
        <meshStandardMaterial
          ref={meshMatRef}
          color={theme.scene.star}
          emissive={theme.scene.starGlow}
          emissiveIntensity={1.65}
          metalness={0.9}
          roughness={0.12}
          toneMapped={false}
        />
      </mesh>

      {/* Four-point star-burst flare */}
      <sprite scale={[5.8, 5.8, 1]} position={[0, 0, 0.1]}>
        <spriteMaterial
          ref={flareMatRef}
          map={flareTexture}
          color={theme.scene.star}
          transparent
          opacity={0.92}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      {/* Soft volumetric halo */}
      <sprite scale={[4.6, 4.6, 1]} position={[0, 0, -0.25]}>
        <spriteMaterial
          ref={haloMatRef}
          map={glowTexture}
          color={theme.scene.starGlow}
          transparent
          opacity={0.22}
          depthWrite={false}
          depthTest={true}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      <sprite scale={[2.2, 2.2, 1]} position={[0, 0, -0.15]}>
        <spriteMaterial
          map={glowTexture}
          color={theme.scene.star}
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      <pointLight ref={lightRef} color={theme.scene.starGlow} intensity={1.7} distance={10} decay={2} />
    </group>
  );
};
