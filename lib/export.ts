import * as THREE from 'three';
import { getState, useStore } from '@/lib/store';
import { clamp, getAspectNumber } from '@/lib/math';
import { applyKeyframesAt, getEffectivePoseProgress } from '@/lib/keyframes';
import { toast } from '@/lib/toast';
import { FILTER_CSS, type Engine } from '@/lib/engine';
import { updateTemplatePose } from '@/lib/choreographies';

let exportAbort = false;

/**
 * Export the current animation as PNG (single frame) or record one loop pass
 * via MediaRecorder (mp4 / webm / transparent).
 */
export async function startExport(engine: Engine, opts: { resH: number; fps: number }): Promise<void> {
  const state = getState();
  if (state.isExporting) return;

  const format = state.exportFormat;
  const resH = opts.resH || 1080;
  const fps = opts.fps || 60;
  const aspect = getAspectNumber(state.aspectRatio);
  const resW = Math.round((resH * aspect) / 2) * 2;
  const { scene, camera, renderer } = engine;
  const canvas = renderer.domElement;

  /* ------------------------------- PNG frame ------------------------------ */

  if (format === 'png') {
    const outCanvas = document.createElement('canvas');
    outCanvas.width = resW;
    outCanvas.height = resH;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;

    engine.renderFrame();

    if (state.bgMode !== 'transparent') {
      ctx.fillStyle = state.bgColor;
      ctx.fillRect(0, 0, resW, resH);
    }
    ctx.filter = FILTER_CSS[state.colorFilter] || 'none';
    ctx.drawImage(canvas, 0, 0, resW, resH);
    ctx.filter = 'none';
    if (state.vignette > 0.01) {
      const g = ctx.createRadialGradient(resW / 2, resH / 2, resW * 0.25, resW / 2, resH / 2, resW * 0.72);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${(state.vignette * 0.85).toFixed(2)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, resW, resH);
    }
    const a = document.createElement('a');
    a.href = outCanvas.toDataURL('image/png');
    a.download = `web-animation-master-${state.templateId}.png`;
    a.click();
    toast.success('PNG frame downloaded!');
    return;
  }

  /* --------------------------- video recording ---------------------------- */

  if (typeof MediaRecorder === 'undefined') {
    toast.warn('MediaRecorder is not supported in this browser.');
    return;
  }

  const mp4Candidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4;codecs=h264',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const webmCandidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const transparentCandidates = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'];
  const list =
    format === 'mp4' ? mp4Candidates : format === 'transparent' ? transparentCandidates : webmCandidates;
  const mimeType = list.find((m) => MediaRecorder.isTypeSupported(m)) || '';

  useStore.getState().set({ isExporting: true });
  exportAbort = false;

  const prevPlaying = state.isPlaying;
  const prevProgress = state.progress;
  const prevBgMode = state.bgMode;
  const prevSceneBg = scene.background;
  const prevClearColor = renderer.getClearColor(new THREE.Color());
  const prevClearAlpha = renderer.getClearAlpha();

  if (format === 'transparent') {
    useStore.getState().set({ bgMode: 'transparent' });
    scene.background = null;
    renderer.setClearColor(0x000000, 0);
    engine.applyVisualEffects();
  }

  const compCanvas = document.createElement('canvas');
  compCanvas.width = resW;
  compCanvas.height = resH;
  const ctx = compCanvas.getContext('2d', { alpha: true });
  if (!ctx) {
    useStore.getState().set({ isExporting: false });
    return;
  }

  const stream = compCanvas.captureStream(fps);
  const chunks: Blob[] = [];
  let recorder: MediaRecorder;
  try {
    recorder = mimeType
      ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 14_000_000 })
      : new MediaRecorder(stream);
  } catch {
    recorder = new MediaRecorder(stream);
  }

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const finishPromise = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start();

  const durationMs = getState().loopDuration * 1000;
  const startTime = performance.now();

  const renderExportFrame = () => {
    if (exportAbort) {
      if (recorder.state !== 'inactive') recorder.stop();
      return;
    }
    const elapsed = performance.now() - startTime;
    const pct = clamp(elapsed / durationMs, 0, 1);
    const effectiveSpeed = getState().speed * 4.0;

    const progress = (pct * effectiveSpeed) % 1;
    useStore.getState().set({ progress });
    applyKeyframesAt(progress);

    const s = getState();
    updateTemplatePose(engine.cardMeshes, {
      templateId: s.templateId,
      t: getEffectivePoseProgress(progress),
      baseScale: s.cardSize,
      R: s.layoutSize,
      gX: s.gapX,
      gY: s.gapY,
      gZ: s.gapZ,
      organicFloat: s.organicFloat,
      cardScaleX: s.cardScaleX,
      cardScaleY: s.cardScaleY,
    });
    engine.updateCameraAndTilt();
    renderer.render(scene, camera);

    ctx.clearRect(0, 0, resW, resH);
    if (format !== 'transparent') {
      if (s.bgMode === 'gradient') {
        const g = ctx.createRadialGradient(resW / 2, resH * 0.4, 10, resW / 2, resH / 2, resW * 0.7);
        g.addColorStop(0, s.bgColor);
        g.addColorStop(1, '#050508');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, resW, resH);
      } else if (s.bgMode === 'solid') {
        ctx.fillStyle = s.bgColor;
        ctx.fillRect(0, 0, resW, resH);
      }
    }

    ctx.filter = FILTER_CSS[s.colorFilter] || 'none';
    ctx.drawImage(canvas, 0, 0, resW, resH);
    ctx.filter = 'none';

    if (format !== 'transparent' && s.vignette > 0.01) {
      const vg = ctx.createRadialGradient(resW / 2, resH / 2, resW * 0.24, resW / 2, resH / 2, resW * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, `rgba(0,0,0,${(s.vignette * 0.85).toFixed(2)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, resW, resH);
    }

    if (elapsed < durationMs) {
      requestAnimationFrame(renderExportFrame);
    } else {
      if (recorder.state !== 'inactive') recorder.stop();
    }
  };

  requestAnimationFrame(renderExportFrame);
  await finishPromise;

  if (!exportAbort && chunks.length > 0) {
    const ext = format === 'transparent' ? 'webm' : format;
    const blob = new Blob(chunks, { type: mimeType || (format === 'mp4' ? 'video/mp4' : 'video/webm') });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `web-animation-master-${state.templateId}-${state.loopDuration}s${format === 'transparent' ? '-transparent' : ''}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast.success(`${format === 'transparent' ? 'Transparent Video' : format.toUpperCase()} export complete!`);
  } else if (exportAbort) {
    toast.warn('Export cancelled');
  }

  useStore.getState().set({ bgMode: prevBgMode });
  scene.background = prevSceneBg;
  renderer.setClearColor(prevClearColor, prevClearAlpha);
  engine.applyVisualEffects();

  useStore.getState().set({ isExporting: false, isPlaying: prevPlaying, progress: prevProgress });
}

export function cancelExport(): void {
  exportAbort = true;
}