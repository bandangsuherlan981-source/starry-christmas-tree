import { ThemeId } from './types';

export interface ThemeScene {
  bgTop: string;
  bgBottom: string;
  horizon: string;
  envBg: string;
  mountainFar: string;
  mountainNear: string;
  mountainSnow: string;
  foliageA: string;
  foliageB: string;
  foliageC: string;
  chaos: string;
  garlandA: string;
  garlandB: string;
  star: string;
  starGlow: string;
  ballPalette: string[];
  giftPalette: string[];
  lightPalette: string[];
  snow: string;
  floor: string;
  floorGlow: string;
  fireworks: string[][];
  heart: string[];
}

export interface Theme {
  id: ThemeId;
  name: string;
  english: string;
  cssVars: Record<string, string>;
  scene: ThemeScene;
}

/**
 * Theme order: blush is the default signature look (inspired by a blush-pink
 * light tree on a midnight-blue snowy ridge above a crimson velvet field).
 */
export const THEMES: Theme[] = [
  {
    id: 'blush',
    name: '绯雪粉晶',
    english: 'BLUSH NOCTURNE',
    cssVars: {
      '--accent': '#FFB6D3',
      '--accent-soft': '#FFF0F6',
      '--accent-strong': '#E27AA8',
      '--accent-rgb': '255, 182, 211',
      '--bg-deep': '#05061a',
      '--bg-mid': '#10123a',
      '--bg-glow': '#3d214f',
      '--text': '#fff1f7',
      '--muted': '#cbb9d6',
      '--line': 'rgba(255, 182, 211, 0.28)',
      '--line-strong': 'rgba(255, 182, 211, 0.55)',
      '--surface': 'rgba(15, 10, 32, 0.62)',
      '--surface-strong': 'rgba(11, 7, 24, 0.9)',
      '--accent-gradient':
        'linear-gradient(105deg, #fff0f6 0%, #ffb6d3 30%, #e27aa8 50%, #fff6fb 68%, #ffc4dc 100%)',
      '--card-bg':
        'linear-gradient(140deg, #1a1034 0%, #0a071b 50%, #25102a 100%)',
      '--card-visual':
        'radial-gradient(circle at 50% 42%, rgba(255, 182, 211, 0.2), transparent 56%), linear-gradient(180deg, #16133a 0%, #09061a 100%)',
    },
    scene: {
      bgTop: '#020417',
      bgBottom: '#081033',
      horizon: '#33478a',
      envBg: '#090a24',
      mountainFar: '#1c3468',
      mountainNear: '#0c193c',
      mountainSnow: '#c2d6f4',
      foliageA: '#ef86b4',
      foliageB: '#ffc4dd',
      foliageC: '#fff8f5',
      chaos: '#ffc8de',
      garlandA: '#fffaf5',
      garlandB: '#ffa8cf',
      star: '#fffdf9',
      starGlow: '#ffb1d8',
      ballPalette: ['#FFE0EC', '#FFFFFF', '#FFB7D3', '#E85D86', '#F06A96', '#F6E6FF'],
      giftPalette: ['#FFB3D1', '#F7F0FF', '#FF8FBF', '#E4C9FF', '#FFD7E6'],
      lightPalette: ['#FFF0F7', '#FFD0E6', '#FFB0D0'],
      snow: '#F8FBFF',
      floor: '#3a0a1c',
      floorGlow: '#ffb0d4',
      fireworks: [
        ['#FFD1E6', '#FFFFFF', '#FF8FBF'],
        ['#C9A7FF', '#FFE3F1', '#FFB6D3'],
        ['#9FC2FF', '#FFFFFF', '#FFB6D3'],
        ['#FFE7A8', '#FFD1E6', '#FFFFFF'],
      ],
      heart: ['#FFC2DA', '#FF8FB8', '#FFFFFF', '#FFE3EE'],
    },
  },
  {
    id: 'emerald',
    name: '翡翠鎏金',
    english: 'EMERALD & GOLD',
    cssVars: {
      '--accent': '#E2C275',
      '--accent-soft': '#F6E7BF',
      '--accent-strong': '#B58A3A',
      '--accent-rgb': '226, 194, 117',
      '--bg-deep': '#020805',
      '--bg-mid': '#06130d',
      '--bg-glow': '#0c3b28',
      '--text': '#f4ecda',
      '--muted': '#a9b6ab',
      '--line': 'rgba(226, 194, 117, 0.26)',
      '--line-strong': 'rgba(226, 194, 117, 0.52)',
      '--surface': 'rgba(5, 14, 10, 0.62)',
      '--surface-strong': 'rgba(4, 11, 8, 0.88)',
      '--accent-gradient':
        'linear-gradient(105deg, #f6e7bf 0%, #e2c275 32%, #b58a3a 50%, #fbf0cf 68%, #e2c275 100%)',
      '--card-bg':
        'linear-gradient(140deg, #0a1a13 0%, #05100b 52%, #0b1c14 100%)',
      '--card-visual':
        'radial-gradient(circle at 50% 42%, rgba(226, 194, 117, 0.16), transparent 56%), linear-gradient(180deg, #071711 0%, #030a07 100%)',
    },
    scene: {
      bgTop: '#010403',
      bgBottom: '#03100a',
      horizon: '#0b3726',
      envBg: '#04100b',
      mountainFar: '#0b3026',
      mountainNear: '#051b14',
      mountainSnow: '#74bf9c',
      foliageA: '#0a5733',
      foliageB: '#2bb86a',
      foliageC: '#b0ffd0',
      chaos: '#ffd36e',
      garlandA: '#ffe9a8',
      garlandB: '#d2a33e',
      star: '#ffe6a3',
      starGlow: '#ffc95e',
      ballPalette: ['#E2C275', '#9E1B22', '#F3E5C3', '#1F6B45', '#C8912F', '#7A1420'],
      giftPalette: ['#7E1520', '#0C5A3A', '#B8913D', '#EFE2C4'],
      lightPalette: ['#FFF0C0', '#FFE29A', '#FFD36E'],
      snow: '#FFF6E6',
      floor: '#03100B',
      floorGlow: '#E2C275',
      fireworks: [
        ['#FFE7A3', '#E2C275', '#FFFFFF'],
        ['#FF8E8E', '#FFD36E', '#FFE9CC'],
        ['#7CE8AE', '#E2C275', '#F6F0D8'],
        ['#F2B58C', '#FFF0D8', '#D4AF37'],
      ],
      heart: ['#FFD9D2', '#FFB6B6', '#FFE7A3', '#FFFFFF'],
    },
  },
  {
    id: 'ice',
    name: '极夜冰蓝',
    english: 'POLAR NOCTURNE',
    cssVars: {
      '--accent': '#9FD8FF',
      '--accent-soft': '#E6F6FF',
      '--accent-strong': '#5FA8DC',
      '--accent-rgb': '159, 216, 255',
      '--bg-deep': '#020611',
      '--bg-mid': '#061327',
      '--bg-glow': '#0b3157',
      '--text': '#eef6ff',
      '--muted': '#93a9c4',
      '--line': 'rgba(159, 216, 255, 0.26)',
      '--line-strong': 'rgba(159, 216, 255, 0.52)',
      '--surface': 'rgba(6, 14, 28, 0.62)',
      '--surface-strong': 'rgba(4, 10, 22, 0.9)',
      '--accent-gradient':
        'linear-gradient(105deg, #e6f6ff 0%, #9fd8ff 34%, #5fa8dc 52%, #f4fbff 68%, #9fd8ff 100%)',
      '--card-bg':
        'linear-gradient(140deg, #091a2d 0%, #040d1a 52%, #0a1e34 100%)',
      '--card-visual':
        'radial-gradient(circle at 50% 42%, rgba(159, 216, 255, 0.18), transparent 56%), linear-gradient(180deg, #071525 0%, #030913 100%)',
    },
    scene: {
      bgTop: '#01040b',
      bgBottom: '#04101f',
      horizon: '#0d3c6b',
      envBg: '#061426',
      mountainFar: '#1d3f70',
      mountainNear: '#0c2447',
      mountainSnow: '#9fc6ec',
      foliageA: '#0b3e6e',
      foliageB: '#3db8f5',
      foliageC: '#c2f1ff',
      chaos: '#c6e9ff',
      garlandA: '#f1fbff',
      garlandB: '#78c8ff',
      star: '#f4fcff',
      starGlow: '#79ccff',
      ballPalette: ['#BFE6FF', '#FFFFFF', '#6FA9D8', '#D9B56B', '#1D4E89', '#A8D8F5'],
      giftPalette: ['#123A66', '#7EA8D0', '#E6F3FF', '#B58B45'],
      lightPalette: ['#E9F8FF', '#BDE8FF', '#8FD5FF'],
      snow: '#F4FBFF',
      floor: '#030B18',
      floorGlow: '#7DC8FF',
      fireworks: [
        ['#BFE6FF', '#FFFFFF', '#6FC4FF'],
        ['#9FD8FF', '#FFE7A3', '#E6F6FF'],
        ['#7CE8E0', '#BFE6FF', '#FFFFFF'],
        ['#C6B8FF', '#E6F6FF', '#9FD8FF'],
      ],
      heart: ['#CDEBFF', '#FFFFFF', '#9FD8FF', '#FFE7C2'],
    },
  },
];
