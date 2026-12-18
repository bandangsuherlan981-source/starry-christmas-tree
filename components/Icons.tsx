import React from 'react';

type IconProps = React.SVGProps<SVGSVGElement>;

const base: IconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const StarIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M12 2.9l2.75 5.57 6.15.9-4.45 4.33 1.05 6.12L12 16.93l-5.5 2.89 1.05-6.12L3.1 9.37l6.15-.9z" />
  </svg>
);

export const SparkleIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M12 3l1.85 5.65L19.5 10.5l-5.65 1.85L12 18l-1.85-5.65L4.5 10.5l5.65-1.85z" />
    <path d="M19 3.5v3M17.5 5h3M5.5 16.5v2.4M4.3 17.7h2.4" />
  </svg>
);

export const FireworkIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M12 12v0" />
    <path d="M12 3.2v3.2M12 17.6v3.2M3.2 12h3.2M17.6 12h3.2M5.8 5.8l2.2 2.2M16 16l2.2 2.2M18.2 5.8L16 8M8 16l-2.2 2.2" />
    <circle cx="12" cy="12" r="1.7" />
    <circle cx="18.6" cy="5.6" r=".7" fill="currentColor" stroke="none" />
    <circle cx="5.2" cy="18.2" r=".7" fill="currentColor" stroke="none" />
  </svg>
);

export const MeteorIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M19.5 4.5L10 14" />
    <path d="M19.5 4.5l-1.9 5.2-3.3-3.3z" fill="currentColor" stroke="none" />
    <path d="M14.2 6.2L10 5M17.8 9.8L17 14M7 17l-2.8 2.8M11 17.8l-1.4 1.4" />
    <circle cx="6.2" cy="17.8" r="1.4" />
  </svg>
);

export const SnowIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" />
    <path d="M9.5 4.5L12 6.5l2.5-2M9.5 19.5L12 17.5l2.5 2M5 10.4l.5-3 2.8.9M19 13.6l-.5 3-2.8-.9M5 13.6l.5 3 2.8-.9M19 10.4l-.5-3-2.8.9" />
  </svg>
);

export const MusicIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M9 18V5.5l10-2V16" />
    <circle cx="6.5" cy="18" r="2.5" />
    <circle cx="16.5" cy="16" r="2.5" />
    <path d="M9 9.5l10-2" />
  </svg>
);

export const MusicOffIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M9 18V5.5l8-1.6" />
    <path d="M9 9.5l5-1" />
    <circle cx="6.5" cy="18" r="2.5" />
    <path d="M16 14.8a2.5 2.5 0 1 1-3.5 2.3" />
    <path d="M4 3l16 18" />
  </svg>
);

export const PaletteIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M12 3.2a8.8 8.8 0 1 0 0 17.6c1.2 0 2-.8 2-1.8 0-.6-.3-1-.3-1.6 0-.9.7-1.5 1.7-1.5h1.6c1.9 0 3.3-1.4 3.3-3.5 0-4.8-3.6-9.2-8.3-9.2z" />
    <circle cx="7.8" cy="11.2" r="1" fill="currentColor" stroke="none" />
    <circle cx="10.4" cy="7.6" r="1" fill="currentColor" stroke="none" />
    <circle cx="14.6" cy="7.4" r="1" fill="currentColor" stroke="none" />
    <circle cx="17" cy="10.8" r="1" fill="currentColor" stroke="none" />
  </svg>
);

export const CameraIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M4 8.5h3l1.4-2.2h7.2L17 8.5h3a1 1 0 0 1 1 1v8.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z" />
    <circle cx="12" cy="13.5" r="3.3" />
  </svg>
);

export const UploadIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M12 16V4.5M7.5 8.5L12 4l4.5 4.5" />
    <path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" />
  </svg>
);

export const ShareIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <circle cx="6" cy="12" r="2.4" />
    <circle cx="17.5" cy="5.5" r="2.4" />
    <circle cx="17.5" cy="18.5" r="2.4" />
    <path d="M8.2 10.9l7.1-4.3M8.2 13.1l7.1 4.3" />
  </svg>
);

export const AlbumIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <rect x="3.5" y="6" width="14.5" height="14" rx="2" />
    <path d="M7.5 6V4.5A1.5 1.5 0 0 1 9 3h10a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 19 17h-1" />
    <path d="M3.5 16l4.2-4 3.4 3 2.3-2.2 4.6 4.2" />
    <circle cx="8.6" cy="10" r="1.2" />
  </svg>
);

export const EyeIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M2.5 12s3.5-6.2 9.5-6.2S21.5 12 21.5 12s-3.5 6.2-9.5 6.2S2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.8" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const PencilIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M4 20l1-4.2L16.4 4.4a1.7 1.7 0 0 1 2.4 0l.8.8a1.7 1.7 0 0 1 0 2.4L8.2 19z" />
    <path d="M14.5 6.3l3.2 3.2" />
  </svg>
);

export const HeartIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <path d="M12 20.2S4 15.3 4 9.4A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 8 2.2c0 5.9-8 10.8-8 10.8z" />
  </svg>
);

export const MouseIcon: React.FC<IconProps> = (props) => (
  <svg {...base} {...props}>
    <rect x="6.5" y="3" width="11" height="18" rx="5.5" />
    <path d="M12 7v3.5" />
  </svg>
);
