import type { ThemePresetId } from '@/core';

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  polarity: 'light' | 'dark';
  description: string;
  themeColor: string;
}

export const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {
  'meadow-light': {
    id: 'meadow-light',
    name: 'Meadow Light',
    polarity: 'light',
    description: 'Warm parchment canvas with soft sage accents.',
    themeColor: '#F6F2E9',
  },
  'moonlit-moss': {
    id: 'moonlit-moss',
    name: 'Moonlit Moss',
    polarity: 'dark',
    description: 'Deep forest-slate with misty sage & lavender hints.',
    themeColor: '#151A17',
  },
};

export const THEME_BOOT_KEYS = {
  mode: 'deer-diary-theme-mode',
  fontScale: 'deer-diary-font-scale',
} as const;
