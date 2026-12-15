'use client';

import { useEffect, useState } from 'react';
import { useStore, ExportFormat } from '@/lib/store';
import { getEngine } from '@/lib/engine';
import { startExport, cancelExport } from '@/lib/export';

const FORMATS: Array<{ id: ExportFormat; label: string }> = [
  { id: 'mp4', label: 'MP4 Video' },
  { id: 'webm', label: 'WebM' },
  { id: 'transparent', label: 'Transparent Video' },
  { id: 'png', label: 'PNG Frame' },
];

const FORMAT_BTN = 'py-2 rounded-xl border text-xs font-semibold transition';

interface ExportModalProps {
  onClose: () => void;
}

export default function ExportModal({ onClose }: ExportModalProps) {
  const exportFormat = useStore((s) => s.exportFormat);
  const isExporting = useStore((s) => s.isExporting);
  const loopDuration = useStore((s) => s.loopDuration);
  const reverse = useStore((s) => s.reverse);
  const set = useStore((s) => s.set);

  const [res, setRes] = useState('1080');
  const [fps, setFps] = useState('30');
  const [elapsed, setElapsed] = useState(0);

  // Indeterminate-ish progress estimate while rendering (lib has no progress callback).
  useEffect(() => {
    if (!isExporting) {
      setElapsed(0);
      return;
    }
    setElapsed(0);
    const start = Date.now();
    const id = window.setInterval(() => {
      const pct = Math.min(99, Math.round(((Date.now() - start) / (loopDuration * 1000)) * 100));
      setElapsed(pct);
    }, 100);
    return () => window.clearInterval(id);
  }, [isExporting, loopDuration]);

  const start = async () => {
    const engine = getEngine();
    if (!engine) return;
    try {
      await startExport(engine, { resH: parseInt(res, 10), fps: parseInt(fps, 10) });
    } finally {
      set({ isExporting: false });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-studio-panel border border-studio-border rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-studio-border">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
            <h2 className="text-sm font-semibold text-white">Export Animation</h2>
          </div>
          <button
            id="btn-close-export"
            onClick={() => {
              if (!isExporting) onClose();
            }}
            disabled={isExporting}
            className={
              isExporting
                ? 'text-zinc-600 cursor-not-allowed'
                : 'text-zinc-400 hover:text-white transition'
            }
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Format grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                data-fmt={f.id}
                onClick={() => set({ exportFormat: f.id })}
                disabled={isExporting}
                className={
                  FORMAT_BTN +
                  ' ' +
                  (exportFormat === f.id
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'bg-studio-card border-studio-border text-zinc-300 hover:text-white')
                }
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Resolution & FPS */}
          <div className="flex items-center gap-2">
            <select
              id="export-res"
              value={res}
              disabled={isExporting}
              onChange={(e) => setRes(e.target.value)}
              className="flex-1 bg-studio-card border border-studio-border rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-indigo-500"
            >
              <option value="720">720p HD</option>
              <option value="1080">1080p Full HD</option>
              <option value="1440">2K QHD</option>
              <option value="2160">4K UHD</option>
            </select>
            <select
              id="export-fps"
              value={fps}
              disabled={isExporting}
              onChange={(e) => setFps(e.target.value)}
              className="flex-1 bg-studio-card border border-studio-border rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-indigo-500"
            >
              <option value="25">25 FPS</option>
              <option value="30">30 FPS</option>
              <option value="60">60 FPS</option>
            </select>
          </div>

          {/* Summary */}
          <div className="rounded-xl bg-studio-card border border-studio-border p-3 text-xs text-zinc-400 flex justify-between">
            <span>
              Loop Duration: <strong className="text-zinc-200">{loopDuration}s</strong>
            </span>
            <span>
              Direction: <strong className="text-zinc-200">{reverse ? 'Reverse' : 'Forward'}</strong>
            </span>
          </div>

          {/* Progress */}
          <div className={`space-y-2 ${isExporting ? '' : 'hidden'}`} id="export-progress-wrap">
            <div className="flex items-center justify-between text-xs">
              <span className="text-indigo-300 font-medium">
                Recording {exportFormat === 'webm' ? 'WebM' : exportFormat === 'transparent' ? 'Transparent' : 'MP4'} loop...
              </span>
              <span id="export-pct" className="font-mono text-zinc-200">
                {elapsed}%
              </span>
            </div>
            <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
              <div
                id="export-bar"
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-100"
                style={{ width: `${elapsed}%` }}
              ></div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              id="btn-cancel-export"
              onClick={() => cancelExport()}
              className={`flex-1 py-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-sm font-semibold transition ${
                isExporting ? '' : 'hidden'
              }`}
            >
              Cancel
            </button>
            <button
              id="btn-start-export"
              onClick={start}
              disabled={isExporting}
              className={
                'flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 transition ' +
                (isExporting ? 'opacity-50 cursor-not-allowed' : '')
              }
            >
              {exportFormat === 'mp4'
                ? 'Render & Download MP4'
                : exportFormat === 'webm'
                  ? 'Render & Download WebM'
                  : exportFormat === 'transparent'
                    ? 'Render Transparent Video'
                    : 'Download PNG Frame'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}