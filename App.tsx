import React, { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Experience, HandPositionState } from './components/Experience';
import { UIOverlay } from './components/UIOverlay';
import { GestureController } from './components/GestureController';
import { GreetingCard } from './components/GreetingCard';
import { CloseIcon, HeartIcon, StarIcon } from './components/Icons';
import { CardData, GestureAction, TreeMode } from './types';
import { THEMES } from './themes';
import { musicEngine } from './utils/audio';
import { downloadPoster } from './utils/poster';
import { isValidShareId, loadLocalShare } from './utils/localShare';

type Phase = 'card' | 'opening' | 'scene';

const CARD_STORAGE_KEY = 'starry-xmas-card-v1';
const THEME_STORAGE_KEY = 'starry-xmas-theme-v1';
const MUSIC_STORAGE_KEY = 'starry-xmas-music-v1';
const MAX_PHOTOS = 22;

const DEFAULT_CARD: CardData = {
  recipient: '亲爱的你',
  message: '愿今夜的星光，\n落在你的眉间与心上。\n愿你所念皆如愿，所行化坦途。',
  sender: '一位想念你的人',
};

const WISHES = [
  '愿你所念皆如愿，所行化坦途。',
  '愿今夜的星光，恰好落在你的心上。',
  '愿你三冬暖，愿你春不寒，愿你天黑有灯、下雨有伞。',
  '愿所有美好如期而至，所有幸运不期而遇。',
  '愿你在新的一年里，眼里有光，心中有爱，脚下有远方。',
  '愿平安喜乐常伴左右，愿温柔与好运都奔你而来。',
  '愿每一个认真生活的人，都被这个世界温柔以待。',
  '愿你此后的每一天，都有值得期待的惊喜。',
];

function loadStoredCard(): CardData {
  try {
    const raw = localStorage.getItem(CARD_STORAGE_KEY);
    if (!raw) return DEFAULT_CARD;
    const stored = JSON.parse(raw) as Partial<CardData> | null;
    if (!stored || typeof stored !== 'object') return DEFAULT_CARD;
    return {
      recipient: typeof stored.recipient === 'string' ? stored.recipient : DEFAULT_CARD.recipient,
      message: typeof stored.message === 'string' ? stored.message : DEFAULT_CARD.message,
      sender: typeof stored.sender === 'string' ? stored.sender : DEFAULT_CARD.sender,
    };
  } catch {
    return DEFAULT_CARD;
  }
}

function loadStoredThemeIndex(): number {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    const found = THEMES.findIndex((item) => item.id === stored);
    return found >= 0 ? found : 0;
  } catch {
    return 0;
  }
}

function loadStoredMusicOn(): boolean {
  try {
    return localStorage.getItem(MUSIC_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown, errorInfo: unknown) {
    console.error('Error loading 3D scene:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <div className="error-fallback__card">
            <span className="error-fallback__icon">
              <StarIcon />
            </span>
            <h2>星光暂时隐入了云层</h2>
            <p>3D 场景加载时遇到了一点问题，请重新点亮这棵圣诞树。</p>
            <button type="button" onClick={() => window.location.reload()}>
              重新点亮圣诞树
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const year = new Date().getFullYear();

  const [phase, setPhase] = useState<Phase>('card');
  const [card, setCard] = useState<CardData>(loadStoredCard);
  const [mode, setMode] = useState<TreeMode>(TreeMode.CHAOS);
  const [themeIndex, setThemeIndex] = useState<number>(loadStoredThemeIndex);
  const theme = THEMES[themeIndex];
  const [snowOn, setSnowOn] = useState(true);
  const [musicOn, setMusicOn] = useState<boolean>(loadStoredMusicOn);
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [isSharedView, setIsSharedView] = useState(false);
  const [isLoadingShare, setIsLoadingShare] = useState(false);
  const [twoHandsDetected, setTwoHandsDetected] = useState(false);
  const [gesturePhoto, setGesturePhoto] = useState<string | null>(null);
  const [albumPhoto, setAlbumPhoto] = useState<string | null>(null);
  const [cleanMode, setCleanMode] = useState(false);
  const [fireworksTrigger, setFireworksTrigger] = useState(0);
  const [meteorTrigger, setMeteorTrigger] = useState(0);
  const [wishTrigger, setWishTrigger] = useState(0);
  const [toast, setToast] = useState<{ id: number; title?: string; text: string } | null>(null);

  // Hand position lives in a ref so 30 fps tracking never re-renders React
  const handRef = useRef<HandPositionState>({ x: 0.5, y: 0.5, detected: false });
  const [handDetected, setHandDetected] = useState(false);

  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<Phase>(phase);
  phaseRef.current = phase;
  const lastWishRef = useRef(-1);
  const timersRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef(0);

  const scheduleTimer = useCallback((callback: () => void, delay: number) => {
    const timer = window.setTimeout(callback, delay);
    timersRef.current.push(timer);
    return timer;
  }, []);

  /* ----------------------------- Toast ----------------------------- */

  const showToast = useCallback((titleOrText: string, text?: string) => {
    const id = ++toastIdRef.current;
    setToast(text ? { id, title: titleOrText, text } : { id, text: titleOrText });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3900);
  }, []);

  useEffect(
    () => () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      musicEngine.stop();
    },
    []
  );

  /* ----------------------------- Theme ----------------------------- */

  useLayoutEffect(() => {
    const root = document.documentElement;
    Object.entries(theme.cssVars).forEach(([key, value]) => root.style.setProperty(key, value));
    root.dataset.theme = theme.id;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme.id);
    } catch {
      // storage may be unavailable in private mode
    }
  }, [theme]);

  /* ----------------------------- Card ----------------------------- */

  useEffect(() => {
    try {
      localStorage.setItem(CARD_STORAGE_KEY, JSON.stringify(card));
    } catch {
      // ignore storage quota / privacy mode
    }
  }, [card]);

  /* ----------------------------- Music ----------------------------- */

  useEffect(() => {
    try {
      localStorage.setItem(MUSIC_STORAGE_KEY, musicOn ? 'on' : 'off');
    } catch {
      // ignore
    }
    if (phase === 'scene' && musicOn) {
      musicEngine.start();
    } else {
      musicEngine.stop();
    }
  }, [phase, musicOn]);

  /* ------------------------- Shared photos ------------------------- */

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('share');
    if (!shareId) return;

    setIsSharedView(true);
    setIsLoadingShare(true);
    let cancelled = false;

    const load = async () => {
      try {
        // 1. Browser-local share (IndexedDB / localStorage)
        if (isValidShareId(shareId)) {
          const local = await loadLocalShare(shareId);
          if (cancelled) return;
          if (local) {
            setUploadedPhotos(local.images.slice(0, MAX_PHOTOS));
            if (local.card) {
              setCard({
                recipient: local.card.recipient || DEFAULT_CARD.recipient,
                message: local.card.message || DEFAULT_CARD.message,
                sender: local.card.sender || DEFAULT_CARD.sender,
              });
            }
            return;
          }
        }

        // 2. Cloud share (Vercel + Cloudflare KV)
        try {
          const response = await fetch(`/api/share?id=${encodeURIComponent(shareId)}`);
          const contentType = response.headers.get('content-type') || '';
          if (response.ok && contentType.includes('application/json')) {
            const data = await response.json();
            if (!cancelled && data?.success && Array.isArray(data.images)) {
              setUploadedPhotos(data.images.slice(0, MAX_PHOTOS));
              return;
            }
          }
        } catch (apiError) {
          console.warn('Share API unavailable:', apiError);
        }

        if (!cancelled) {
          console.warn('Share link not found or expired:', shareId);
        }
      } catch (error) {
        console.error('Error loading shared photos:', error);
      } finally {
        if (!cancelled) setIsLoadingShare(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  /* --------------------------- Confirmation ------------------------ */

  const handleConfirm = useCallback(() => {
    if (phaseRef.current !== 'card') return;
    const active = document.activeElement as HTMLElement | null;
    if (active && typeof active.blur === 'function') active.blur();
    musicEngine.unlock();
    musicEngine.uiClick();
    setPhase('opening');

    scheduleTimer(() => {
      setPhase('scene');
      setMode(TreeMode.FORMED);
      setCleanMode(false);
    }, 950);

    scheduleTimer(() => {
      setFireworksTrigger((value) => value + 1);
      musicEngine.firework();
      showToast('圣诞快乐', '愿这棵星光圣诞树，照亮你的整个冬天');
    }, 2350);
  }, [scheduleTimer, showToast]);

  /* ----------------------------- Actions --------------------------- */

  const toggleMode = useCallback(() => {
    setMode((previous) => (previous === TreeMode.FORMED ? TreeMode.CHAOS : TreeMode.FORMED));
    musicEngine.uiClick();
  }, []);

  const triggerFireworks = useCallback(() => {
    setFireworksTrigger((value) => value + 1);
    musicEngine.firework();
  }, []);

  const triggerMeteor = useCallback(() => {
    setMeteorTrigger((value) => value + 1);
    musicEngine.swoosh();
  }, []);

  const triggerWish = useCallback(() => {
    setWishTrigger((value) => value + 1);
    let index = Math.floor(Math.random() * WISHES.length);
    if (index === lastWishRef.current) index = (index + 1) % WISHES.length;
    lastWishRef.current = index;
    showToast('心愿已寄往星河', WISHES[index]);
    musicEngine.wish();
  }, [showToast]);

  const handleToggleSnow = useCallback(() => {
    setSnowOn((value) => !value);
    musicEngine.uiClick();
  }, []);

  const handleToggleMusic = useCallback(() => {
    musicEngine.unlock();
    setMusicOn((value) => !value);
  }, []);

  const handleCycleTheme = useCallback(() => {
    const next = (themeIndex + 1) % THEMES.length;
    setThemeIndex(next);
    showToast(`主题 · ${THEMES[next].name}`, THEMES[next].english);
    musicEngine.themeSwish();
  }, [themeIndex, showToast]);

  const handleGestureAction = useCallback(
    (action: GestureAction) => {
      if (phaseRef.current !== 'scene') return;
      if (action === 'fireworks') triggerFireworks();
      else if (action === 'meteor') triggerMeteor();
      else if (action === 'wish') triggerWish();
      else if (action === 'theme') handleCycleTheme();
    },
    [triggerFireworks, triggerMeteor, triggerWish, handleCycleTheme]
  );

  /* ----------------------------- Photos ---------------------------- */

  const handlePhotosAdd = useCallback((photos: string[]) => {
    setUploadedPhotos((previous) => [...previous, ...photos].slice(0, MAX_PHOTOS));
  }, []);

  const handleClearPhotos = useCallback(() => {
    setUploadedPhotos([]);
    setGesturePhoto(null);
    setAlbumPhoto(null);
    showToast('相册已清空', '圣诞树已恢复纯粹的星光');
  }, [showToast]);

  const handleOpenPhoto = useCallback((url: string) => setAlbumPhoto(url), []);

  const handleClosestPhotoChange = useCallback((url: string | null) => {
    setGesturePhoto(url);
  }, []);

  const handleHandPosition = useCallback((x: number, y: number, detected: boolean) => {
    handRef.current.x = x;
    handRef.current.y = y;
    handRef.current.detected = detected;
    setHandDetected((previous) => (previous === detected ? previous : detected));
  }, []);

  const handleToggleClean = useCallback(() => setCleanMode((value) => !value), []);

  /* ----------------------------- Poster ---------------------------- */

  const handleCapture = useCallback(async () => {
    const source = glCanvasRef.current;
    if (!source) {
      showToast('海报生成失败', '3D 场景尚未准备好，请稍后再试');
      return;
    }
    try {
      await downloadPoster({ source, card, theme, date: new Date() });
      showToast('纪念海报已收藏', '已保存为高清 PNG，可分享给想念的人');
      musicEngine.uiClick();
    } catch (error) {
      console.error('Poster generation failed:', error);
      showToast('海报生成失败', error instanceof Error ? error.message : '请稍后重试');
    }
  }, [card, theme, showToast]);

  /* ---------------------------- Shortcuts -------------------------- */

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (phaseRef.current !== 'scene') return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      ) {
        return;
      }
      const onButton = Boolean(target?.closest?.('button'));
      const key = event.key.toLowerCase();

      if (event.key === 'Escape') {
        if (albumPhoto) {
          setAlbumPhoto(null);
          return;
        }
        if (cleanMode) {
          setCleanMode(false);
          return;
        }
        return;
      }

      if (event.code === 'Space' || event.key === ' ') {
        if (onButton) return;
        event.preventDefault();
        toggleMode();
        return;
      }

      switch (key) {
        case 'f':
          triggerFireworks();
          break;
        case 'r':
          triggerMeteor();
          break;
        case 'w':
          triggerWish();
          break;
        case 's':
          handleToggleSnow();
          break;
        case 'm':
          handleToggleMusic();
          break;
        case 't':
          handleCycleTheme();
          break;
        case 'p':
          void handleCapture();
          break;
        case 'h':
          setCleanMode((value) => !value);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    albumPhoto,
    cleanMode,
    toggleMode,
    triggerFireworks,
    triggerMeteor,
    triggerWish,
    handleToggleSnow,
    handleToggleMusic,
    handleCycleTheme,
    handleCapture,
  ]);

  /* ------------------------------ Render --------------------------- */

  const focusedPhoto = albumPhoto ?? gesturePhoto;
  const photoInteractive = albumPhoto !== null;

  return (
    <main className={`app-shell ${phase === 'scene' ? 'is-live' : ''}`} data-theme={theme.id}>
      <ErrorBoundary>
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 4.8, 23.5], fov: 42, near: 0.1, far: 220 }}
          gl={{
            antialias: false,
            stencil: false,
            alpha: false,
            powerPreference: 'high-performance',
            preserveDrawingBuffer: true,
          }}
          onCreated={({ gl }) => {
            glCanvasRef.current = gl.domElement;
            gl.setClearColor('#010403');
          }}
        >
          <Suspense fallback={null}>
            <Experience
              mode={mode}
              active={phase === 'scene'}
              handPositionRef={handRef}
              handDetected={handDetected}
              uploadedPhotos={uploadedPhotos}
              twoHandsDetected={twoHandsDetected}
              onClosestPhotoChange={handleClosestPhotoChange}
              theme={theme}
              snowOn={snowOn}
              fireworksTrigger={fireworksTrigger}
              meteorTrigger={meteorTrigger}
              wishTrigger={wishTrigger}
            />
          </Suspense>
        </Canvas>
      </ErrorBoundary>

      {phase === 'scene' && (
        <>
          <UIOverlay
            mode={mode}
            onToggleMode={toggleMode}
            onPhotosAdd={handlePhotosAdd}
            uploadedPhotos={uploadedPhotos}
            isSharedView={isSharedView}
            theme={theme}
            onCycleTheme={handleCycleTheme}
            snowOn={snowOn}
            onToggleSnow={handleToggleSnow}
            musicOn={musicOn}
            onToggleMusic={handleToggleMusic}
            onFireworks={triggerFireworks}
            onMeteor={triggerMeteor}
            onWish={triggerWish}
            onCapture={handleCapture}
            onOpenPhoto={handleOpenPhoto}
            onClearPhotos={handleClearPhotos}
            cleanMode={cleanMode}
            onToggleClean={handleToggleClean}
            card={card}
            onNotify={showToast}
          />
          <GestureController
            currentMode={mode}
            onModeChange={setMode}
            onHandPosition={handleHandPosition}
            onTwoHandsDetected={setTwoHandsDetected}
            onAction={handleGestureAction}
            accentColor={theme.cssVars['--accent']}
            hidden={cleanMode}
          />
        </>
      )}

      {phase !== 'scene' && (
        <GreetingCard
          card={card}
          onChange={setCard}
          onConfirm={handleConfirm}
          opening={phase === 'opening'}
          year={year}
          isSharedView={isSharedView}
        />
      )}

      {focusedPhoto && phase === 'scene' && (
        <div
          className={`photo-focus ${photoInteractive ? 'photo-focus--interactive' : ''}`}
          role={photoInteractive ? 'dialog' : undefined}
          aria-modal={photoInteractive ? true : undefined}
          aria-label="照片回忆"
        >
          <div
            className="photo-focus__backdrop"
            onClick={photoInteractive ? () => setAlbumPhoto(null) : undefined}
          />
          <figure className="photo-focus__card" key={`${focusedPhoto.slice(-24)}-${photoInteractive ? 'album' : 'gesture'}`}>
            <span className="photo-focus__tape" aria-hidden="true" />
            <img src={focusedPhoto} alt="被星光珍藏的回忆" className="photo-focus__image" />
            <figcaption className="photo-focus__caption">
              <span>Happy Memories</span>
              <small>A MOMENT HELD IN STARLIGHT</small>
            </figcaption>
          </figure>
          {photoInteractive ? (
            <button
              type="button"
              className="icon-close photo-focus__close"
              onClick={() => setAlbumPhoto(null)}
              aria-label="关闭照片"
            >
              <CloseIcon />
            </button>
          ) : (
            <div className="photo-focus__hint">
              <HeartIcon />
              双手手势聚焦 · 放下双手即可收起
            </div>
          )}
        </div>
      )}

      {toast && (
        <div className="toast" key={toast.id} role="status" aria-live="polite">
          {toast.title && <p className="toast__title">{toast.title}</p>}
          <p className="toast__text">{toast.text}</p>
        </div>
      )}

      {isLoadingShare && (
        <div className="share-loading" role="status" aria-live="polite">
          <span className="gesture-spinner" />
          <p>正在展开这份圣诞祝福…</p>
        </div>
      )}
    </main>
  );
}
