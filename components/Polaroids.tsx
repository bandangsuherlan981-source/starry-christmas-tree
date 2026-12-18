import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeMode } from '../types';
import { Theme } from '../themes';

interface PolaroidsProps {
  mode: TreeMode;
  uploadedPhotos: string[];
  twoHandsDetected: boolean;
  onClosestPhotoChange?: (photoUrl: string | null) => void;
  theme: Theme;
}

interface PhotoData {
  id: number;
  url: string;
  chaosPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  speed: number;
}

let labelTextureCache: THREE.CanvasTexture | null = null;

function getLabelTexture(): THREE.CanvasTexture {
  if (labelTextureCache) return labelTextureCache;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 96);
    ctx.font = 'italic 500 42px Georgia, "Times New Roman", "Songti SC", "STSong", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#46372d';
    ctx.fillText('Happy Memories', 256, 50);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  labelTextureCache = texture;
  return texture;
}

const PolaroidItem: React.FC<{ data: PhotoData; mode: TreeMode; accent: string }> = ({ data, mode, accent }) => {
  const groupRef = useRef<THREE.Group>(null);
  const swayRef = useRef<THREE.Group>(null);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [error, setError] = useState(false);
  const swayOffset = useMemo(() => Math.random() * 100, []);
  const tempVec = useMemo(() => new THREE.Vector3(), []);
  const tempObj = useMemo(() => new THREE.Object3D(), []);
  const cameraPos = useMemo(() => new THREE.Vector3(0, 8.8, 21), []);
  const labelTexture = useMemo(() => getLabelTexture(), []);

  useEffect(() => {
    let cancelled = false;
    let loadedTexture: THREE.Texture | null = null;
    setTexture(null);
    setError(false);

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      data.url,
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        loadedTexture = tex;
        setTexture(tex);
        setError(false);
      },
      undefined,
      (err) => {
        if (cancelled) return;
        console.warn(`Failed to load image: ${data.url.slice(0, 80)}`, err);
        setError(true);
      }
    );

    return () => {
      cancelled = true;
      if (loadedTexture) loadedTexture.dispose();
    };
  }, [data.url]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const isFormed = mode === TreeMode.FORMED;
    const time = state.clock.elapsedTime;

    // 1. Position
    tempVec.copy(isFormed ? data.targetPos : data.chaosPos);
    if (!isFormed) {
      tempVec.x += Math.sin(time * 0.55 + swayOffset * 1.3) * 0.18;
      tempVec.y += Math.sin(time * 0.85 + swayOffset) * 0.26;
    }
    groupRef.current.position.lerp(tempVec, 1 - Math.exp(-dt * data.speed));

    // 2. Orientation
    tempObj.position.copy(groupRef.current.position);
    if (isFormed) {
      tempObj.lookAt(0, groupRef.current.position.y, 0);
      tempObj.rotateY(Math.PI);
    } else {
      tempObj.lookAt(cameraPos);
    }
    groupRef.current.quaternion.slerp(tempObj.quaternion, 1 - Math.exp(-dt * (isFormed ? 3.2 : 2.2)));

    // 3. Gentle physical sway on the inner group (never accumulates)
    if (swayRef.current) {
      const targetZ = Math.sin(time * (isFormed ? 1.7 : 1.1) + swayOffset) * (isFormed ? 0.055 : 0.045);
      const targetX = Math.cos(time * 1.3 + swayOffset * 0.7) * (isFormed ? 0.035 : 0.05);
      const k = 1 - Math.exp(-dt * 2.4);
      swayRef.current.rotation.z = THREE.MathUtils.lerp(swayRef.current.rotation.z, targetZ, k);
      swayRef.current.rotation.x = THREE.MathUtils.lerp(swayRef.current.rotation.x, targetX, k);
    }
  });

  return (
    <group ref={groupRef}>
      <group ref={swayRef}>
        {/* Suspension thread */}
        <mesh position={[0, 1.45, -0.06]}>
          <cylinderGeometry args={[0.006, 0.006, 1.4, 6]} />
          <meshStandardMaterial color={accent} metalness={1} roughness={0.25} envMapIntensity={1.4} transparent opacity={0.65} />
        </mesh>

        {/* Paper backing */}
        <mesh>
          <boxGeometry args={[1.2, 1.5, 0.026]} />
          <meshStandardMaterial
            color="#f6f1e7"
            roughness={0.78}
            metalness={0.04}
            emissive="#4a4034"
            emissiveIntensity={0.32}
          />
        </mesh>

        {/* Photo */}
        <mesh position={[0, 0.15, 0.029]}>
          <planeGeometry args={[1.0, 1.0]} />
          {texture && !error ? (
            <meshStandardMaterial
              map={texture}
              roughness={0.86}
              metalness={0}
              emissive="#ffffff"
              emissiveMap={texture}
              emissiveIntensity={0.62}
              toneMapped={true}
            />
          ) : (
            <meshStandardMaterial color={error ? '#4b2420' : '#bdb5a6'} roughness={0.9} />
          )}
        </mesh>

        {/* Golden clip */}
        <mesh position={[0, 0.72, 0.03]}>
          <boxGeometry args={[0.16, 0.055, 0.055]} />
          <meshStandardMaterial color={accent} metalness={1} roughness={0.2} envMapIntensity={1.5} />
        </mesh>

        {/* Handwritten caption */}
        <mesh position={[0, -0.57, 0.03]}>
          <planeGeometry args={[1.02, 0.19]} />
          <meshBasicMaterial map={labelTexture} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
};

export const Polaroids: React.FC<PolaroidsProps> = ({
  mode,
  uploadedPhotos,
  twoHandsDetected,
  onClosestPhotoChange,
  theme,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const lastEmittedRef = useRef<string | null>(null);
  const tempWorld = useMemo(() => new THREE.Vector3(), []);
  const accent = theme.cssVars['--accent'];

  const photoData = useMemo(() => {
    if (uploadedPhotos.length === 0) return [];

    const data: PhotoData[] = [];
    const count = uploadedPhotos.length;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i++) {
      const yNorm = 0.16 + ((i + 0.5) / count) * 0.66;
      const y = yNorm * 11.6 + 0.35;
      const r = 5.12 * (1 - y / 12) + 0.5;
      const theta = i * goldenAngle + 0.8;
      const targetPos = new THREE.Vector3(r * Math.cos(theta), y, r * Math.sin(theta));

      const angle = (i / count) * Math.PI * 2 + 0.5;
      const orbitRadius = 6.2 + ((i * 37) % 100) / 100 * 3.8;
      const chaosPos = new THREE.Vector3(
        Math.cos(angle) * orbitRadius * 1.15,
        2.6 + ((i * 53) % 100) / 100 * 6.2,
        Math.sin(angle) * orbitRadius * 0.82 + 2.2
      );

      data.push({
        id: i,
        url: uploadedPhotos[i],
        chaosPos,
        targetPos,
        speed: 1.35 + (((i * 29) % 100) / 100) * 1.15,
      });
    }
    return data;
  }, [uploadedPhotos]);

  // Report the photo closest to the camera when both hands are raised
  useFrame((state) => {
    const callback = onClosestPhotoChange;
    if (twoHandsDetected && groupRef.current && photoData.length > 0) {
      const cameraPos = state.camera.position;
      let minDistance = Infinity;
      let closestIndex = 0;

      const children = groupRef.current.children;
      for (let i = 0; i < Math.min(children.length, photoData.length); i++) {
        children[i].getWorldPosition(tempWorld);
        const distance = tempWorld.distanceToSquared(cameraPos);
        if (distance < minDistance) {
          minDistance = distance;
          closestIndex = i;
        }
      }

      const url = uploadedPhotos[closestIndex] ?? null;
      if (url && lastEmittedRef.current !== url) {
        lastEmittedRef.current = url;
        callback?.(url);
      }
    } else if (lastEmittedRef.current !== null) {
      lastEmittedRef.current = null;
      callback?.(null);
    }
  });

  return (
    <group ref={groupRef}>
      {photoData.map((data) => (
        <PolaroidItem key={data.id} data={data} mode={mode} accent={accent} />
      ))}
    </group>
  );
};
