import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CardData, TreeMode } from '../types';
import { Theme } from '../themes';
import { MAX_PHOTOS, dataUrlToBlob, preparePhotos } from '../utils/images';
import { saveLocalShare } from '../utils/localShare';
import {
  AlbumIcon,
  CameraIcon,
  CloseIcon,
  EyeIcon,
  FireworkIcon,
  HeartIcon,
  MeteorIcon,
  MouseIcon,
  MusicIcon,
  MusicOffIcon,
  PaletteIcon,
  ShareIcon,
  SparkleIcon,
  StarIcon,
  SnowIcon,
  UploadIcon,
} from './Icons';

interface UIOverlayProps {
  mode: TreeMode;
  onToggleMode: () => void;
  onPhotosAdd: (photos: string[]) => void;
  uploadedPhotos: string[];
  isSharedView: boolean;
  theme: Theme;
  onCycleTheme: () => void;
  snowOn: boolean;
  onToggleSnow: () => void;
  musicOn: boolean;
  onToggleMusic: () => void;
  onFireworks: () => void;
  onMeteor: () => void;
  onWish: () => void;
  onCapture: () => void;
  onOpenPhoto: (url: string) => void;
  onClearPhotos: () => void;
  cleanMode: boolean;
  onToggleClean: () => void;
  card: CardData;
  onNotify: (title: string, text?: string) => void;
}

const SHARE_EXPIRY_NOTE = '云端链接 · 30 天后自动过期';
const SHARE_LOCAL_NOTE = '本地模式：链接仅在保存此相册的浏览器中有效；配置 Cloudflare 后可跨设备分享。';

export const UIOverlay: React.FC<UIOverlayProps> = ({
  mode,
  onToggleMode,
  onPhotosAdd,
  uploadedPhotos,
  isSharedView,
  theme,
  onCycleTheme,
  snowOn,
  onToggleSnow,
  musicOn,
  onToggleMusic,
  onFireworks,
  onMeteor,
  onWish,
  onCapture,
  onOpenPhoto,
  onClearPhotos,
  cleanMode,
  onToggleClean,
  card,
  onNotify,
}) => {
  const isFormed = mode === TreeMode.FORMED;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef(uploadedPhotos);
  photosRef.current = uploadedPhotos;

  const [isProcessing, setIsProcessing] = useState(false);
  const processingRef = useRef(false);
  const [guideOpen, setGuideOpen] = useState(true);
  const [albumOpen, setAlbumOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [shareOpen, setShareOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [shareMode, setShareMode] = useState<'cloud' | 'local'>('local');
  const [shareError, setShareError] = useState('');
  const [uploadProgress, setUploadProgress] = useState('');
  const [copied, setCopied] = useState(false);

  const prevPhotosRef = useRef(uploadedPhotos);
  useEffect(() => {
    if (prevPhotosRef.current !== uploadedPhotos) {
      prevPhotosRef.current = uploadedPhotos;
      setShareLink('');
      setShareError('');
      setShareOpen(false);
      setCopied(false);
      if (uploadedPhotos.length === 0) setAlbumOpen(false);
    }
  }, [uploadedPhotos]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setAlbumOpen(false);
      setShareOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleFiles = useCallback(
    async (files: File[]) => {
      if (processingRef.current) return;
      const imageFiles = files.filter((file) => file.type.startsWith('image/'));
      if (imageFiles.length === 0) {
        onNotify('未找到可用图片', '请选择 JPG、PNG 或 WebP 格式的照片');
        return;
      }
      const currentCount = photosRef.current.length;
      const remaining = MAX_PHOTOS - currentCount;
      if (remaining <= 0) {
        onNotify('相册已满', `最多可悬挂 ${MAX_PHOTOS} 张照片，可在相册中清空后重新添加`);
        return;
      }

      const accepted = imageFiles.slice(0, remaining);
      processingRef.current = true;
      setIsProcessing(true);
      try {
        const urls = await preparePhotos(accepted);
        if (urls.length > 0) {
          onPhotosAdd(urls);
          const extra =
            imageFiles.length > remaining ? `（已达相册上限 ${MAX_PHOTOS} 张，多余照片未添加）` : '';
          onNotify('回忆已挂上圣诞树', `已添加 ${urls.length} 张照片${extra}`);
        } else {
          onNotify('照片处理失败', '请尝试换几张图片，或检查文件是否损坏');
        }
      } catch (error) {
        console.error('Photo processing error:', error);
        onNotify('照片处理失败', '请稍后重试');
      } finally {
        processingRef.current = false;
        setIsProcessing(false);
      }
    },
    [onNotify, onPhotosAdd]
  );

  // Drag & drop photos anywhere on the page
  useEffect(() => {
    let depth = 0;
    const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types || []).includes('Files');

    const onDragEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth++;
      setDragActive(true);
    };
    const onDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    };
    const onDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragActive(false);
    };
    const onDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setDragActive(false);
      const files = Array.from(event.dataTransfer?.files || []);
      if (files.length > 0) void handleFiles(files);
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleFiles]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length > 0) void handleFiles(files);
  };

  const handleShare = async () => {
    const photos = photosRef.current;
    if (photos.length === 0) {
      setShareError('请先上传照片，再分享这份祝福');
      setShareOpen(true);
      return;
    }

    setIsSharing(true);
    setShareOpen(true);
    setShareError('');
    setShareLink('');
    setCopied(false);
    setUploadProgress('准备分享…');

    const isLocal = import.meta.env.DEV || ['localhost', '127.0.0.1'].includes(window.location.hostname);

    const createLocalLink = async () => {
      setUploadProgress('生成浏览器本地分享链接…');
      const id = await saveLocalShare({ images: photos, createdAt: Date.now(), card });
      setShareLink(`${window.location.origin}/?share=${id}`);
      setShareMode('local');
    };

    try {
      if (isLocal) {
        await createLocalLink();
        return;
      }

      // Cloud flow: presigned R2 upload URLs -> direct upload -> complete metadata
      setUploadProgress('获取云端上传地址…');
      const urlsResponse = await fetch('/api/get-upload-urls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageCount: photos.length }),
      });
      if (urlsResponse.status === 404) throw new Error('LOCAL_FALLBACK');

      const urlsData = await urlsResponse.json().catch(() => null);
      if (!urlsResponse.ok || !urlsData) {
        throw new Error(urlsData?.error || '获取上传地址失败');
      }

      const { shareId, uploadUrls } = urlsData as {
        shareId: string;
        uploadUrls: Array<{ uploadUrl: string; publicUrl: string }>;
      };

      let uploadedCount = 0;
      const imageUrls = await Promise.all(
        photos.map(async (photo, index) => {
          const blob = dataUrlToBlob(photo);
          const { uploadUrl, publicUrl } = uploadUrls[index];
          const uploadResponse = await fetch(uploadUrl, {
            method: 'PUT',
            body: blob,
            headers: { 'Content-Type': 'image/jpeg' },
          });
          if (!uploadResponse.ok) throw new Error(`上传第 ${index + 1} 张照片失败`);
          uploadedCount++;
          setUploadProgress(`上传照片中 (${uploadedCount}/${photos.length})…`);
          return publicUrl;
        })
      );

      setUploadProgress('生成分享链接…');
      const completeResponse = await fetch('/api/complete-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shareId, imageUrls }),
      });
      const completeData = await completeResponse.json().catch(() => null);
      if (!completeResponse.ok || !completeData) {
        throw new Error(completeData?.error || '保存分享信息失败');
      }

      setShareLink(completeData.shareLink);
      setShareMode('cloud');
    } catch (error) {
      const err = error as Error;
      const shouldFallback =
        isLocal ||
        err.message === 'LOCAL_FALLBACK' ||
        err.name === 'TypeError' ||
        /failed to fetch|networkerror|load failed/i.test(err.message || '');

      if (shouldFallback) {
        try {
          await createLocalLink();
          setShareError('');
          return;
        } catch (storageError) {
          setShareError((storageError as Error).message || '图片数据太大，请减少照片数量或大小');
          return;
        }
      }
      console.error('Share error:', error);
      setShareError(err.message || '分享失败，请稍后重试');
    } finally {
      setIsSharing(false);
      setUploadProgress('');
    }
  };

  const handleCopyLink = async () => {
    if (!shareLink) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareLink);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      try {
        const input = document.querySelector<HTMLInputElement>('.share-link-input');
        if (input) {
          input.focus();
          input.select();
          document.execCommand('copy');
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2200);
        }
      } catch {
        setShareError('复制失败，请手动选择链接后复制');
      }
    }
  };

  const handleCreateMine = () => {
    window.location.href = window.location.origin;
  };

  const handleClearPhotos = () => {
    onClearPhotos();
    setAlbumOpen(false);
  };

  const filled = uploadedPhotos.length >= MAX_PHOTOS;

  const toolButtons: Array<{
    key: string;
    label: string;
    tip: string;
    icon: React.ReactNode;
    onClick: () => void;
    active?: boolean;
  }> = [
    { key: 'fireworks', label: '烟花', tip: '烟花绽放 · F', icon: <FireworkIcon />, onClick: onFireworks },
    { key: 'meteor', label: '流星', tip: '流星雨 · R', icon: <MeteorIcon />, onClick: onMeteor },
    { key: 'wish', label: '心愿', tip: '心愿星河 · W', icon: <HeartIcon />, onClick: onWish },
    {
      key: 'snow',
      label: '飘雪',
      tip: `${snowOn ? '关闭' : '开启'}飘雪 · S`,
      icon: <SnowIcon />,
      onClick: onToggleSnow,
      active: snowOn,
    },
    {
      key: 'music',
      label: '音乐',
      tip: `${musicOn ? '关闭' : '开启'}音乐盒 · M`,
      icon: musicOn ? <MusicIcon /> : <MusicOffIcon />,
      onClick: onToggleMusic,
      active: musicOn,
    },
    {
      key: 'theme',
      label: '主题',
      tip: `切换主题 · 当前「${theme.name}」· T`,
      icon: <PaletteIcon />,
      onClick: onCycleTheme,
    },
    { key: 'poster', label: '海报', tip: '收藏纪念海报 · P', icon: <CameraIcon />, onClick: onCapture },
  ];

  const guideRows: Array<[string, string, string]> = [
    ['01', '握拳', '聚合成树'],
    ['02', '五指张开', '星光散落'],
    ['03', '剪刀手', '烟花绽放'],
    ['04', '单指竖起', '流星许愿'],
    ['05', 'OK 手势', '心愿星河'],
    ['06', '三指伸展', '切换主题'],
    ['07', '双手入镜', '聚焦照片'],
  ];

  return (
    <div className={`ui-layer ${cleanMode ? 'is-clean' : ''}`}>
      {/* Top-left live status */}
      <button
        type="button"
        className="status-pill ui-chrome"
        onClick={onToggleMode}
        aria-label={isFormed ? '当前为成形状态，点击或按空格切换为散落' : '当前为散落状态，点击或按空格切换为成形'}
      >
        <span className={`status-dot ${isFormed ? 'is-formed' : 'is-chaos'}`} />
        <span className="status-text">{isFormed ? '圣诞树 · 已聚合成形' : '星光 · 正在自由散落'}</span>
        <small>空格切换</small>
      </button>

      {/* Brand header */}
      <header className="hero-header ui-chrome">
        <div className="hero-ornament" aria-hidden="true">
          <span />
          <StarIcon />
          <span />
        </div>
        <p className="hero-eyebrow">THE STARRY CHRISTMAS</p>
        <h1 className="hero-title">Merry Christmas</h1>
        <p className="hero-subtitle">愿星光为你聚拢 · 愿心愿都被听见</p>
      </header>

      {/* Gesture guide */}
      <aside className={`guide-panel ui-chrome ${guideOpen ? '' : 'is-collapsed'}`}>
        <button
          type="button"
          className="guide-head"
          onClick={() => setGuideOpen((value) => !value)}
          aria-expanded={guideOpen}
          aria-label={guideOpen ? '收起手势指南' : '展开手势指南'}
        >
          <span className="guide-heading">
            <span className="guide-en">GESTURE GUIDE</span>
            <span className="guide-title">手势互动</span>
          </span>
          <svg className={`guide-chevron ${guideOpen ? '' : 'is-collapsed'}`} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {guideOpen && (
          <div className="guide-body">
            <ul className="guide-list">
              {guideRows.map(([index, gesture, effect]) => (
                <li className="guide-row" key={index}>
                  <span className="guide-index">{index}</span>
                  <span className="guide-gesture">{gesture}</span>
                  <span className="guide-effect">{effect}</span>
                </li>
              ))}
            </ul>
            <p className="guide-foot">
              <MouseIcon />
              <span>无摄像头？拖拽旋转视角，滚轮缩放，点击按钮触发全部特效。</span>
            </p>
          </div>
        )}
      </aside>

      {/* Right tool rail */}
      <nav className="tool-rail ui-chrome" aria-label="场景特效">
        {toolButtons.map((tool) => (
          <button
            key={tool.key}
            type="button"
            className={`tool-btn ${tool.active ? 'is-active' : ''}`}
            data-tip={tool.tip}
            aria-label={tool.label}
            aria-pressed={tool.active}
            onClick={tool.onClick}
          >
            {tool.icon}
            <span>{tool.label}</span>
          </button>
        ))}
      </nav>

      {/* Signature script resting over the ripples, in the spirit of a holiday film title */}
      <p className="scene-signature" aria-hidden="true">
        Merry Christmas
      </p>

      {/* Bottom-right action cluster */}
      <div className="action-cluster ui-chrome">
        {shareOpen && !isSharedView && (
          <div className="share-popover" role="dialog" aria-label="分享祝福">
            <button
              type="button"
              className="icon-close share-popover__close"
              onClick={() => setShareOpen(false)}
              aria-label="关闭分享面板"
            >
              <CloseIcon />
            </button>
            <p className="share-eyebrow">SHARE THE WARMTH</p>
            <h3 className="share-title">
              {shareLink ? '分享链接已生成' : isSharing ? '正在封装这份祝福…' : '分享这份祝福'}
            </h3>
            {shareError && <p className="share-error">{shareError}</p>}
            {shareLink ? (
              <>
                <p className="share-desc">好友打开链接，就能看到你亲手布置的照片圣诞树。</p>
                <div className="share-link-row">
                  <input
                    type="text"
                    readOnly
                    value={shareLink}
                    className="share-link-input"
                    aria-label="分享链接"
                    onFocus={(event) => event.currentTarget.select()}
                  />
                  <button type="button" className="btn-gold btn-gold--copy" onClick={handleCopyLink}>
                    {copied ? '已复制' : '复制'}
                  </button>
                </div>
                <p className="share-note">{shareMode === 'cloud' ? SHARE_EXPIRY_NOTE : SHARE_LOCAL_NOTE}</p>
              </>
            ) : (
              <>
                <p className="share-desc">{uploadProgress || '正在为你准备分享链接…'}</p>
                {isSharing && (
                  <div className="share-progress" aria-hidden="true">
                    <span />
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {isSharedView ? (
          <button type="button" className="btn-lux btn-lux--primary" onClick={handleCreateMine}>
            <SparkleIcon />
            制作我的圣诞树
          </button>
        ) : (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={handleFileChange}
              tabIndex={-1}
            />
            <button
              type="button"
              className="btn-lux btn-lux--primary btn-upload"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing || filled}
              title={filled ? `相册已达上限 ${MAX_PHOTOS} 张` : undefined}
            >
              <UploadIcon />
              {isProcessing
                ? '正在处理照片…'
                : filled
                  ? `相册已满 · ${uploadedPhotos.length}/${MAX_PHOTOS}`
                  : uploadedPhotos.length > 0
                    ? '添加照片'
                    : '上传照片'}
            </button>

            <div className="action-row">
              {uploadedPhotos.length > 0 && (
                <button type="button" className="btn-lux btn-lux--compact" onClick={() => setAlbumOpen(true)}>
                  <AlbumIcon />
                  相册
                  <em className="btn-badge">{uploadedPhotos.length}</em>
                </button>
              )}
              <button type="button" className="btn-lux btn-lux--compact" onClick={onCapture}>
                <CameraIcon />
                收藏海报
              </button>
            </div>

            {uploadedPhotos.length > 0 && (
              <button type="button" className="btn-lux btn-share" onClick={handleShare} disabled={isSharing}>
                <ShareIcon />
                {isSharing ? uploadProgress || '生成中…' : '分享这份祝福'}
              </button>
            )}
          </>
        )}
      </div>

      {/* Keyboard hints */}
      <p className="keyboard-hint ui-chrome">
        <kbd>空格</kbd> 聚合 / 散落
        <span className="keyboard-hint__sep" />
        <kbd>H</kbd> 沉浸观景
        <span className="keyboard-hint__sep" />
        拖拽旋转 · 滚轮缩放
      </p>

      {/* Clean mode exit */}
      {cleanMode && (
        <button type="button" className="clean-exit" onClick={onToggleClean}>
          <EyeIcon />
          退出沉浸
          <kbd>Esc</kbd>
        </button>
      )}

      {/* Album modal */}
      {albumOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAlbumOpen(false);
          }}
        >
          <section className="album-modal" role="dialog" aria-modal="true" aria-label="照片记忆相册">
            <header className="album-head">
              <div>
                <p className="modal-eyebrow">MEMORY ALBUM</p>
                <h2 className="modal-title">
                  照片记忆
                  <span className="modal-count">
                    {uploadedPhotos.length}
                    <small>/{MAX_PHOTOS}</small>
                  </span>
                </h2>
              </div>
              <button type="button" className="icon-close" onClick={() => setAlbumOpen(false)} aria-label="关闭相册">
                <CloseIcon />
              </button>
            </header>

            <div className="album-body">
              {uploadedPhotos.length > 0 ? (
                <div className="album-grid">
                  {uploadedPhotos.map((url, index) => (
                    <button
                      type="button"
                      key={index}
                      className="album-thumb"
                      style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}
                      onClick={() => {
                        setAlbumOpen(false);
                        onOpenPhoto(url);
                      }}
                      aria-label={`查看第 ${index + 1} 张照片`}
                    >
                      <img src={url} alt={`回忆 ${index + 1}`} loading="lazy" />
                      <span className="album-thumb__index">{String(index + 1).padStart(2, '0')}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="album-empty">
                  <AlbumIcon />
                  <p>
                    相册还是空的
                    <span>上传照片后，它们会以拍立得的样子悬挂在圣诞树上</span>
                  </p>
                </div>
              )}
            </div>

            <footer className="album-foot">
              <button
                type="button"
                className="btn-ghost btn-ghost--danger"
                onClick={handleClearPhotos}
                disabled={uploadedPhotos.length === 0}
              >
                清空相册
              </button>
              <div className="album-foot__right">
                <span className="album-tip">双手手势可聚焦最近的拍立得</span>
                <button
                  type="button"
                  className="btn-gold btn-gold--small"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={filled || isProcessing}
                >
                  <UploadIcon />
                  {isProcessing ? '处理中…' : '继续添加'}
                </button>
              </div>
            </footer>
          </section>
        </div>
      )}

      {/* Drag & drop curtain */}
      {dragActive && (
        <div className="drop-curtain" aria-hidden="true">
          <div className="drop-curtain__inner">
            <span className="drop-curtain__icon">
              <UploadIcon />
            </span>
            <strong>松开鼠标，把回忆挂上圣诞树</strong>
            <span>
              支持 JPG / PNG / WebP · 最多 {MAX_PHOTOS} 张 · 可一次拖入多张
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
