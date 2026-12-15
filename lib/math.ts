/** Shared math helpers — identical semantics to the source app. */

export const TAU = Math.PI * 2;

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function getAspectNumber(ratio: string): number {
  const parts = ratio.split(':');
  const a = parseFloat(parts[0]);
  const b = parseFloat(parts[1]);
  if (!isFinite(a) || !isFinite(b) || b === 0) return 16 / 9;
  return a / b;
}