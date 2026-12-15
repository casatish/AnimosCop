import { easeInOutCubic } from '@/lib/math';
import { getState, useStore, type KeyframeSnapshot } from '@/lib/store';

export const KF_THRESHOLD = 0.012;

const KF_FIELDS = [
  'pitch',
  'yaw',
  'roll',
  'camX',
  'camY',
  'camZoom',
  'fov',
  'cardSize',
  'cardScaleX',
  'cardScaleY',
  'layoutSize',
  'gapX',
  'gapY',
  'gapZ',
] as const;

/** Capture the current pose as a keyframe snapshot. */
export function captureKeyframeSnapshot(): KeyframeSnapshot {
  const s = getState();
  return {
    t: s.progress,
    pitch: s.pitch,
    yaw: s.yaw,
    roll: s.roll,
    camX: s.camX,
    camY: s.camY,
    camZoom: s.camZoom,
    fov: s.fov,
    cardSize: s.cardSize,
    cardScaleX: s.cardScaleX,
    cardScaleY: s.cardScaleY,
    layoutSize: s.layoutSize,
    gapX: s.gapX,
    gapY: s.gapY,
    gapZ: s.gapZ,
    animFrozen: s.animFrozen,
  };
}

/** Add or replace a keyframe near time t. Returns 'added' | 'replaced'. */
export function recordKeyframeAt(t: number): 'added' | 'replaced' {
  const kfs = getState().keyframes;
  let best = -1;
  let bestDist = Infinity;
  for (let i = 0; i < kfs.length; i++) {
    const d = Math.abs(kfs[i].t - t);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  const kf = captureKeyframeSnapshot();
  kf.t = t;
  if (best >= 0 && bestDist <= KF_THRESHOLD) {
    const next = kfs.slice();
    next[best] = kf;
    next.sort((a, b) => a.t - b.t);
    useStore.getState().set({ keyframes: next });
    return 'replaced';
  }
  const merged = [...kfs, kf].sort((a, b) => a.t - b.t);
  useStore.getState().set({ keyframes: merged });
  return 'added';
}

/** Sorted keyframes helper. */
export function sortedKeyframes(): KeyframeSnapshot[] {
  return getState().keyframes.slice().sort((a, b) => a.t - b.t);
}

/**
 * Effective choreography time for a given timeline progress t.
 * Mirrors the source: reverse folding + freeze holds.
 */
export function getEffectivePoseProgress(t: number): number {
  const s = getState();
  const baseT = s.reverse ? (1 - t) % 1 : t;
  const kfs = sortedKeyframes();
  if (kfs.length === 0) {
    return s.manualFreezeActive ? s.manualFreezePose : baseT;
  }
  // Find the segment anchor: last kf with kf.t <= t (or the first).
  let anchor = kfs[0];
  for (const kf of kfs) {
    if (kf.t <= t) anchor = kf;
    else break;
  }
  const raw = anchor.animFrozen ? anchor.t : t;
  return s.reverse ? (1 - raw) % 1 : raw;
}

/** Apply interpolated keyframe values at time t into the store. */
export function applyKeyframesAt(t: number): void {
  const kfs = sortedKeyframes();
  if (kfs.length === 0) return;

  let a: KeyframeSnapshot;
  let b: KeyframeSnapshot;
  let mix = 0;
  if (t <= kfs[0].t) {
    a = kfs[0];
    b = kfs[0];
  } else if (t >= kfs[kfs.length - 1].t) {
    a = kfs[kfs.length - 1];
    b = kfs[kfs.length - 1];
  } else {
    let seg = 0;
    for (let i = 0; i < kfs.length - 1; i++) {
      if (t >= kfs[i].t && t <= kfs[i + 1].t) {
        seg = i;
        break;
      }
    }
    a = kfs[seg];
    b = kfs[seg + 1];
    const span = Math.max(1e-6, b.t - a.t);
    mix = easeInOutCubic((t - a.t) / span);
  }

  const patch: Record<string, number | boolean> = {};
  for (const key of KF_FIELDS) {
    const av = a[key];
    const bv = b[key];
    const avN = typeof av === 'number' ? av : 1;
    const bvN = typeof bv === 'number' ? bv : 1;
    (patch as Record<string, number>)[key] = avN + (bvN - avN) * mix;
  }
  patch.animFrozen = a.animFrozen;
  getState().set(patch as never);
}