import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Theme } from '../themes';

interface MeteorSpec {
  id: number;
  start: [number, number, number];
  velocity: [number, number, number];
  length: number;
  width: number;
  delay: number;
  life: number;
  tailColor: string;
  headColor: string;
}

interface MeteorShowerProps {
  trigger: number;
  theme: Theme;
}

const meteorVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const meteorFragment = `
  uniform float uFade;
  uniform vec3 uTail;
  uniform vec3 uHead;
  varying vec2 vUv;

  void main() {
    float along = vUv.x;
    float across = abs(vUv.y - 0.5) * 2.0;
    float body = pow(along, 2.6) * (1.0 - smoothstep(0.15, 1.0, across));
    float head = exp(-pow((along - 0.95) * 9.0, 2.0)) * (1.0 - smoothstep(0.0, 1.0, across));
    vec3 col = mix(uTail, uHead, clamp(body * 1.25, 0.0, 1.0));
    float alpha = (body * 0.85 + head * 1.1) * uFade;
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(col * (0.85 + head * 1.6), alpha);
  }
`;

const Meteor: React.FC<{ spec: MeteorSpec; onDone: (id: number) => void }> = ({ spec, onDone }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const ageRef = useRef(0);
  const doneRef = useRef(false);
  const startVec = useMemo(() => new THREE.Vector3(...spec.start), [spec]);
  const velocityVec = useMemo(() => new THREE.Vector3(...spec.velocity), [spec]);
  const rotationZ = useMemo(() => Math.atan2(spec.velocity[1], spec.velocity[0]), [spec]);
  const uniforms = useMemo(
    () => ({
      uFade: { value: 0 },
      uTail: { value: new THREE.Color(spec.tailColor) },
      uHead: { value: new THREE.Color(spec.headColor) },
    }),
    [spec]
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    ageRef.current += dt;
    const t = ageRef.current - spec.delay;
    const mesh = meshRef.current;
    const material = matRef.current;

    if (!mesh || !material) return;

    if (t < 0) {
      mesh.visible = false;
      return;
    }
    if (t >= spec.life) {
      mesh.visible = false;
      if (!doneRef.current) {
        doneRef.current = true;
        onDone(spec.id);
      }
      return;
    }

    mesh.visible = true;
    mesh.position.copy(startVec).addScaledVector(velocityVec, t);

    const progress = t / spec.life;
    const fadeIn = THREE.MathUtils.smoothstep(progress, 0.0, 0.1);
    const fadeOut = 1 - THREE.MathUtils.smoothstep(progress, 0.55, 1.0);
    material.uniforms.uFade.value = fadeIn * fadeOut;
    mesh.scale.setScalar(0.8 + Math.min(1, progress * 5) * 0.2);
  });

  return (
    <mesh ref={meshRef} rotation={[0, 0, rotationZ]} visible={false} frustumCulled={false} renderOrder={4}>
      <planeGeometry args={[spec.length, spec.width]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={meteorVertex}
        fragmentShader={meteorFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
};

export const MeteorShower: React.FC<MeteorShowerProps> = ({ trigger, theme }) => {
  const [meteors, setMeteors] = useState<MeteorSpec[]>([]);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    if (!trigger) return;
    const t = themeRef.current;
    const list: MeteorSpec[] = [];
    const count = 18;

    for (let i = 0; i < count; i++) {
      const fromLeft = i % 2 === 0;
      const startX = fromLeft ? -(9 + Math.random() * 8) : 9 + Math.random() * 8;
      const startY = 7.6 + Math.random() * 6.4;
      const startZ = 0.5 + Math.random() * 5.2;
      const dirX = fromLeft ? 1 : -1;
      const dir = new THREE.Vector3(
        dirX * (0.78 + Math.random() * 0.22),
        -(0.62 + Math.random() * 0.34),
        -0.06 - Math.random() * 0.06
      ).normalize();
      const speed = 17 + Math.random() * 11;

      list.push({
        id: i,
        start: [startX, startY, startZ],
        velocity: [dir.x * speed, dir.y * speed, dir.z * speed],
        length: 2.6 + Math.random() * 3.4,
        width: 0.07 + Math.random() * 0.08,
        delay: i * 0.085 + Math.random() * 0.12,
        life: 0.95 + Math.random() * 0.55,
        tailColor: t.scene.garlandB,
        headColor: '#ffffff',
      });
    }

    setMeteors(list);
  }, [trigger]);

  const handleDone = (id: number) => {
    setMeteors((prev) => prev.filter((m) => m.id !== id));
  };

  return (
    <group>
      {meteors.map((spec) => (
        <Meteor key={`${trigger}-${spec.id}`} spec={spec} onDone={handleDone} />
      ))}
    </group>
  );
};
