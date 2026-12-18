import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Theme } from '../themes';
import { TreeMode } from '../types';

interface GarlandProps {
  mode: TreeMode;
  theme: Theme;
  count?: number;
}

const RIBBONS = 4;

const vertexShader = `
  uniform float uTime;
  uniform float uProgress;
  uniform float uDpr;
  uniform float uHeight;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uChaos;

  attribute vec3 aChaosPos;
  attribute vec3 aTargetPos;
  attribute float aRandom;
  attribute float aPhase;
  attribute float aRibbon;

  varying vec3 vColor;
  varying float vBright;

  float cubicInOut(float t) {
    return t < 0.5
      ? 4.0 * t * t * t
      : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  }

  void main() {
    float localProgress = clamp(uProgress * 1.3 - aRandom * 0.22, 0.0, 1.0);
    float eased = cubicInOut(localProgress);

    vec3 target = aTargetPos;
    target.y += sin(uTime * 1.5 + aTargetPos.y * 1.05 + aRibbon * 6.2831) * 0.06;

    vec3 pos = mix(aChaosPos, target, eased);
    float chaosAmt = 1.0 - eased;
    pos.x += sin(uTime * 0.32 + aRandom * 30.0) * chaosAmt * 0.85;
    pos.y += cos(uTime * 0.28 + aRandom * 24.0) * chaosAmt * 0.85;
    pos.z += sin(uTime * 0.24 + aRandom * 21.0) * chaosAmt * 0.65;

    float wave = pow(0.5 + 0.5 * sin(aPhase * 34.0 - uTime * 2.3 + aRibbon * 6.2831), 3.2);
    float twinkle = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(uTime * 2.6 + aRandom * 50.0), 2.0);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = (1.8 + aRandom * 1.8 + wave * 8.0) * uDpr * (uHeight / 62.0) / max(6.0, -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;

    vec3 core = mix(uColorA, uColorB, clamp(0.16 + wave * 0.84, 0.0, 1.0));
    vColor = mix(uChaos, core, smoothstep(0.0, 0.55, eased));
    vBright = smoothstep(0.0, 0.3, eased) * (0.3 + wave * 2.5) * twinkle + (1.0 - eased) * 0.22;
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying float vBright;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.0, d);
    float core = exp(-d * d * 26.0);
    gl_FragColor = vec4(vColor * vBright * (0.7 + core * 1.0), soft);
  }
`;

export const Garland: React.FC<GarlandProps> = ({ mode, theme, count = 1600 }) => {
  const meshRef = useRef<THREE.Points>(null);
  const progressRef = useRef(0);

  const { chaosPositions, targetPositions, randoms, phases, ribbons } = useMemo(() => {
    const chaos = new Float32Array(count * 3);
    const target = new Float32Array(count * 3);
    const rnd = new Float32Array(count);
    const phase = new Float32Array(count);
    const ribbonAttr = new Float32Array(count);

    const perRibbon = Math.floor(count / RIBBONS);
    const total = perRibbon * RIBBONS;
    const TIERS = 6;

    for (let i = 0; i < total; i++) {
      const ribbon = i % RIBBONS;
      const j = Math.floor(i / RIBBONS);
      const t = THREE.MathUtils.clamp((j + 0.5 + (Math.random() - 0.5) * 0.9) / perRibbon, 0, 1);

      // Follow the tiered skirt silhouette so the ribbons hug every bough rim
      const yNorm = t;
      const tierPos = yNorm * TIERS;
      const downT = 1 - (tierPos - Math.floor(tierPos));
      const saw = 0.56 + 0.44 * Math.pow(downT, 0.82);
      const y = 0.32 + yNorm * 11.2;
      const angle =
        yNorm * Math.PI * 2 * 4.8 + ribbon * ((Math.PI * 2) / RIBBONS) + 0.16 * Math.sin(t * Math.PI * 6 + ribbon);
      const radius = 5.2 * (1 - yNorm * 0.97) * saw + 0.24 + Math.random() * 0.05;

      target[i * 3] = Math.cos(angle) * radius;
      target[i * 3 + 1] = y;
      target[i * 3 + 2] = Math.sin(angle) * radius;

      const r = 9 + 22 * Math.cbrt(Math.random());
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      chaos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      chaos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) + 3.5;
      chaos[i * 3 + 2] = r * Math.cos(phi);

      rnd[i] = Math.random();
      phase[i] = t;
      ribbonAttr[i] = ribbon / RIBBONS;
    }

    return { chaosPositions: chaos, targetPositions: target, randoms: rnd, phases: phase, ribbons: ribbonAttr };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uDpr: { value: 1 },
      uHeight: { value: 1300 },
      uColorA: { value: new THREE.Color(theme.scene.garlandA) },
      uColorB: { value: new THREE.Color(theme.scene.garlandB) },
      uChaos: { value: new THREE.Color(theme.scene.chaos) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const temp = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const dt = Math.min(delta, 0.05);
    const material = meshRef.current.material as THREE.ShaderMaterial;

    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uDpr.value = state.viewport.dpr;
    material.uniforms.uHeight.value = state.size.height;

    const target = mode === TreeMode.FORMED ? 1 : 0;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, 1 - Math.exp(-dt * 1.65));
    material.uniforms.uProgress.value = progressRef.current;

    const k = 1 - Math.exp(-dt * 2.2);
    material.uniforms.uColorA.value.lerp(temp.set(theme.scene.garlandA), k);
    material.uniforms.uColorB.value.lerp(temp.set(theme.scene.garlandB), k);
    material.uniforms.uChaos.value.lerp(temp.set(theme.scene.chaos), k);
  });

  return (
    <points ref={meshRef} frustumCulled={false} renderOrder={2}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[chaosPositions, 3]} />
        <bufferAttribute attach="attributes-aChaosPos" args={[chaosPositions, 3]} />
        <bufferAttribute attach="attributes-aTargetPos" args={[targetPositions, 3]} />
        <bufferAttribute attach="attributes-aRandom" args={[randoms, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
        <bufferAttribute attach="attributes-aRibbon" args={[ribbons, 1]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};
