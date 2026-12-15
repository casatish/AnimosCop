import * as THREE from 'three';
import { getState, useStore } from '@/lib/store';
import { TAU, clamp, getAspectNumber } from '@/lib/math';
import { updateTemplatePose } from '@/lib/choreographies';
import { applyKeyframesAt, getEffectivePoseProgress } from '@/lib/keyframes';
import { getGlossTexture, getSampleTexture } from '@/lib/samples';
import { getCachedTexture } from '@/lib/media';

/* ---------------------------------- types --------------------------------- */

export interface EngineRefs {
  canvas: HTMLCanvasElement;
  canvasFrame: HTMLDivElement;
  stageWrapper: HTMLDivElement;
  vignetteOverlay: HTMLDivElement;
  hudCamera: HTMLDivElement;
}

export interface Engine {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  worldGroup: THREE.Group;
  cardMeshes: THREE.Group[];
  rebuildCards: () => void;
  applyVisualEffects: () => void;
  updateCameraAndTilt: () => void;
  resizeViewport: () => void;
  renderFrame: () => void;
  start: () => void;
  dispose: () => void;
}

/* ----------------------------- color filters ------------------------------ */

export const FILTER_CSS: Record<string, string> = {
  none: 'none',
  vivid: 'saturate(1.45) contrast(1.08)',
  cinematic: 'contrast(1.22) saturate(0.88) brightness(0.96)',
  noir: 'grayscale(1) contrast(1.32)',
  warm: 'sepia(0.28) saturate(1.25) brightness(1.03)',
  cool: 'hue-rotate(16deg) saturate(1.12) brightness(1.02)',
  cyber: 'saturate(1.65) hue-rotate(-14deg) contrast(1.18)',
  vintage: 'sepia(0.42) contrast(0.94) brightness(1.04)',
};

/* --------------------------- rounded plane geom --------------------------- */

export function createRoundedPlaneGeometry(w: number, h: number, r: number): THREE.ShapeGeometry {
  w = Math.max(0.05, w);
  h = Math.max(0.05, h);
  r = clamp(r, 0, Math.min(w, h) * 0.48);

  const x = -w / 2;
  const y = -h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const geom = new THREE.ShapeGeometry(shape, 12);

  // Normalize UVs to 0..1
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  }
  uv.needsUpdate = true;
  return geom;
}

/* ------------------------------ card textures ----------------------------- */

function cardTexture(index: number): THREE.Texture {
  const items = getState().userImages;
  if (items.length > 0) {
    const item = items[index % items.length];
    const tex = getCachedTexture(item);
    if (tex) return tex;
  }
  return getSampleTexture(index);
}

/* --------------------------------- engine --------------------------------- */

export function createEngine(refs: EngineRefs): Engine {
  const { canvas, canvasFrame, stageWrapper, vignetteOverlay, hudCamera } = refs;
  const state = getState();

  // Scene
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(state.bgColor);
  scene.fog = new THREE.FogExp2(state.bgColor, 0.015);

  const aspect = getAspectNumber(state.aspectRatio);
  const camera = new THREE.PerspectiveCamera(state.fov, aspect, 0.1, 250);
  camera.position.set(0, 0, 14);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  let cardMeshes: THREE.Group[] = [];

  /* ---------------------------- rebuild cards ----------------------------- */

  function rebuildCards(): void {
    // Dispose existing children (geometry + materials)
    for (const card of cardMeshes) {
      card.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          const mat = mesh.material as THREE.Material | THREE.Material[];
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
      });
      worldGroup.remove(card);
    }
    cardMeshes = [];

    const s = getState();
    const count = Math.max(1, Math.round(s.cardCount));
    const baseH = 1.0;
    const baseW = baseH * s.cardRatio;

    const frontGeom = createRoundedPlaneGeometry(baseW, baseH, s.cornerRadius);
    const borderGeom = createRoundedPlaneGeometry(baseW + 0.045, baseH + 0.045, s.cornerRadius + 0.02);
    const shadowGeom = createRoundedPlaneGeometry(baseW + 0.14, baseH + 0.14, s.cornerRadius + 0.05);

    for (let i = 0; i < count; i++) {
      const card = new THREE.Group();

      const tex = cardTexture(i);

      const frontMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
      const front = new THREE.Mesh(frontGeom, frontMat);
      front.position.z = 0.004;
      card.add(front);

      const backMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
      const back = new THREE.Mesh(frontGeom, backMat);
      back.rotation.y = Math.PI;
      back.position.z = -0.004;
      card.add(back);

      const borderMat = new THREE.MeshBasicMaterial({
        color: 0x818cf8,
        transparent: true,
        opacity: s.glow * 0.45,
        side: THREE.DoubleSide,
      });
      const border = new THREE.Mesh(borderGeom, borderMat);
      border.position.z = 0;
      card.add(border);

      const shadowMat = new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: s.shadow * 0.48,
        side: THREE.FrontSide,
        depthWrite: false,
      });
      const shadow = new THREE.Mesh(shadowGeom, shadowMat);
      shadow.position.set(0.05, -0.06, -0.025);
      card.add(shadow);

      const glossMat = new THREE.MeshBasicMaterial({
        map: getGlossTexture(),
        transparent: true,
        opacity: s.gloss ? 0.35 : 0,
        depthWrite: false,
      });
      const gloss = new THREE.Mesh(frontGeom, glossMat);
      gloss.position.z = 0.007;
      card.add(gloss);

      card.userData = { index: i, frontMat, backMat, borderMat, shadowMat, glossMat };
      worldGroup.add(card);
      cardMeshes.push(card);
    }

    updateTemplatePose(cardMeshes, {
      templateId: getState().templateId,
      t: getState().progress,
      baseScale: getState().cardSize,
      R: getState().layoutSize,
      gX: getState().gapX,
      gY: getState().gapY,
      gZ: getState().gapZ,
      organicFloat: getState().organicFloat,
      cardScaleX: getState().cardScaleX,
      cardScaleY: getState().cardScaleY,
    });
  }

  /* -------------------------- visual effects ------------------------------ */

  function applyVisualEffects(): void {
    const s = getState();
    canvas.style.filter = FILTER_CSS[s.colorFilter] ?? 'none';

    if (s.bgMode === 'transparent') {
      scene.background = null;
      renderer.setClearColor(0x000000, 0);
      canvasFrame.classList.add('checkerboard');
      canvasFrame.style.background = '';
    } else if (s.bgMode === 'gradient') {
      canvasFrame.classList.remove('checkerboard');
      scene.background = null;
      renderer.setClearColor(0x000000, 0);
      canvasFrame.style.background = `radial-gradient(circle at 50% 40%, ${s.bgColor} 0%, #050508 100%)`;
    } else {
      canvasFrame.classList.remove('checkerboard');
      canvasFrame.style.background = s.bgColor;
      scene.background = new THREE.Color(s.bgColor);
      renderer.setClearColor(new THREE.Color(s.bgColor), 1);
    }

    const fog = scene.fog as THREE.FogExp2;
    fog.color = new THREE.Color(s.bgMode === 'transparent' ? '#09090d' : s.bgColor);
    fog.density = s.fog * 0.065;

    vignetteOverlay.style.opacity = String(s.vignette);

    for (const card of cardMeshes) {
      const ud = card.userData as { shadowMat: THREE.MeshBasicMaterial; borderMat: THREE.MeshBasicMaterial; glossMat: THREE.MeshBasicMaterial };
      ud.shadowMat.opacity = s.shadow * 0.48;
      ud.borderMat.opacity = s.glow * 0.45;
      ud.glossMat.opacity = s.gloss ? 0.35 : 0;
    }
  }

  /* ------------------------- camera / tilt / HUD -------------------------- */

  function updateCameraAndTilt(): void {
    const s = getState();
    worldGroup.rotation.set(
      THREE.MathUtils.degToRad(s.pitch),
      THREE.MathUtils.degToRad(s.yaw),
      THREE.MathUtils.degToRad(s.roll),
    );
    camera.position.x = s.camX * 1.1;
    camera.position.y = s.camY * 0.9;
    camera.position.z = clamp(14 - s.camZoom * 0.95, 3.5, 28);
    camera.fov = s.fov;
    camera.updateProjectionMatrix();
    camera.lookAt(camera.position.x, camera.position.y, 0);
    hudCamera.textContent = `X: ${s.camX.toFixed(1)}  Y: ${s.camY.toFixed(1)}  Zoom: ${s.camZoom.toFixed(1)}`;
  }

  /* -------------------------------- resize --------------------------------- */

  function resizeViewport(): void {
    const rect = stageWrapper.getBoundingClientRect();
    const pad = window.innerWidth < 640 ? 24 : 48;
    const availW = Math.max(200, rect.width - pad);
    const availH = Math.max(160, rect.height - pad);
    const aspect = getAspectNumber(getState().aspectRatio);

    let w = availW;
    let h = w / aspect;
    if (h > availH) {
      h = availH;
      w = h * aspect;
    }

    canvasFrame.style.width = `${Math.floor(w)}px`;
    canvasFrame.style.height = `${Math.floor(h)}px`;
    renderer.setSize(Math.floor(w), Math.floor(h), false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }

  /* ------------------------------ interaction ----------------------------- */

  const setZoom = (zoom: number) => {
    useStore.setState({ camZoom: Number(clamp(zoom, -10, 10).toFixed(2)) });
    updateCameraAndTilt();
  };

  const onMouseWheel = (e: WheelEvent) => {
    e.preventDefault();
    setZoom(getState().camZoom - Math.sign(e.deltaY) * 0.45);
  };

  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartCamX = 0;
  let dragStartCamY = 0;

  const onMouseDown = (e: MouseEvent) => {
    if (e.button !== 0 && e.button !== 2) return;
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragStartCamX = getState().camX;
    dragStartCamY = getState().camY;
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (e.buttons & 2) {
      useStore.setState({ camY: Number(clamp(dragStartCamY + dy * 0.025, -10, 10).toFixed(2)) });
    } else {
      useStore.setState({ camX: Number(clamp(dragStartCamX - dx * 0.025, -10, 10).toFixed(2)) });
    }
    updateCameraAndTilt();
  };

  const onMouseUp = () => {
    isDragging = false;
  };

  const onContextMenu = (e: MouseEvent) => e.preventDefault();

  let lastTouchX = 0;
  let lastTouchY = 0;
  let lastTouchDist = 0;

  const onTouchStart = (e: TouchEvent) => {
    if (e.touches.length === 1) {
      lastTouchX = e.touches[0].clientX;
      lastTouchY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      lastTouchDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      );
    }
  };

  const onTouchMove = (e: TouchEvent) => {
    e.preventDefault();
    if (e.touches.length === 1) {
      const dx = e.touches[0].clientX - lastTouchX;
      const dy = e.touches[0].clientY - lastTouchY;
      lastTouchX = e.touches[0].clientX;
      lastTouchY = e.touches[0].clientY;
      useStore.setState({
        camX: Number(clamp(getState().camX - dx * 0.025, -10, 10).toFixed(2)),
        camY: Number(clamp(getState().camY + dy * 0.025, -10, 10).toFixed(2)),
      });
      updateCameraAndTilt();
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      );
      setZoom(getState().camZoom + (dist - lastTouchDist) * 0.04);
      lastTouchDist = dist;
    }
  };

  canvas.addEventListener('wheel', onMouseWheel, { passive: false });
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', onContextMenu);
  canvas.addEventListener('touchstart', onTouchStart, { passive: true });
  canvas.addEventListener('touchmove', onTouchMove, { passive: false });

  const resizeObserver = new ResizeObserver(() => resizeViewport());
  resizeObserver.observe(stageWrapper);
  const onWinResize = () => resizeViewport();
  window.addEventListener('resize', onWinResize);

  /* ----------------------------- animation loop --------------------------- */

  let raf = 0;
  let last = performance.now();
  let disposed = false;

  function renderFrame(): void {
    const s = getState();
    updateTemplatePose(cardMeshes, {
      templateId: s.templateId,
      t: getEffectivePoseProgress(s.progress),
      baseScale: s.cardSize,
      R: s.layoutSize,
      gX: s.gapX,
      gY: s.gapY,
      gZ: s.gapZ,
      organicFloat: s.organicFloat,
      cardScaleX: s.cardScaleX,
      cardScaleY: s.cardScaleY,
    });
    updateCameraAndTilt();
    renderer.render(scene, camera);
  }

  function animate(now: number): void {
    if (disposed) return;
    raf = requestAnimationFrame(animate);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    const st = getState();
    if (!st.isExporting) {
      if (st.isPlaying && st.speed > 0) {
        let next = st.progress + (dt * (st.speed * 4.0)) / st.loopDuration;
        if (st.loopPlayback) {
          next = next % 1;
          useStore.setState({ progress: next });
        } else if (next >= 1) {
          useStore.setState({ progress: 1, isPlaying: false });
        } else {
          useStore.setState({ progress: next });
        }
      }
      applyKeyframesAt(getState().progress);
    }

    renderFrame();
  }

  function start(): void {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(animate);
  }

  function dispose(): void {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    canvas.removeEventListener('wheel', onMouseWheel);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    canvas.removeEventListener('contextmenu', onContextMenu);
    canvas.removeEventListener('touchstart', onTouchStart);
    canvas.removeEventListener('touchmove', onTouchMove);
    resizeObserver.disconnect();
    window.removeEventListener('resize', onWinResize);
    for (const card of cardMeshes) {
      card.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          const mat = mesh.material as THREE.Material | THREE.Material[];
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
      });
    }
    cardMeshes = [];
    renderer.dispose();
  }

  return {
    scene,
    camera,
    renderer,
    worldGroup,
    get cardMeshes() {
      return cardMeshes;
    },
    rebuildCards,
    applyVisualEffects,
    updateCameraAndTilt,
    resizeViewport,
    renderFrame,
    start,
    dispose,
  } as Engine;
}

/* ------------------------------- singleton -------------------------------- */

let engineInstance: Engine | null = null;

export function getEngine(): Engine | null {
  return engineInstance;
}

export function initEngine(refs: EngineRefs): Engine {
  if (engineInstance) engineInstance.dispose();
  engineInstance = createEngine(refs);
  return engineInstance;
}

export function destroyEngine(): void {
  if (engineInstance) {
    engineInstance.dispose();
    engineInstance = null;
  }
}