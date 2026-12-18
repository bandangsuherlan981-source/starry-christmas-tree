import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Theme } from '../themes';

interface FireworkBurst {
  id: number;
  position: [number, number, number];
  colors: string[];
  count: number;
  seed: number;
}

interface FireworksProps {
  trigger: number;
  theme: Theme;
}

const vertexShader = `
  uniform float uAge;
  uniform float uDpr;
  uniform vec3 uOrigin;
  uniform float uDrag;
  uniform float uGravity;

  attribute vec3 aVel;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aSeed;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float t = max(uAge - aSeed * 0.1, 0.0);
    float k = uDrag + aSeed * 0.35;

    // Drag-integrated outward travel
    float disp = (1.0 - exp(-k * t)) / k;
    vec3 pos = uOrigin + aVel * disp;
    pos.y += 0.5 * uGravity * t * t * (0.55 + aSeed * 0.5);
    pos.x += sin(t * 2.0 + aSeed * 30.0) * 0.08 * t;

    float twinkle = 0.62 + 0.38 * sin(t * (16.0 + aSeed * 20.0) + aSeed * 90.0);
    float fade = smoothstep(3.9, 1.45, uAge);
    float pop = exp(-uAge * 5.5);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float shrink = 1.0 - 0.42 * smoothstep(0.35, 2.8, t);
    gl_PointSize = aSize * shrink * uDpr * (32.0 / max(6.0, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;

    vColor = aColor * (0.9 + twinkle * 0.55) + vec3(1.0, 0.86, 0.62) * pop * 0.9;
    vAlpha = fade * (0.55 + twinkle * 0.45) * step(0.0001, t) * step(0.0001, fade);
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float halo = smoothstep(0.5, 0.02, d);
    float core = exp(-d * d * 34.0);
    gl_FragColor = vec4(vColor * (0.85 + core * 1.15), vAlpha * (halo * 0.45 + core));
  }
`;

const Burst: React.FC<{ burst: FireworkBurst; onDone: (id: number) => void }> = ({ burst, onDone }) => {
  const doneRef = useRef(false);

  const { geometry, uniforms } = useMemo(() => {
    const count = burst.count;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    const palette = burst.colors.map((hex) => new THREE.Color(hex));
    const white = new THREE.Color('#ffffff');

    for (let i = 0; i < count; i++) {
      const u = Math.random() * 2 - 1;
      const theta = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.max(0, 1 - u * u));
      const dx = r * Math.cos(theta);
      const dy = u;
      const dz = r * Math.sin(theta);

      const shell = Math.random() < 0.62 ? 1 : 0.42 + Math.random() * 0.36;
      const speed = (3.6 + Math.random() * 3.7) * shell;

      velocities[i * 3] = dx * speed;
      velocities[i * 3 + 1] = dy * speed + 0.45;
      velocities[i * 3 + 2] = dz * speed;

      const color = palette[i % palette.length].clone();
      color.lerp(white, Math.random() * 0.28);
      color.multiplyScalar(0.9 + Math.random() * 0.45);

      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;

      sizes[i] = 4.4 + Math.random() * 5.6;
      seeds[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aVel', new THREE.BufferAttribute(velocities, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    return {
      geometry: geo,
      uniforms: {
        uAge: { value: 0 },
        uDpr: { value: 1 },
        uOrigin: { value: new THREE.Vector3(...burst.position) },
        uDrag: { value: 1.45 },
        uGravity: { value: -2.65 },
      },
    };
  }, [burst]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    uniforms.uAge.value += dt;
    uniforms.uDpr.value = state.viewport.dpr;
    if (uniforms.uAge.value > 4.0 && !doneRef.current) {
      doneRef.current = true;
      onDone(burst.id);
    }
  });

  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={6}>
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

export const Fireworks: React.FC<FireworksProps> = ({ trigger, theme }) => {
  const [bursts, setBursts] = useState<FireworkBurst[]>([]);
  const idRef = useRef(0);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    if (!trigger) return;
    const timers: number[] = [];
    const totalBursts = 3;

    for (let i = 0; i < totalBursts; i++) {
      const timer = window.setTimeout(() => {
        const t = themeRef.current;
        const palette = t.scene.fireworks[Math.floor(Math.random() * t.scene.fireworks.length)];
        const side = i % 2 === 0 ? -1 : 1;
        const position: [number, number, number] = [
          side * (2.8 + Math.random() * 5.6),
          5.3 + Math.random() * 4.0,
          -1.4 + Math.random() * 4.4,
        ];
        const id = ++idRef.current;
        setBursts((prev) => [
          ...prev,
          {
            id,
            position,
            colors: palette,
            count: 150 + Math.floor(Math.random() * 50),
            seed: Math.random(),
          },
        ]);
      }, i * 370);
      timers.push(timer);
    }

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [trigger]);

  const handleDone = useCallback((id: number) => {
    setBursts((prev) => prev.filter((burst) => burst.id !== id));
  }, []);

  return (
    <group>
      {bursts.map((burst) => (
        <Burst key={burst.id} burst={burst} onDone={handleDone} />
      ))}
    </group>
  );
};
