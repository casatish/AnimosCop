'use client';

import React, { forwardRef } from 'react';
import { useStore } from '@/lib/store';
import { addMediaFiles } from '@/lib/media';

export type StageEngineRefs = {
  canvas: React.MutableRefObject<HTMLCanvasElement | null>;
  canvasFrame: React.MutableRefObject<HTMLDivElement | null>;
  stageWrapper: React.MutableRefObject<HTMLDivElement | null>;
  vignetteOverlay: React.MutableRefObject<HTMLDivElement | null>;
  hudCamera: React.MutableRefObject<HTMLDivElement | null>;
};

interface StageProps {
  engineRefs: StageEngineRefs;
}

// Center stage: canvas frame with vignette overlay + HUD hints.
function StageImpl({ engineRefs }: StageProps, ref: React.ForwardedRef<HTMLElement>) {
  const aspectRatio = useStore((s) => s.aspectRatio);
  const vignette = useStore((s) => s.vignette);

  const [wStr, hStr] = aspectRatio.split(':');
  const w = parseInt(wStr, 10) || 16;
  const h = parseInt(hStr, 10) || 9;

  return (
    <main ref={ref} className="flex-1 flex flex-col min-w-0 bg-studio-bg relative">
      <div
        id="stage-wrapper"
        ref={engineRefs.stageWrapper}
        className="flex-1 flex items-center justify-center p-3 sm:p-6 overflow-hidden relative"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer && e.dataTransfer.files) addMediaFiles(Array.from(e.dataTransfer.files));
        }}
      >
        <div
          id="canvas-frame"
          ref={engineRefs.canvasFrame}
          className="relative rounded-2xl overflow-hidden shadow-2xl shadow-black/70 border border-studio-border transition-all duration-200"
          style={{
            width: '100%',
            maxWidth: '100%',
            aspectRatio: `${w} / ${h}`,
          }}
        >
          <canvas id="viewport-canvas" ref={engineRefs.canvas}></canvas>
          <div
            id="vignette-overlay"
            ref={engineRefs.vignetteOverlay}
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
            style={{
              background: 'radial-gradient(circle, transparent 52%, rgba(0,0,0,0.85) 100%)',
              opacity: vignette,
            }}
          ></div>
        </div>

        <div className="pointer-events-none absolute bottom-3 left-3 hidden sm:flex text-[10px] text-zinc-300/90 bg-zinc-950/70 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10">
          Left-Drag: Pan X • Right-Drag: Pan Y • Scroll: Zoom
        </div>
        <div
          id="hud-camera"
          ref={engineRefs.hudCamera}
          className="pointer-events-none absolute bottom-3 right-3 hidden sm:flex text-[10px] font-mono text-zinc-300/90 bg-zinc-950/70 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10"
        >
          X: 0.0&nbsp;&nbsp;Y: 0.0&nbsp;&nbsp;Zoom: 0.0
        </div>
      </div>
    </main>
  );
}

const Stage = forwardRef(StageImpl);

export default Stage;