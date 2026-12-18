import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeMode } from '../types';
import { Theme } from '../themes';

interface OrnamentsProps {
  mode: TreeMode;
  count: number;
  theme: Theme;
}

type OrnamentType = 'ball' | 'gift' | 'light';

interface InstanceData {
  chaosPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  type: OrnamentType;
  scale: number;
  speed: number;
  colorIndex: number;
  seed: number;
}

export const Ornaments: React.FC<OrnamentsProps> = ({ mode, count, theme }) => {
  const ballsRef = useRef<THREE.InstancedMesh>(null);
  const giftsRef = useRef<THREE.InstancedMesh>(null);
  const lightsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  const { ballsData, giftsData, lightsData } = useMemo(() => {
    const _balls: InstanceData[] = [];
    const _gifts: InstanceData[] = [];
    const _lights: InstanceData[] = [];

    const maxRadius = 5.2;
    const TIERS = 6;

    for (let i = 0; i < count; i++) {
      const rnd = Math.random();
      let type: OrnamentType = 'ball';
      if (rnd > 0.87) type = 'light';
      else if (rnd > 0.76) type = 'gift';

      // Hang ornaments on the surface of the tiered skirt silhouette
      const y = 2.7 + Math.pow(Math.random(), 1.05) * 8.85;
      const yNorm = THREE.MathUtils.clamp((y - 0.16) / 11.7, 0, 0.999);
      const tierPos = yNorm * TIERS;
      const downT = 1 - (tierPos - Math.floor(tierPos));
      const saw = 0.56 + 0.44 * Math.pow(downT, 0.82);
      const theta = y * 1.65 + Math.random() * Math.PI * 2;
      const r = maxRadius * (1 - yNorm * 0.97) * saw + 0.16 + Math.random() * 0.1;
      const targetPos = new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);

      const cR = 13 + Math.random() * 16;
      const cTheta = Math.random() * Math.PI * 2;
      const cPhi = Math.acos(2 * Math.random() - 1);
      const chaosPos = new THREE.Vector3(
        cR * Math.sin(cPhi) * Math.cos(cTheta),
        cR * Math.sin(cPhi) * Math.sin(cTheta) + 3.5,
        cR * Math.cos(cPhi)
      );

      let scale: number;
      if (type === 'light') scale = 0.045 + Math.random() * 0.028;
      else if (type === 'gift') scale = 0.13 + Math.random() * 0.07;
      else scale = 0.095 + Math.random() * 0.07;

      const data: InstanceData = {
        chaosPos,
        targetPos,
        type,
        scale,
        speed: 1.55 + Math.random() * 1.3,
        colorIndex: Math.floor(Math.random() * 97),
        seed: Math.random() * 100,
      };

      if (type === 'ball') _balls.push(data);
      else if (type === 'gift') _gifts.push(data);
      else _lights.push(data);
    }

    return { ballsData: _balls, giftsData: _gifts, lightsData: _lights };
  }, [count]);

  // Place all instances in their scattered positions on mount so there is no pop-in
  useLayoutEffect(() => {
    const groups: Array<{ ref: React.RefObject<THREE.InstancedMesh | null>; data: InstanceData[] }> = [
      { ref: ballsRef, data: ballsData },
      { ref: giftsRef, data: giftsData },
      { ref: lightsRef, data: lightsData },
    ];

    groups.forEach(({ ref, data }) => {
      if (!ref.current) return;
      data.forEach((d, i) => {
        dummy.position.copy(d.chaosPos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(d.scale);
        dummy.updateMatrix();
        ref.current!.setMatrixAt(i, dummy.matrix);
      });
      ref.current.instanceMatrix.needsUpdate = true;
    });
  }, [ballsData, giftsData, lightsData, dummy]);

  // Sync instance colours with the active theme
  useLayoutEffect(() => {
    const apply = (
      ref: React.RefObject<THREE.InstancedMesh | null>,
      data: InstanceData[],
      palette: string[],
      brightness = 1
    ) => {
      if (!ref.current || palette.length === 0) return;
      data.forEach((d, i) => {
        tempColor.set(palette[d.colorIndex % palette.length]).multiplyScalar(brightness);
        ref.current!.setColorAt(i, tempColor);
      });
      if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    };

    apply(ballsRef, ballsData, theme.scene.ballPalette, 1.05);
    apply(giftsRef, giftsData, theme.scene.giftPalette, 0.98);
    apply(lightsRef, lightsData, theme.scene.lightPalette, 1.12);
  }, [ballsData, giftsData, lightsData, theme, tempColor]);

  useFrame((state, delta) => {
    const isFormed = mode === TreeMode.FORMED;
    const time = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    const updateMesh = (
      ref: React.RefObject<THREE.InstancedMesh | null>,
      data: InstanceData[]
    ) => {
      if (!ref.current) return;

      for (let i = 0; i < data.length; i++) {
        const d = data[i];
        const dest = isFormed ? d.targetPos : d.chaosPos;

        ref.current.getMatrixAt(i, dummy.matrix);
        dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);

        dummy.position.lerp(dest, 1 - Math.exp(-dt * d.speed));

        if (isFormed) {
          dummy.position.y += Math.sin(time * 1.7 + d.seed) * 0.012;
        }

        if (d.type === 'gift') {
          dummy.rotation.x += dt * (isFormed ? 0.35 : 0.7);
          dummy.rotation.y += dt * (isFormed ? 0.22 : 0.5);
          dummy.rotation.z = Math.sin(d.seed) * 0.2;
        } else if (d.type === 'light') {
          const pulse = 1 + Math.sin(time * 4.4 + d.seed * 2.3) * 0.22 + (isFormed ? 0.16 : 0);
          dummy.scale.setScalar(d.scale * pulse);
        } else {
          dummy.scale.setScalar(d.scale);
        }

        dummy.updateMatrix();
        ref.current.setMatrixAt(i, dummy.matrix);
      }
      ref.current.instanceMatrix.needsUpdate = true;
    };

    updateMesh(ballsRef, ballsData);
    updateMesh(giftsRef, giftsData);
    updateMesh(lightsRef, lightsData);
  });

  return (
    <>
      {/* Glossy baubles */}
      <instancedMesh ref={ballsRef} args={[undefined, undefined, Math.max(1, ballsData.length)]} frustumCulled={false}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshStandardMaterial roughness={0.2} metalness={0.5} envMapIntensity={1.4} />
      </instancedMesh>

      {/* Gift boxes */}
      <instancedMesh ref={giftsRef} args={[undefined, undefined, Math.max(1, giftsData.length)]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.32} metalness={0.25} envMapIntensity={1.1} />
      </instancedMesh>

      {/* Fairy lights */}
      <instancedMesh ref={lightsRef} args={[undefined, undefined, Math.max(1, lightsData.length)]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
    </>
  );
};
