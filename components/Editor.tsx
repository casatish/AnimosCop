'use client';

import { useEffect, useRef, useState } from 'react';
import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';
import Stage from '@/components/Stage';
import Inspector from '@/components/Inspector';
import KeyframeBar from '@/components/KeyframeBar';
import Timeline from '@/components/Timeline';
import ExportModal from '@/components/ExportModal';
import { initEngine, destroyEngine, getEngine } from '@/lib/engine';
import { addMediaFiles } from '@/lib/media';
import { sendToAfterEffects } from '@/lib/ae';

export default function Editor() {
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasFrameRef = useRef<HTMLDivElement>(null);
  const stageWrapperRef = useRef<HTMLDivElement>(null);
  const vignetteOverlayRef = useRef<HTMLDivElement>(null);
  const hudCameraRef = useRef<HTMLDivElement>(null);
  const inputFilesRef = useRef<HTMLInputElement>(null);
  const inputFolderRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const engine = initEngine({
      canvas: canvasRef.current!,
      canvasFrame: canvasFrameRef.current!,
      stageWrapper: stageWrapperRef.current!,
      vignetteOverlay: vignetteOverlayRef.current!,
      hudCamera: hudCameraRef.current!,
    });
    engine.rebuildCards();
    engine.resizeViewport();
    engine.updateCameraAndTilt();
    engine.applyVisualEffects();
    engine.start();
    return () => destroyEngine();
  }, []);

  const onFilesChanged = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) addMediaFiles(Array.from(e.target.files));
    e.target.value = '';
  };

  const onSendAe = () => {
    const engine = getEngine();
    if (engine) sendToAfterEffects(engine);
  };

  return (
    <>
      <Header
        onToggleLeft={() => {
          setLeftOpen((v) => !v);
          setRightOpen(false);
        }}
        onToggleRight={() => {
          setRightOpen((v) => !v);
          setLeftOpen(false);
        }}
        onOpenExport={() => setExportOpen(true)}
        onSendAe={onSendAe}
        onUploadClick={() => inputFilesRef.current?.click()}
      />

      <div className="flex flex-1 min-h-0">
        <Sidebar
          open={leftOpen}
          onPickFiles={() => inputFilesRef.current?.click()}
          onPickFolder={() => inputFolderRef.current?.click()}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <Stage
            engineRefs={{
              canvas: canvasRef,
              canvasFrame: canvasFrameRef,
              stageWrapper: stageWrapperRef,
              vignetteOverlay: vignetteOverlayRef,
              hudCamera: hudCameraRef,
            }}
          />
          <KeyframeBar />
          <Timeline />
        </div>

        <Inspector open={rightOpen} />
      </div>

      {/* Hidden media inputs */}
      <input
        id="input-files"
        ref={inputFilesRef}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={onFilesChanged}
        className="hidden"
      />
      <input
        id="input-folder"
        ref={inputFolderRef}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={onFilesChanged}
        className="hidden"
        // @ts-expect-error non-standard attribute for folder pickers
        webkitdirectory=""
        directory=""
      />

      {/* Toast container (target for lib/toast) */}
      <div id="toast-container" className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex flex-col gap-2 items-center"></div>

      {exportOpen && <ExportModal onClose={() => setExportOpen(false)} />}
    </>
  );
}