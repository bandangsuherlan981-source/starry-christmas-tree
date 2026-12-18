import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Theme } from '../themes';

interface WishHeartProps {
  trigger: number;
  theme: Theme;
}

const HEART_COUNT = 280;

const vertexShader = `
  uniform float uAge;
  uniform float uDpr;
  uniform vec3 uOrigin;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  attribute vec3 aTargetPos;
  attribute vec3 aScatterPos;
  attribute float aSeed;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float t = max(uAge - aSeed * 0.28, 0.0);
    float form = smoothstep(0.0, 1.0, clamp(t / 0.95, 0.0, 1.0));
    form = 1.0 - pow(1.0 - form, 3.0);

    vec3 target = aTargetPos;
    target.x *= 0.95 + 0.05 * sin(uAge * 3.0 + aSeed * 6.2831);
    target.y += 0.055 * sin(uAge * 2.2 + aSeed * 9.0);
    float rise = max(0.0, uAge - 1.65) * 0.42;

    vec3 pos = mix(aScatterPos, target, form);
    pos.y += rise + sin(uAge * 2.0 + aSeed * 20.0) * 0.05 * form;
    pos = uOrigin + pos;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float twinkle = pow(0.5 + 0.5 * sin(uAge * (3.6 + aSeed * 5.0) + aSeed * 90.0), 2.0);
    gl_PointSize = (3.0 + aSeed * 3.2 + twinkle * 2.8) * uDpr * (24.0 / max(6.0, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;

    vColor = mix(uColorA, uColorB, aSeed);
    vColor = mix(vColor, vec3(1.0), twinkle * 0.35);
    float appear = smoothstep(0.0, 0.3, uAge);
    float fade = 1.0 - smoothstep(3.25, 4.25, uAge);
    vAlpha = (0.5 + aSeed * 0.5) * (0.55 + twinkle * 0.45) * appear * fade * step(0.0001, fade);
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.02, d);
    float core = exp(-d * d * 28.0);
    gl_FragColor = vec4(vColor * (0.85 + core * 1.1), vAlpha * (soft * 0.5 + core * 0.9));
  }
`;

const HeartBurst: React.FC<{ id: number; colors: string[]; onDone: (id: number) => void }> = ({ id, colors, onDone }) => {
  const doneRef = useRef(false);

  const { geometry, uniforms } = useMemo(() => {
    const positions = new Float32Array(HEART_COUNT * 3);
    const targets = new Float32Array(HEART_COUNT * 3);
    const scatters = new Float32Array(HEART_COUNT * 3);
    const seeds = new Float32Array(HEART_COUNT);
    const scale = 0.152;

    for (let i = 0; i < HEART_COUNT; i++) {
      const t = (i / HEART_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.05;
      const inner = i % 5 === 0;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      const k = inner ? 0.58 : 0.96 + Math.random() * 0.06;

      targets[i * 3] = hx * scale * k + (Math.random() - 0.5) * 0.06;
      targets[i * 3 + 1] = hy * scale * k + 0.82 + (Math.random() - 0.5) * 0.06;
      targets[i * 3 + 2] = (Math.random() - 0.5) * 0.24;

      const theta = Math.random() * Math.PI * 2;
      const radius = 3.2 + Math.random() * 4.6;
      scatters[i * 3] = Math.cos(theta) * radius * 1.3;
      scatters[i * 3 + 1] = (Math.random() - 0.5) * 8.5;
      scatters[i * 3 + 2] = Math.sin(theta) * radius * 0.7 - 1.0;

      seeds[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aTargetPos', new THREE.BufferAttribute(targets, 3));
    geo.setAttribute('aScatterPos', new THREE.BufferAttribute(scatters, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    return {
      geometry: geo,
      uniforms: {
        uAge: { value: 0 },
        uDpr: { value: 1 },
        uOrigin: { value: new THREE.Vector3(0, 4.8, 3.0) },
        uColorA: { value: new THREE.Color(colors[0]) },
        uColorB: { value: new THREE.Color(colors[1] ?? colors[0]) },
      },
    };
  }, [colors]);

  React.useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    uniforms.uAge.value += dt;
    uniforms.uDpr.value = state.viewport.dpr;
    if (uniforms.uAge.value > 4.35 && !doneRef.current) {
      doneRef.current = true;
      onDone(id);
    }
  });

  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={7}>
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

export const WishHeart: React.FC<WishHeartProps> = ({ trigger, theme }) => {
  const [active, setActive] = useState<{ id: number; colors: string[] } | null>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  React.useEffect(() => {
    if (!trigger) return;
    setActive({ id: trigger, colors: [...themeRef.current.scene.heart] });
  }, [trigger]);

  if (!active) return null;

  return (
    <HeartBurst
      key={active.id}
      id={active.id}
      colors={active.colors}
      onDone={(id) => setActive((current) => (current && current.id === id ? null : current))}
    />
  );
};
