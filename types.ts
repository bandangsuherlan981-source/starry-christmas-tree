export enum TreeMode {
  CHAOS = 'CHAOS',
  FORMED = 'FORMED',
}

export type ThemeId = 'blush' | 'emerald' | 'ice';

export type GestureAction = 'fireworks' | 'meteor' | 'wish' | 'theme';

export interface CardData {
  recipient: string;
  message: string;
  sender: string;
}

export interface Coordinates {
  x: number;
  y: number;
  z: number;
}

export interface ParticleData {
  chaosPos: [number, number, number];
  formedPos: [number, number, number];
  speed: number;
  color: string;
}
