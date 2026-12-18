import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Theme } from '../themes';
import { TreeMode } from '../types';

/* -------------------------------------------------------------------------- */
/*  Backdrop — a deep, softly glowing night sky dome                          */
/* -------------------------------------------------------------------------- */

const backdropVertex = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const backdropFragment = `
  uniform vec3 uTop;
  uniform vec3 uBottom;
  uniform vec3 uHorizon;
  uniform vec3 uMountainFar;
  uniform vec3 uMountainNear;
  uniform vec3 uMountainSnow;
  uniform float uTime;
  varying vec3 vDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  // Seamless periodic alpine ridge: 1 - |sin| gives crisp, pointed peaks
  // while every angular frequency stays integer so the panorama wraps cleanly.
  float ridge(float az, float seed) {
    float r = 0.0;
    r += 0.105 * pow(1.0 - abs(sin(az * 2.0 + seed * 0.9)), 1.35);
    r += 0.068 * pow(1.0 - abs(sin(az * 5.0 + seed * 1.3 + 0.6)), 1.5);
    r += 0.036 * pow(1.0 - abs(sin(az * 11.0 + seed * 2.2 + 1.0)), 1.45);
    r += 0.018 * pow(1.0 - abs(sin(az * 21.0 + seed * 3.1 + 0.3)), 1.35);
    r += 0.008 * pow(1.0 - abs(sin(az * 39.0 + seed * 4.7)), 1.25);
    return r;
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    float az = atan(d.x, -d.z);

    // Deep winter night sky
    vec3 sky = mix(uBottom, uTop, smoothstep(-0.08, 0.72, h));
    float band = exp(-pow((h - 0.012) * 4.8, 2.0));
    sky += uHorizon * band * 0.3;

    // Soft winter moon at the upper-left of the opening view
    vec2 moonDelta = vec2(az + 2.88, h - 0.32);
    float moonHalo = exp(-dot(moonDelta, moonDelta) / 0.02);
    float moonDisc = exp(-dot(moonDelta, moonDelta) / 0.0016);
    vec3 moonColor = mix(uHorizon, vec3(1.0, 0.95, 0.98), 0.78);
    sky += moonColor * moonHalo * 0.2 + moonColor * moonDisc * 1.15;

    // Sparse twinkling star field above the horizon
    vec2 starUv = vec2(az * 52.0, h * 120.0);
    vec2 starCell = floor(starUv);
    vec2 starF = fract(starUv) - 0.5;
    float starRnd = hash21(starCell);
    float starPoint = step(0.93, starRnd) * smoothstep(0.22, 0.0, length(starF + (vec2(hash21(starCell + 3.1), hash21(starCell + 7.7)) - 0.5) * 0.3));
    float starTwinkle = 0.55 + 0.45 * sin(uTime * (1.0 + starRnd * 2.5) + starRnd * 60.0);
    sky += vec3(0.82, 0.88, 1.0) * starPoint * starTwinkle * 0.8 * smoothstep(0.06, 0.22, h);

    vec3 col = sky;

    // Far ridge — hazy snow-capped alpine range with lit / shaded faces
    float farRidge = -0.04 + ridge(az, 1.4) * 1.0;
    if (h < farRidge) {
      float depth = clamp((farRidge - h) / max(farRidge + 0.075, 0.001), 0.0, 1.0);
      float snowNoise = noise2(vec2(az * 26.0, h * 60.0)) * 0.58 + noise2(vec2(az * 70.0, h * 130.0)) * 0.42;
      float snowMask = smoothstep(0.8, 1.1, (1.0 - depth) * 0.95 + snowNoise * 0.26 - 0.05);
      float slope = ridge(az + 0.035, 1.4) - ridge(az - 0.035, 1.4);
      float faceLight = clamp(0.5 + slope * 20.0, 0.0, 1.0);
      vec3 farCol = mix(uMountainFar, uMountainSnow, snowMask * 0.84);
      farCol *= mix(0.72, 1.1, faceLight);
      farCol = mix(farCol, uMountainFar * 0.62, smoothstep(0.2, 1.0, depth) * 0.7);
      farCol = mix(farCol, uHorizon, 0.07 + 0.12 * depth);
      col = mix(col, farCol, smoothstep(-0.003, 0.003, farRidge - h));
    }

    // Near ridge — darker, crisper foothills framing the tree
    float nearRidge = -0.055 + ridge(az + 0.55, 3.7) * 0.78;
    if (h < nearRidge) {
      float depth = clamp((nearRidge - h) / max(nearRidge + 0.085, 0.001), 0.0, 1.0);
      float snowNoise = noise2(vec2(az * 31.0 + 9.0, h * 70.0)) * 0.56 + noise2(vec2(az * 78.0, h * 150.0)) * 0.44;
      float snowMask = smoothstep(0.86, 1.12, (1.0 - depth) * 0.94 + snowNoise * 0.24 - 0.06);
      float slope = ridge(az + 0.035 + 0.55, 3.7) - ridge(az - 0.035 + 0.55, 3.7);
      float faceLight = clamp(0.5 + slope * 20.0, 0.0, 1.0);
      vec3 nearCol = mix(uMountainNear, uMountainSnow, snowMask * 0.58);
      nearCol *= mix(0.74, 1.06, faceLight);
      nearCol = mix(nearCol, uMountainNear * 0.56, smoothstep(0.18, 0.95, depth) * 0.78);
      nearCol = mix(nearCol, uHorizon * 0.5, 0.05 + 0.14 * depth);
      col = mix(col, nearCol, smoothstep(-0.0025, 0.0025, nearRidge - h));
    }

    // Low atmospheric haze along the horizon
    float haze = exp(-pow((h + 0.02) * 9.0, 2.0));
    col = mix(col, uHorizon * 0.8, haze * 0.2);

    // Subtle dithering to prevent banding
    col += (hash21(gl_FragCoord.xy + floor(uTime * 2.0)) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const Backdrop: React.FC<{ theme: Theme }> = ({ theme }) => {
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(theme.scene.bgTop) },
      uBottom: { value: new THREE.Color(theme.scene.bgBottom) },
      uHorizon: { value: new THREE.Color(theme.scene.horizon) },
      uMountainFar: { value: new THREE.Color(theme.scene.mountainFar) },
      uMountainNear: { value: new THREE.Color(theme.scene.mountainNear) },
      uMountainSnow: { value: new THREE.Color(theme.scene.mountainSnow) },
      uTime: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const temp = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const k = 1 - Math.exp(-Math.min(delta, 0.05) * 2.2);
    uniforms.uTop.value.lerp(temp.set(theme.scene.bgTop), k);
    uniforms.uBottom.value.lerp(temp.set(theme.scene.bgBottom), k);
    uniforms.uHorizon.value.lerp(temp.set(theme.scene.horizon), k);
    uniforms.uMountainFar.value.lerp(temp.set(theme.scene.mountainFar), k);
    uniforms.uMountainNear.value.lerp(temp.set(theme.scene.mountainNear), k);
    uniforms.uMountainSnow.value.lerp(temp.set(theme.scene.mountainSnow), k);
    uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <mesh scale={95} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[1, 40, 28]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
        uniforms={uniforms}
        vertexShader={backdropVertex}
        fragmentShader={backdropFragment}
      />
    </mesh>
  );
};

/* -------------------------------------------------------------------------- */
/*  Snowfall — GPU animated drifting snow with depth-of-field bokeh           */
/* -------------------------------------------------------------------------- */

const snowVertex = `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uDpr;
  uniform float uHeight;
  attribute vec3 aSeed;
  varying float vAlpha;
  varying float vFlake;

  void main() {
    float speed = 0.55 + aSeed.x * 1.15;
    float y = mod(position.y - uTime * speed, 30.0) - 6.0;
    float t = uTime * (0.35 + aSeed.x * 0.3) + aSeed.y * 6.2831;
    vec3 p = vec3(
      position.x + sin(t) * 0.9 + sin(uTime * 0.18 + position.y * 0.3) * 0.5,
      y,
      position.z + cos(t * 0.8) * 0.6
    );
    float flake = step(0.92, aSeed.y);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (1.9 + aSeed.z * 3.1 + flake * 7.5) * uDpr * (uHeight / 34.2) / max(8.0, -mv.z);
    gl_Position = projectionMatrix * mv;
    float edge = smoothstep(-6.0, -4.4, y) * smoothstep(24.0, 21.0, y);
    vFlake = flake;
    vAlpha = (0.44 + aSeed.z * 0.46) * edge * uOpacity;
  }
`;

const snowFragment = `
  uniform vec3 uColor;
  varying float vAlpha;
  varying float vFlake;
  void main() {
    vec2 p = gl_PointCoord - vec2(0.5);
    float d = length(p);
    if (d > 0.5) discard;
    if (vFlake > 0.5) {
      // Stylised six-armed snow crystal for the larger flakes
      float ang = atan(p.y, p.x);
      float rad = d * 2.0;
      float armA = pow(abs(cos(ang * 3.0)), 16.0) * smoothstep(1.0, 0.08, rad);
      float armB = pow(abs(cos(ang * 3.0 + 0.5236)), 22.0) * smoothstep(0.55, 0.04, rad) * 0.7;
      float core = exp(-rad * rad * 18.0);
      float f = max(armA, armB) * 0.85 + core;
      if (f < 0.03) discard;
      gl_FragColor = vec4(uColor, f * vAlpha);
    } else {
      float soft = smoothstep(0.5, 0.06, d);
      gl_FragColor = vec4(uColor, soft * soft * vAlpha);
    }
  }
`;

export const Snowfall: React.FC<{ active: boolean; theme: Theme; count?: number }> = ({ active, theme, count = 900 }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const opacityRef = useRef(active ? 1 : 0);

  const { positions, seeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 42;
      pos[i * 3 + 1] = Math.random() * 30;
      pos[i * 3 + 2] = -12 + Math.random() * 26;
      seed[i * 3] = Math.random();
      seed[i * 3 + 1] = Math.random();
      seed[i * 3 + 2] = Math.random();
    }
    return { positions: pos, seeds: seed };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: active ? 1 : 0 },
      uDpr: { value: 1 },
      uHeight: { value: 1300 },
      uColor: { value: new THREE.Color(theme.scene.snow) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const temp = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    opacityRef.current = THREE.MathUtils.lerp(opacityRef.current, active ? 1 : 0, 1 - Math.exp(-dt * 2.4));
    uniforms.uOpacity.value = opacityRef.current;
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uDpr.value = state.viewport.dpr;
    uniforms.uHeight.value = state.size.height;
    uniforms.uColor.value.lerp(temp.set(theme.scene.snow), 1 - Math.exp(-dt * 2));
    if (pointsRef.current) pointsRef.current.visible = opacityRef.current > 0.01;
  });

  return (
    <points ref={pointsRef} frustumCulled={false} renderOrder={2}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 3]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={snowVertex}
        fragmentShader={snowFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

/* -------------------------------------------------------------------------- */
/*  FloorGlow — dark mirrored floor pool with luminous ripples                */
/* -------------------------------------------------------------------------- */

const floorVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const floorFragment = `
  uniform vec3 uBase;
  uniform vec3 uGlow;
  uniform float uTime;
  uniform float uFormed;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float floorNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec2 c = (vUv - 0.5) * 60.0;
    float r = length(c);
    float alpha = 1.0 - smoothstep(17.0, 28.0, r);
    if (alpha <= 0.001) discard;

    vec3 col = mix(uBase * 0.52, uBase, smoothstep(26.0, 4.0, r));

    // Velvet-like mottled crimson ground
    float velvet = floorNoise(c * 0.55) * 0.6 + floorNoise(c * 1.7 + 7.0) * 0.4;
    col *= 0.82 + 0.36 * velvet;
    col += uGlow * exp(-r * r / 46.0) * 0.18 * uFormed;

    // Thin concentric ripples of light radiating from the foot of the tree
    float rings = 0.0;
    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      float rr = 6.0 + fi * 0.74;
      float w = 0.045 + fi * 0.006;
      float amp = 0.62 * exp(-fi * 0.2);
      rings += exp(-pow((r - rr) / w, 2.0)) * amp;
    }
    float ringPulse = 0.84 + 0.16 * sin(uTime * 1.05 - r * 1.7);
    col += uGlow * rings * ringPulse * uFormed;

    float wave = mod(uTime * 0.42, 4.2);
    col += uGlow * exp(-pow((r - 5.3 - wave) / 0.26, 2.0)) * 0.14 * uFormed * (1.0 - wave / 4.2);

    float grain = hash(floor(c * 3.0));
    col *= 0.96 + 0.04 * grain;
    gl_FragColor = vec4(col, alpha * 0.98);
  }
`;

export const FloorGlow: React.FC<{ theme: Theme; mode: TreeMode }> = ({ theme, mode }) => {
  const formedRef = useRef(mode === TreeMode.FORMED ? 1 : 0);
  const uniforms = useMemo(
    () => ({
      uBase: { value: new THREE.Color(theme.scene.floor) },
      uGlow: { value: new THREE.Color(theme.scene.floorGlow) },
      uTime: { value: 0 },
      uFormed: { value: mode === TreeMode.FORMED ? 1 : 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const temp = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-dt * 2.2);
    formedRef.current = THREE.MathUtils.lerp(formedRef.current, mode === TreeMode.FORMED ? 1 : 0, 1 - Math.exp(-dt * 1.8));
    uniforms.uFormed.value = formedRef.current;
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uBase.value.lerp(temp.set(theme.scene.floor), k);
    uniforms.uGlow.value.lerp(temp.set(theme.scene.floorGlow), k);
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -5.04, 0]} renderOrder={-1} frustumCulled={false}>
      <planeGeometry args={[60, 60]} />
      <shaderMaterial
        vertexShader={floorVertex}
        fragmentShader={floorFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};
