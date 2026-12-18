import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { GestureAction, TreeMode } from '../types';

interface GestureControllerProps {
  currentMode: TreeMode;
  onModeChange: (mode: TreeMode) => void;
  onHandPosition?: (x: number, y: number, detected: boolean) => void;
  onTwoHandsDetected?: (detected: boolean) => void;
  onAction?: (action: GestureAction) => void;
  accentColor?: string;
  hidden?: boolean;
}

interface Landmark {
  x: number;
  y: number;
  z: number;
}

type GestureName = 'none' | 'fist' | 'open' | 'victory' | 'index' | 'ok' | 'three';
type CameraState = 'loading' | 'ready' | 'denied' | 'unavailable';

const HOLD_FRAMES = 7;
const ONE_SHOT_COOLDOWN = 1000;
const NEUTRAL_RELEASE_FRAMES = 8;

const CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];

const GESTURE_LABELS: Record<GestureName, string> = {
  none: '等待手势…',
  fist: '握拳 · 聚合成树',
  open: '张开 · 星光散落',
  victory: '剪刀手 · 烟花绽放',
  index: '单指 · 流星雨',
  ok: 'OK · 心愿星河',
  three: '三指 · 切换主题',
};

const ACTION_MAP: Partial<Record<GestureName, GestureAction>> = {
  victory: 'fireworks',
  index: 'meteor',
  ok: 'wish',
  three: 'theme',
};

function distance3(a: Landmark, b: Landmark, aspect: number): number {
  const dx = (a.x - b.x) * aspect;
  const dy = a.y - b.y;
  const dz = (a.z - b.z) * aspect;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function jointAngle(a: Landmark, b: Landmark, c: Landmark, aspect: number): number {
  const v1x = (a.x - b.x) * aspect;
  const v1y = a.y - b.y;
  const v1z = (a.z - b.z) * aspect;
  const v2x = (c.x - b.x) * aspect;
  const v2y = c.y - b.y;
  const v2z = (c.z - b.z) * aspect;
  const len1 = Math.sqrt(v1x * v1x + v1y * v1y + v1z * v1z);
  const len2 = Math.sqrt(v2x * v2x + v2y * v2y + v2z * v2z);
  if (len1 < 1e-6 || len2 < 1e-6) return 0;
  const cos = (v1x * v2x + v1y * v2y + v1z * v2z) / (len1 * len2);
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

function isFingerExtended(
  lm: Landmark[],
  joints: [number, number, number, number],
  wrist: Landmark,
  aspect: number
): boolean {
  const [mcp, pip, dip, tip] = joints;
  const angleA = jointAngle(lm[mcp], lm[pip], lm[dip], aspect);
  const angleB = jointAngle(lm[pip], lm[dip], lm[tip], aspect);
  const bend = (angleA + angleB) / 2;
  const tipDistance = distance3(lm[tip], wrist, aspect);
  const pipDistance = distance3(lm[pip], wrist, aspect);
  return bend > 148 && tipDistance > pipDistance * 1.05;
}

function classifyGesture(lm: Landmark[], aspect: number): GestureName {
  const wrist = lm[0];
  const palmSize = distance3(lm[0], lm[9], aspect);
  if (palmSize < 0.02) return 'none';

  const index = isFingerExtended(lm, [5, 6, 7, 8], wrist, aspect);
  const middle = isFingerExtended(lm, [9, 10, 11, 12], wrist, aspect);
  const ring = isFingerExtended(lm, [13, 14, 15, 16], wrist, aspect);
  const pinky = isFingerExtended(lm, [17, 18, 19, 20], wrist, aspect);

  const core = Number(index) + Number(middle) + Number(ring) + Number(pinky);
  const pinchDistance = distance3(lm[4], lm[8], aspect);

  // OK sign: thumb and index tips touch, remaining three fingers open
  if (pinchDistance < palmSize * 0.42 && middle && ring && pinky) return 'ok';
  if (index && middle && ring && pinky) return 'open';
  if (core === 0) return 'fist';
  if (index && middle && ring && !pinky) return 'three';
  if (index && middle && !ring && !pinky) return 'victory';
  if (index && !middle && !ring && !pinky) return 'index';
  return 'none';
}

export const GestureController: React.FC<GestureControllerProps> = ({
  currentMode,
  onModeChange,
  onHandPosition,
  onTwoHandsDetected,
  onAction,
  accentColor = '#E2C275',
  hidden = false,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraState, setCameraState] = useState<CameraState>('loading');
  const [caption, setCaption] = useState('正在唤醒摄像头…');

  const callbacksRef = useRef({ onModeChange, onHandPosition, onTwoHandsDetected, onAction });
  callbacksRef.current = { onModeChange, onHandPosition, onTwoHandsDetected, onAction };

  const modeRef = useRef(currentMode);
  modeRef.current = currentMode;

  const accentRef = useRef(accentColor);
  accentRef.current = accentColor;

  const captionRef = useRef(caption);
  const cameraStateRef = useRef<CameraState>('loading');

  useEffect(() => {
    let cancelled = false;
    let handLandmarker: HandLandmarker | null = null;
    let stream: MediaStream | null = null;
    let animationFrameId = 0;
    let lastVideoTime = -1;
    let lastDetectionAt = 0;
    let lastTwoHands = false;
    let hadHands = false;

    const hold: { name: GestureName; count: number } = { name: 'none', count: 0 };
    let neutralFrames = NEUTRAL_RELEASE_FRAMES;
    let consumed: GestureName | null = null;
    let lastOneShotAt = 0;
    let lastMode: TreeMode = modeRef.current;
    const smoothed = { x: 0.5, y: 0.5, initialized: false };

    const updateCaption = (text: string) => {
      if (captionRef.current !== text) {
        captionRef.current = text;
        setCaption(text);
      }
    };

    const updateCameraState = (next: CameraState) => {
      if (cameraStateRef.current !== next) {
        cameraStateRef.current = next;
        setCameraState(next);
      }
    };

    const drawHands = (allHands: Landmark[][], video: HTMLVideoElement) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = video.videoWidth;
      const h = video.videoHeight;
      if (!w || !h) return;

      if (allHands.length === 0) {
        if (hadHands) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          hadHands = false;
        }
        return;
      }

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      hadHands = true;
      ctx.clearRect(0, 0, w, h);

      const accent = accentRef.current;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      allHands.forEach((lm, handIndex) => {
        const alpha = handIndex === 0 ? 1 : 0.72;
        ctx.globalAlpha = alpha;

        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(2, w * 0.006);
        ctx.shadowColor = accent;
        ctx.shadowBlur = 8;
        CONNECTIONS.forEach(([a, b]) => {
          ctx.beginPath();
          ctx.moveTo(lm[a].x * w, lm[a].y * h);
          ctx.lineTo(lm[b].x * w, lm[b].y * h);
          ctx.stroke();
        });

        ctx.shadowBlur = 0;
        lm.forEach((point, idx) => {
          const isTip = idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20;
          ctx.beginPath();
          ctx.arc(point.x * w, point.y * h, isTip ? w * 0.011 : w * 0.006, 0, Math.PI * 2);
          ctx.fillStyle = isTip ? '#fff8e6' : accent;
          ctx.fill();
          if (isTip) {
            ctx.lineWidth = Math.max(1, w * 0.0024);
            ctx.strokeStyle = 'rgba(0,0,0,0.45)';
            ctx.stroke();
          }
        });

        const palmX = ((lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) / 5) * w;
        const palmY = ((lm[0].y + lm[5].y + lm[9].y + lm[13].y + lm[17].y) / 5) * h;
        ctx.globalAlpha = 0.58 * alpha;
        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(2, w * 0.004);
        ctx.beginPath();
        ctx.arc(palmX, palmY, w * 0.028, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.9 * alpha;
        ctx.beginPath();
        ctx.arc(palmX, palmY, w * 0.009, 0, Math.PI * 2);
        ctx.fillStyle = '#fff8e6';
        ctx.fill();
      });

      ctx.restore();
    };

    const resetGestureState = () => {
      hold.name = 'none';
      hold.count = 0;
      neutralFrames = NEUTRAL_RELEASE_FRAMES;
      consumed = null;
    };

    const predict = () => {
      const video = videoRef.current;
      if (!handLandmarker || !video || video.readyState < 2 || video.videoWidth === 0) return;

      const now = performance.now();
      if (video.currentTime === lastVideoTime) return;
      if (now - lastDetectionAt < 28) return;
      lastVideoTime = video.currentTime;
      lastDetectionAt = now;

      let result;
      try {
        result = handLandmarker.detectForVideo(video, now);
      } catch {
        return;
      }

      const allHands = (result.landmarks || []) as unknown as Landmark[][];
      drawHands(allHands, video);

      const twoHands = allHands.length >= 2;
      if (twoHands !== lastTwoHands) {
        lastTwoHands = twoHands;
        callbacksRef.current.onTwoHandsDetected?.(twoHands);
      }

      if (allHands.length === 0) {
        resetGestureState();
        callbacksRef.current.onHandPosition?.(0.5, 0.5, false);
        updateCaption('等待手掌入镜…');
        return;
      }

      const aspect = video.videoWidth / video.videoHeight;
      const lm = allHands[0];
      const gesture = classifyGesture(lm, aspect);

      // Mirrored palm position so it matches what the user sees in the preview
      const palmX = (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) / 5;
      const palmY = (lm[0].y + lm[5].y + lm[9].y + lm[13].y + lm[17].y) / 5;
      const mirroredX = 1 - palmX;
      if (!smoothed.initialized) {
        smoothed.x = mirroredX;
        smoothed.y = palmY;
        smoothed.initialized = true;
      } else {
        smoothed.x += (mirroredX - smoothed.x) * 0.32;
        smoothed.y += (palmY - smoothed.y) * 0.32;
      }
      callbacksRef.current.onHandPosition?.(smoothed.x, smoothed.y, true);

      if (gesture === 'none') {
        hold.name = 'none';
        hold.count = 0;
        neutralFrames++;
        if (neutralFrames >= NEUTRAL_RELEASE_FRAMES) consumed = null;
        updateCaption('手掌已入镜 · 等待手势');
        return;
      }

      neutralFrames = 0;
      if (hold.name === gesture) hold.count++;
      else {
        hold.name = gesture;
        hold.count = 1;
      }

      if (consumed && gesture !== consumed && hold.count >= HOLD_FRAMES && now - lastOneShotAt > ONE_SHOT_COOLDOWN) {
        consumed = null;
      }

      updateCaption(GESTURE_LABELS[gesture]);

      if (hold.count < HOLD_FRAMES) return;

      if (gesture === 'open' && lastMode !== TreeMode.CHAOS) {
        lastMode = TreeMode.CHAOS;
        callbacksRef.current.onModeChange(TreeMode.CHAOS);
      } else if (gesture === 'fist' && lastMode !== TreeMode.FORMED) {
        lastMode = TreeMode.FORMED;
        callbacksRef.current.onModeChange(TreeMode.FORMED);
      } else {
        const action = ACTION_MAP[gesture];
        if (action && consumed !== gesture && now - lastOneShotAt > ONE_SHOT_COOLDOWN) {
          consumed = gesture;
          lastOneShotAt = now;
          callbacksRef.current.onAction?.(action);
        }
      }
    };

    const init = async () => {
      // 1. Camera
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('getUserMedia unavailable');
        updateCameraState('loading');
        updateCaption('正在唤醒摄像头…');

        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: false,
        });

        if (cancelled) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = mediaStream;

        const video = videoRef.current;
        if (!video) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = mediaStream;
        await new Promise<void>((resolve) => {
          if (video.readyState >= 2) resolve();
          else video.onloadeddata = () => resolve();
        });
        if (cancelled) return;
        try {
          await video.play();
        } catch {
          // muted autoplay is normally allowed; ignore transient play errors
        }
        if (cancelled) return;

        updateCameraState('ready');
        updateCaption('加载手势模型…');
      } catch (error) {
        console.warn('Webcam permission unavailable, gesture control disabled:', error);
        if (!cancelled) {
          updateCameraState('denied');
          updateCaption('摄像头未开启 · 可用鼠标与按钮');
        }
        return;
      }

      // 2. Hand Landmarker (local WASM & local model first, CDN fallback)
      try {
        let vision;
        try {
          vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
        } catch (localError) {
          console.warn('Local MediaPipe WASM failed, falling back to CDN:', localError);
          vision = await FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm'
          );
        }
        if (cancelled) return;

        const createLandmarker = (delegate: 'GPU' | 'CPU') =>
          HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/models/hand_landmarker.task',
              delegate,
            },
            runningMode: 'VIDEO',
            numHands: 2,
          });

        let landmarker: HandLandmarker;
        try {
          landmarker = await createLandmarker('GPU');
        } catch (gpuError) {
          console.warn('MediaPipe GPU delegate failed, trying CPU:', gpuError);
          landmarker = await createLandmarker('CPU');
        }

        if (cancelled) {
          try {
            landmarker.close();
          } catch {
            // ignore
          }
          return;
        }
        handLandmarker = landmarker;
        updateCaption('等待手掌入镜…');

        const loop = () => {
          if (cancelled) return;
          predict();
          animationFrameId = requestAnimationFrame(loop);
        };
        animationFrameId = requestAnimationFrame(loop);
      } catch (error) {
        console.warn('Hand landmarker unavailable, gesture control disabled:', error);
        if (!cancelled) {
          updateCameraState('unavailable');
          updateCaption('手势不可用 · 鼠标与按钮仍可互动');
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationFrameId);
      if (stream) stream.getTracks().forEach((track) => track.stop());
      const video = videoRef.current;
      if (video) {
        video.onloadeddata = null;
        video.srcObject = null;
      }
      if (handLandmarker) {
        try {
          handLandmarker.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const isReady = cameraState === 'ready';

  return (
    <div className={`gesture-dock ${hidden ? 'is-hidden' : ''}`} aria-hidden={hidden}>
      <div className="gesture-frame">
        <div className="gesture-badge">
          <span className={`gesture-badge__dot ${isReady ? 'is-live' : ''}`} />
          AI 手势追踪
        </div>

        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`gesture-video ${isReady ? 'is-visible' : ''}`}
        />
        <canvas ref={canvasRef} className="gesture-canvas" />

        {!isReady && (
          <div className="gesture-state">
            {cameraState === 'loading' && (
              <>
                <span className="gesture-spinner" />
                <span>正在唤醒摄像头…</span>
              </>
            )}
            {cameraState === 'denied' && (
              <>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h11A2.5 2.5 0 0 1 20 8.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 15.5z" />
                  <path d="M9 10.5v3M15 10.5v3" />
                  <path d="M3 3l18 18" />
                </svg>
                <strong>摄像头未开启</strong>
                <span>允许摄像头权限即可用手势操控；也可直接拖拽与点击按钮。</span>
              </>
            )}
            {cameraState === 'unavailable' && (
              <>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3l1.7 5.1L19 10l-5.3 1.9L12 17l-1.7-5.1L5 10l5.3-1.9z" />
                </svg>
                <strong>手势模型暂不可用</strong>
                <span>鼠标拖拽与全部按钮互动仍然有效。</span>
              </>
            )}
          </div>
        )}
      </div>

      <div className="gesture-caption">
        <span className="gesture-caption__dot" />
        <span className="gesture-caption__text">{caption}</span>
      </div>
    </div>
  );
};
