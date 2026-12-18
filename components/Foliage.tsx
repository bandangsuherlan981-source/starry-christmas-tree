import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Theme } from '../themes';
import { TreeMode } from '../types';

interface FoliageProps {
  mode: TreeMode;
  theme: Theme;
  count: number;
}

const vertexShader = `
  uniform float uTime;
  uniform float uProgress;
  uniform float uDpr;
  uniform float uHeight;
  uniform vec3 uFoliageA;
  uniform vec3 uFoliageB;
  uniform vec3 uFoliageC;
  uniform vec3 uChaos;

  attribute vec3 aChaosPos;
  attribute vec3 aTargetPos;
  attribute float aRandom;
  attribute float aTip;

  varying vec3 vColor;
  varying float vAlpha;

  float cubicInOut(float t) {
    return t < 0.5
      ? 4.0 * t * t * t
      : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  }

  void main() {
    float localProgress = clamp(uProgress * 1.22 - aRandom * 0.22, 0.0, 1.0);
    float eased = cubicInOut(localProgress);

    vec3 pos = mix(aChaosPos, aTargetPos, eased);

    // Slow stellar drift while scattered
    float chaosAmt = 1.0 - eased;
    pos.x += sin(uTime * 0.32 + aRandom * 36.0) * chaosAmt * 0.85;
    pos.y += cos(uTime * 0.27 + aRandom * 28.0) * chaosAmt * 0.85;
    pos.z += sin(uTime * 0.24 + aRandom * 19.0) * chaosAmt * 0.65;

    // Gentle breathing wind when formed
    pos.x += sin(uTime * 1.6 + pos.y * 0.72 + aRandom * 6.2831) * 0.05 * eased;
    pos.z += cos(uTime * 1.3 + pos.y * 0.62 + aRandom * 6.2831) * 0.05 * eased;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);

    float twinkle = pow(0.5 + 0.5 * sin(uTime * (1.2 + aRandom * 2.2) + aRandom * 120.0), 4.0);
    float size = 2.2 + aRandom * 2.8 + aTip * 1.9 + twinkle * 2.3;
    gl_PointSize = size * uDpr * (uHeight / 56.5) / max(6.0, -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;

    float heightMix = clamp(pos.y / 12.0, 0.0, 1.0);
    // Warm-white luminous body: petals of soft pink near the skirts, cream-white at the tips
    vec3 greenBase = mix(uFoliageA, uFoliageB, clamp(aRandom * 0.55 + heightMix * 0.24 + 0.2, 0.0, 1.0));
    greenBase = mix(greenBase, uFoliageC, clamp(aTip * 0.8 + twinkle * 0.22 + 0.08, 0.0, 1.0));

    vec3 chaosColor = uChaos * (0.55 + aRandom * 0.65);
    vColor = mix(chaosColor, greenBase, smoothstep(0.0, 1.0, eased));
    vAlpha = (0.4 + aRandom * 0.34 + aTip * 0.22) * (0.72 + twinkle * 0.44);
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float r = length(gl_PointCoord - vec2(0.5));
    if (r > 0.5) discard;
    float glow = smoothstep(0.5, 0.0, r);
    float core = exp(-r * r * 22.0);
    gl_FragColor = vec4(vColor * (0.86 + core * 0.96), vAlpha * glow * (0.62 + core * 0.5));
  }
`;

export const Foliage: React.FC<FoliageProps> = ({ mode, theme, count }) => {
  const meshRef = useRef<THREE.Points>(null);
  const progressRef = useRef(0);

  const { chaosPositions, targetPositions, randoms, tips } = useMemo(() => {
    const chaos = new Float32Array(count * 3);
    const target = new Float32Array(count * 3);
    const rnd = new Float32Array(count);
    const tip = new Float32Array(count);

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const height = 11.7;
    const maxRadius = 5.2;
    const TIERS = 6;
    const BOUGHS = 9;

    for (let i = 0; i < count; i++) {
      // Scattered constellation sphere
      const r = 8 + 21 * Math.cbrt(Math.random());
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      chaos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      chaos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) + 3.5;
      chaos[i * 3 + 2] = r * Math.cos(phi);

      // Six overlapping shingled tiers — each tier flares out into drooping,
      // ruffled boughs like a snow-laden fir, giving the silhouette its
      // soft, layered "skirt" outline instead of a plain smooth cone.
      const u = (i + 0.5) / count;
      const baseNorm = u * 0.34 + (1 - Math.sqrt(Math.max(0, 1 - u))) * 0.66;
      const yNorm = THREE.MathUtils.clamp(baseNorm + (Math.random() - 0.5) * 0.008, 0, 0.9995);
      const tierPos = yNorm * TIERS;
      const tierIndex = Math.floor(tierPos);
      const layerT = tierPos - tierIndex; // 0 at tier bottom -> 1 at tier top
      const downT = 1 - layerT; // 1 at the flared skirt rim -> 0 at the tier top
      const saw = 0.56 + 0.44 * Math.pow(downT, 0.82);
      const cone = maxRadius * (1 - yNorm * 0.97);

      const angle = i * goldenAngle + yNorm * 2.6 + tierIndex * 0.7;
      const bough = Math.pow(
        0.5 + 0.5 * Math.cos(angle * BOUGHS + tierIndex * 1.7 + downT * 1.5),
        2.2
      );
      const ruffle = 0.84 + 0.24 * bough * Math.pow(downT, 0.9);

      const shell = 0.4 + 0.6 * Math.sqrt(Math.random());
      const outer = (shell - 0.4) / 0.6; // 0 inner -> 1 outer
      const isTip = downT > 0.5 && outer > 0.72 && Math.random() < 0.42;

      let radius = cone * saw * ruffle;
      radius *= isTip ? 1.035 + Math.random() * 0.05 : shell;

      // Bough tips sag gently below the rim, overlapping the tier underneath
      const droop = 0.36 * Math.pow(downT, 2.5) * (0.3 + 0.7 * outer);
      const y = Math.min(height, 0.16 + yNorm * height - droop);

      target[i * 3] = Math.cos(angle) * radius;
      target[i * 3 + 1] = y;
      target[i * 3 + 2] = Math.sin(angle) * radius;

      rnd[i] = Math.random();
      tip[i] = isTip ? 1 : Math.max(0, Math.min(1, (outer - 0.7) / 0.3)) * (0.35 + 0.65 * Math.pow(downT, 1.3));
    }

    return { chaosPositions: chaos, targetPositions: target, randoms: rnd, tips: tip };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uDpr: { value: 1 },
      uHeight: { value: 1300 },
      uFoliageA: { value: new THREE.Color(theme.scene.foliageA) },
      uFoliageB: { value: new THREE.Color(theme.scene.foliageB) },
      uFoliageC: { value: new THREE.Color(theme.scene.foliageC) },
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
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, 1 - Math.exp(-dt * 1.55));
    material.uniforms.uProgress.value = progressRef.current;

    const k = 1 - Math.exp(-dt * 2.2);
    material.uniforms.uFoliageA.value.lerp(temp.set(theme.scene.foliageA), k);
    material.uniforms.uFoliageB.value.lerp(temp.set(theme.scene.foliageB), k);
    material.uniforms.uFoliageC.value.lerp(temp.set(theme.scene.foliageC), k);
    material.uniforms.uChaos.value.lerp(temp.set(theme.scene.chaos), k);
  });

  return (
    <points ref={meshRef} frustumCulled={false} renderOrder={1}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[chaosPositions, 3]} />
        <bufferAttribute attach="attributes-aChaosPos" args={[chaosPositions, 3]} />
        <bufferAttribute attach="attributes-aTargetPos" args={[targetPositions, 3]} />
        <bufferAttribute attach="attributes-aRandom" args={[randoms, 1]} />
        <bufferAttribute attach="attributes-aTip" args={[tips, 1]} />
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
