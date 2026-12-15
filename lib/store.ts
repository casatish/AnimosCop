import { create } from 'zustand';

/** Media item: either a bundled sample image or a user-uploaded file. */
export interface MediaItem {
  id: string;
  kind: 'image' | 'video';
  /** URL for images, object URL for videos. */
  url: string;
  /** Object URL that must be revoked on removal (images from /samples are null). */
  objectUrl: string | null;
  name: string;
  /** Texture provided by the engine once loaded. */
  textureReady: boolean;
}

/** One captured keyframe pose — 14 numeric fields + time + freeze flag. */
export interface KeyframeSnapshot {
  t: number;
  pitch: number;
  yaw: number;
  roll: number;
  camX: number;
  camY: number;
  camZoom: number;
  fov: number;
  cardSize: number;
  cardScaleX: number;
  cardScaleY: number;
  layoutSize: number;
  gapX: number;
  gapY: number;
  gapZ: number;
  animFrozen: boolean;
}

export type ColorFilter =
  | 'none'
  | 'vivid'
  | 'cinematic'
  | 'noir'
  | 'warm'
  | 'cool'
  | 'cyber'
  | 'vintage';

export type BgMode = 'solid' | 'gradient' | 'transparent';
export type ExportFormat = 'mp4' | 'webm' | 'transparent' | 'png';

export interface EditorState {
  // Template / UI
  templateId: string;
  activeCategory: string;
  searchQuery: string;
  sidebarTab: 'templates' | 'media';

  // Playback
  aspectRatio: string;
  isPlaying: boolean;
  loopPlayback: boolean;
  animFrozen: boolean;
  manualFreezeActive: boolean;
  manualFreezePose: number;
  progress: number;
  speed: number;
  loopDuration: number;
  reverse: boolean;
  organicFloat: boolean;

  // Card layout
  cardSize: number;
  cardScaleX: number;
  cardScaleY: number;
  cardCount: number;
  layoutSize: number;
  gapX: number;
  gapY: number;
  gapZ: number;
  cardRatio: number;
  cornerRadius: number;

  // Camera & tilt
  pitch: number;
  yaw: number;
  roll: number;
  camX: number;
  camY: number;
  camZoom: number;
  fov: number;

  // Visual effects
  colorFilter: ColorFilter;
  bgMode: BgMode;
  bgColor: string;
  shadow: number;
  glow: number;
  fog: number;
  vignette: number;
  gloss: boolean;

  // Export
  exportFormat: ExportFormat;
  isExporting: boolean;

  // Content
  userImages: MediaItem[];
  keyframes: KeyframeSnapshot[];

  // Actions
  set: (partial: Partial<EditorState>) => void;
  resetAllDefaults: () => void;
  addKeyframe: (kf: KeyframeSnapshot) => void;
  removeKeyframeAt: (t: number, threshold: number) => number;
}

export const DEFAULTS = {
  templateId: 'bloom-belt-fold',
  activeCategory: 'All',
  searchQuery: '',
  aspectRatio: '16:9',
  isPlaying: true,
  loopPlayback: true,
  animFrozen: false,
  manualFreezeActive: false,
  manualFreezePose: 0,
  progress: 0,
  speed: 0.25,
  loopDuration: 15,
  reverse: false,
  organicFloat: true,
  cardSize: 2.2,
  cardScaleX: 1.0,
  cardScaleY: 1.0,
  cardCount: 12,
  layoutSize: 7.5,
  gapX: 1.0,
  gapY: 1.0,
  gapZ: 1.0,
  cardRatio: 1.7778,
  cornerRadius: 0.12,
  pitch: 0,
  yaw: 0,
  roll: 0,
  camX: 0,
  camY: 0,
  camZoom: 0,
  fov: 45,
  colorFilter: 'none' as ColorFilter,
  bgMode: 'solid' as BgMode,
  bgColor: '#09090d',
  shadow: 0.45,
  glow: 0.3,
  fog: 0.2,
  vignette: 0.25,
  gloss: true,
  exportFormat: 'mp4' as ExportFormat,
  isExporting: false,
} as const;

export const useStore = create<EditorState>((set, get) => ({
  ...DEFAULTS,
  sidebarTab: 'templates',
  userImages: [],
  keyframes: [],

  set: (partial) => set(partial),

  resetAllDefaults: () => {
    // Dispose user media handled by engine watching userImages.
    set({
      ...DEFAULTS,
      keyframes: [],
      sidebarTab: 'templates',
    });
  },

  addKeyframe: (kf) => set({ keyframes: [...get().keyframes, kf] }),

  removeKeyframeAt: (t, threshold) => {
    const kfs = get().keyframes;
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < kfs.length; i++) {
      const d = Math.abs(kfs[i].t - t);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    if (best >= 0 && bestDist <= threshold) {
      set({ keyframes: kfs.filter((_, i) => i !== best) });
      return best;
    }
    return -1;
  },
}));

/** Non-reactive read for per-frame engine use. */
export const getState = (): EditorState => useStore.getState();