import * as THREE from 'three';

/** Built-in sample card textures — identical to the source app. */

interface Palette {
  bg: string;
  fg: string;
  title: string;
  sub: string;
  accent: string;
}

const SAMPLE_PALETTES: Palette[] = [
  { bg: '#4e553b', fg: '#f4f4ef', title: '2026', sub: 'NOV', accent: '#9aa37e' },
  { bg: '#151714', fg: '#f2f2ec', title: 'BARCELONA', sub: 'MADRID • SEVILLA', accent: '#6b7556' },
  { bg: '#ebeae2', fg: '#2b3022', title: '0034 - 0095', sub: 'STUDIO ARCHIVE', accent: '#7c8566' },
  { bg: '#263834', fg: '#eef3ef', title: 'NORTH AVE', sub: 'BOTANICAL EDITION', accent: '#8cb3a6' },
  { bg: '#eae8df', fg: '#393e2c', title: 'ULTIMATE TASTE', sub: 'CURATED SERIES', accent: '#626b4e' },
  { bg: '#303b31', fg: '#f7f7f2', title: '0316 AVE', sub: 'THU • AUTUMN', accent: '#a8b58c' },
  { bg: '#1a232e', fg: '#e2f1ff', title: 'AI STUDIO', sub: 'NEURAL MOTION', accent: '#38bdf8' },
  { bg: '#2b2d26', fg: '#f5f5ef', title: '12K', sub: 'CONTRIBUTOR WORLDWIDE', accent: '#9aa37e' },
];

const sampleCache = new Map<number, THREE.CanvasTexture>();

export function getSampleTexture(idx: number): THREE.CanvasTexture {
  const cached = sampleCache.get(idx);
  if (cached) return cached;

  const p = SAMPLE_PALETTES[idx % SAMPLE_PALETTES.length];
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 400);
  grad.addColorStop(0, p.bg);
  grad.addColorStop(1, '#111310');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 400);

  // Accent circles
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.arc(510, 95, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(120, 330, 85, 0, Math.PI * 2);
  ctx.fill();

  // Border frame
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = p.fg;
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, 588, 348);

  // Title
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.fg;
  ctx.textAlign = 'center';
  ctx.font = '700 46px Inter, system-ui, sans-serif';
  ctx.fillText(p.title, 320, 195);

  // Subtitle
  ctx.globalAlpha = 0.72;
  ctx.font = '500 18px Inter, system-ui, sans-serif';
  ctx.fillText(p.sub, 320, 240);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  sampleCache.set(idx, tex);
  return tex;
}

let gloss: THREE.CanvasTexture | null = null;

/** Vertical highlight sheen used on cards when gloss is enabled. */
export function getGlossTexture(): THREE.CanvasTexture {
  if (gloss) return gloss;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.32)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.04)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  gloss = new THREE.CanvasTexture(canvas);
  return gloss;
}

/** Filenames bundled under public/samples (AI_600_01..18 + AI_001..015). */
export const BUNDLED_SAMPLES: string[] = [
  ...Array.from({ length: 18 }, (_, i) => `/samples/AI_600_${String(i + 1).padStart(2, '0')}.png`),
  ...Array.from({ length: 15 }, (_, i) => `/samples/AI_${String(i + 1).padStart(3, '0')}.png`),
];