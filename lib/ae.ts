import * as THREE from 'three';
import { getState, useStore } from '@/lib/store';
import { getTemplate, TEMPLATES } from '@/lib/templates';
import { applyKeyframesAt, getEffectivePoseProgress } from '@/lib/keyframes';
import { toast } from '@/lib/toast';
import type { Engine } from '@/lib/engine';
import { updateTemplatePose } from '@/lib/choreographies';

interface CepWindow extends Window {
  __adobe_cep__?: { evalScript?: (script: string, cb: (res: string) => void) => void };
}

function evalExtendScript(script: string): Promise<string | null> {
  return new Promise((resolve) => {
    const w = window as CepWindow;
    if (w.__adobe_cep__ && typeof w.__adobe_cep__.evalScript === 'function') {
      w.__adobe_cep__.evalScript(script, (res) => resolve(res));
    } else {
      resolve(null);
    }
  });
}

/**
 * Bake every frame of one loop pass into per-card world transforms — the same
 * data After Effects' native 3D layers consume. Live editor state is restored.
 */
export function bakeAnimationForAfterEffects(engine: Engine, sampleFps = 25): Record<string, unknown> {
  const { scene: _s, camera, worldGroup } = engine;
  void _s;

  const prev = { ...getState() };

  const duration = prev.loopDuration;
  const totalFrames = Math.max(2, Math.round(duration * sampleFps));
  const effectiveSpeed = prev.speed * 4.0;
  const tplObj = getTemplate(prev.templateId) ?? TEMPLATES.find((t) => t.id === prev.templateId);
  const frames: unknown[] = [];

  for (let f = 0; f <= totalFrames; f++) {
    const timeSec = f / sampleFps;
    const norm = f / totalFrames;
    const simProgress = (norm * effectiveSpeed) % 1;

    useStore.getState().set({ progress: simProgress });
    applyKeyframesAt(simProgress);

    const s = getState();
    updateTemplatePose(engine.cardMeshes, {
      templateId: s.templateId,
      t: getEffectivePoseProgress(simProgress),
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
    worldGroup.updateMatrixWorld(true);

    const cardsData = engine.cardMeshes.map((card) => {
      const worldPos = new THREE.Vector3();
      const worldQuat = new THREE.Quaternion();
      const worldScale = new THREE.Vector3();
      card.matrixWorld.decompose(worldPos, worldQuat, worldScale);
      const euler = new THREE.Euler().setFromQuaternion(worldQuat, 'YXZ');

      return {
        x: Number(worldPos.x.toFixed(4)),
        y: Number(worldPos.y.toFixed(4)),
        z: Number(worldPos.z.toFixed(4)),
        rx: Number(euler.x.toFixed(4)),
        ry: Number(euler.y.toFixed(4)),
        rz: Number(euler.z.toFixed(4)),
        sx: Number((worldScale.x * getState().cardRatio).toFixed(4)),
        sy: Number(worldScale.y.toFixed(4)),
        visible: card.visible,
      };
    });

    frames.push({
      time: Number(timeSec.toFixed(4)),
      camera: {
        x: Number(camera.position.x.toFixed(4)),
        y: Number(camera.position.y.toFixed(4)),
        z: Number(camera.position.z.toFixed(4)),
        fov: getState().fov,
      },
      cards: cardsData,
    });
  }

  // Restore live editor state
  useStore.getState().set({
    progress: prev.progress,
    pitch: prev.pitch,
    yaw: prev.yaw,
    roll: prev.roll,
    camX: prev.camX,
    camY: prev.camY,
    camZoom: prev.camZoom,
    fov: prev.fov,
    cardSize: prev.cardSize,
    cardScaleX: prev.cardScaleX,
    cardScaleY: prev.cardScaleY,
    layoutSize: prev.layoutSize,
    gapX: prev.gapX,
    gapY: prev.gapY,
    gapZ: prev.gapZ,
    animFrozen: prev.animFrozen,
  });

  const s = getState();
  updateTemplatePose(engine.cardMeshes, {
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
  engine.updateCameraAndTilt();

  return {
    templateId: s.templateId,
    templateName: tplObj ? tplObj.name : s.templateId,
    duration,
    fps: sampleFps,
    cardWidth: Math.round(360 * s.cardRatio),
    cardHeight: 360,
    frames,
  };
}

/** Send the baked 3D animation to After Effects via CEP, or download the JSON. */
export async function sendToAfterEffects(engine: Engine): Promise<void> {
  toast.info('Baking 3D animation keyframes...');
  const payload = bakeAnimationForAfterEffects(engine, 25);
  const jsonStr = JSON.stringify(payload);

  const w = window as CepWindow;
  if (w.__adobe_cep__) {
    const rawRes = await evalExtendScript(`wamBuildNative3DComp(${JSON.stringify(jsonStr)})`);
    try {
      const parsed = JSON.parse(rawRes || '{}');
      if (parsed.ok) {
        toast.success(parsed.message || 'Sent 3D layers to After Effects!');
      } else {
        toast.warn(parsed.error || 'After Effects host returned an error.');
      }
    } catch {
      toast.success('Sent 3D composition to After Effects!');
    }
  } else {
    // Browser fallback: download baked AE 3D keyframe JSON for hostscript.jsx
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wam-ae-3d-${getState().templateId}-${getState().loopDuration}s.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast.success('Running in browser — downloaded AE 3D Keyframe JSON!');
  }
}