import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Foliage } from './Foliage';
import { Garland } from './Garland';
import { Ornaments } from './Ornaments';
import { Polaroids } from './Polaroids';
import { TreeStar } from './TreeStar';
import { Backdrop, FloorGlow, Snowfall } from './Atmosphere';
import { Fireworks } from './Fireworks';
import { MeteorShower } from './MeteorShower';
import { WishHeart } from './WishHeart';
import { GlowGift, TreeHalo } from './GlowGift';
import { TreeMode } from '../types';
import { Theme } from '../themes';

export interface HandPositionState {
  x: number;
  y: number;
  detected: boolean;
}

interface ExperienceProps {
  mode: TreeMode;
  active: boolean;
  handPositionRef: { current: HandPositionState };
  handDetected: boolean;
  uploadedPhotos: string[];
  twoHandsDetected: boolean;
  onClosestPhotoChange?: (photoUrl: string | null) => void;
  theme: Theme;
  snowOn: boolean;
  fireworksTrigger: number;
  meteorTrigger: number;
  wishTrigger: number;
}

const TARGET_Y = 2.9;
const INTRO_DURATION = 2.4;

const END_POSITION = new THREE.Vector3(0, 4.8, 23.5);
const START_POSITION = new THREE.Vector3(7.8, 7.2, 29.2);
const START_TARGET = new THREE.Vector3(0, 3.8, 0);
const END_TARGET = new THREE.Vector3(0, TARGET_Y, 0);

export const Experience: React.FC<ExperienceProps> = ({
  mode,
  active,
  handPositionRef,
  handDetected,
  uploadedPhotos,
  twoHandsDetected,
  onClosestPhotoChange,
  theme,
  snowOn,
  fireworksTrigger,
  meteorTrigger,
  wishTrigger,
}) => {
  const controlsRef = useRef<any>(null);
  const introRef = useRef({ active: false, t: 0 });
  const [introDone, setIntroDone] = useState(false);
  const targetVec = useMemo(() => new THREE.Vector3(0, TARGET_Y, 0), []);

  // Cinematic dolly-in every time the scene becomes active
  useEffect(() => {
    if (!active) {
      introRef.current.active = false;
      return;
    }

    introRef.current = { active: true, t: 0 };
    setIntroDone(false);

    const controls = controlsRef.current;
    if (controls) {
      controls.object.position.copy(START_POSITION);
      controls.target.copy(START_TARGET);
      controls.update();
    }

    const timer = window.setTimeout(() => {
      introRef.current.active = false;
      introRef.current.t = 1;
      const activeControls = controlsRef.current;
      if (activeControls) {
        activeControls.object.position.copy(END_POSITION);
        activeControls.target.copy(END_TARGET);
        activeControls.update();
      }
      setIntroDone(true);
    }, INTRO_DURATION * 1000);

    return () => window.clearTimeout(timer);
  }, [active]);

  useFrame((state, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const dt = Math.min(delta, 0.05);

    // 1. Camera intro
    if (active && introRef.current.active) {
      introRef.current.t = Math.min(1, introRef.current.t + dt / INTRO_DURATION);
      const t = introRef.current.t;
      const eased = 1 - Math.pow(1 - t, 4);
      state.camera.position.lerpVectors(START_POSITION, END_POSITION, eased);
      controls.target.lerpVectors(START_TARGET, END_TARGET, eased);
      controls.update();
      return;
    }

    // 2. Hand-driven orbit
    const hand = handPositionRef.current;
    if (active && hand.detected) {
      const targetAzimuth = (hand.x - 0.5) * Math.PI * 2.2;
      const minPolar = Math.PI * 0.25;
      const maxPolar = Math.PI * 0.53;
      const yFraction = THREE.MathUtils.clamp((hand.y - 0.14) / 0.46, 0, 1);
      const targetPolar = minPolar + yFraction * (maxPolar - minPolar);

      const currentAzimuth = controls.getAzimuthalAngle();
      const currentPolar = controls.getPolarAngle();

      let azimuthDiff = targetAzimuth - currentAzimuth;
      while (azimuthDiff > Math.PI) azimuthDiff -= Math.PI * 2;
      while (azimuthDiff < -Math.PI) azimuthDiff += Math.PI * 2;

      const smooth = 1 - Math.exp(-dt * 6.5);
      const newAzimuth = currentAzimuth + azimuthDiff * smooth;
      const newPolar = currentPolar + (targetPolar - currentPolar) * smooth;

      const radius = controls.getDistance();
      const x = radius * Math.sin(newPolar) * Math.sin(newAzimuth);
      const y = TARGET_Y + radius * Math.cos(newPolar);
      const z = radius * Math.sin(newPolar) * Math.cos(newAzimuth);

      controls.object.position.set(x, y, z);
      controls.target.copy(END_TARGET);
      controls.update();
    }
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={targetVec}
        enablePan={false}
        minPolarAngle={Math.PI * 0.2}
        maxPolarAngle={Math.PI * 0.54}
        minDistance={11}
        maxDistance={36}
        enableDamping
        dampingFactor={0.06}
        rotateSpeed={0.55}
        zoomSpeed={0.7}
        autoRotate={active && introDone && !handDetected}
        autoRotateSpeed={0.32}
      />

      {/* Locally rendered studio environment — no network HDRI required */}
      <Environment key={theme.id} resolution={256} frames={1} background={false}>
        <color attach="background" args={[theme.scene.envBg]} />
        <Lightformer form="rect" intensity={3.2} color={theme.scene.star} position={[7, 8, 6]} scale={[10, 10, 1]} />
        <Lightformer form="ring" intensity={2.2} color={theme.scene.floorGlow} position={[-7, 4, -5]} scale={6} />
        <Lightformer form="rect" intensity={1.4} color={theme.scene.foliageB} position={[0, -4, 6]} scale={[14, 4, 1]} />
        <Lightformer form="rect" intensity={1.3} color={theme.scene.garlandA} position={[0, 9, -8]} scale={[12, 5, 1]} />
      </Environment>

      <ambientLight intensity={0.38} color={theme.scene.horizon} />
      <spotLight position={[9, 15, 10]} angle={0.42} penumbra={1} intensity={2.5} color={theme.scene.star} />
      <pointLight position={[-9, 4, -6]} intensity={1.5} color={theme.scene.floorGlow} />
      <pointLight position={[0, 2, 8]} intensity={0.65} color={theme.scene.garlandA} />

      <Backdrop theme={theme} />
      <TreeHalo theme={theme} />
      <FloorGlow theme={theme} mode={mode} />
      <Snowfall active={active && snowOn} theme={theme} />

      <group position={[0, -5, 0]}>
        <Foliage mode={mode} theme={theme} count={24000} />
        <Garland mode={mode} theme={theme} count={1600} />
        <Ornaments mode={mode} count={160} theme={theme} />
        <Polaroids
          mode={mode}
          uploadedPhotos={uploadedPhotos}
          twoHandsDetected={active && twoHandsDetected}
          onClosestPhotoChange={onClosestPhotoChange}
          theme={theme}
        />
        <TreeStar mode={mode} theme={theme} />
      </group>

      <GlowGift theme={theme} mode={mode} position={[5.15, -4.97, 1.55]} rotation={-0.7} scale={1.22} />
      <GlowGift
        theme={theme}
        mode={mode}
        position={[-5.05, -4.97, 1.2]}
        rotation={0.78}
        scale={0.95}
        variant="rose"
      />
      <Fireworks trigger={fireworksTrigger} theme={theme} />
      <MeteorShower trigger={meteorTrigger} theme={theme} />
      <WishHeart trigger={wishTrigger} theme={theme} />

      <EffectComposer enableNormalPass={false} multisampling={0}>
        <Bloom luminanceThreshold={0.8} mipmapBlur intensity={0.74} radius={0.64} />
        <Vignette eskil={false} offset={0.16} darkness={0.72} />
        <Noise opacity={0.022} blendFunction={BlendFunction.OVERLAY} />
      </EffectComposer>
    </>
  );
};
