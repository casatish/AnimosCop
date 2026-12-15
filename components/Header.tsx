'use client';

import { useStore } from '@/lib/store';
import { getTemplate, TEMPLATE_COUNT } from '@/lib/templates';
import { toast } from '@/lib/toast';
import { getEngine } from '@/lib/engine';

const RATIOS = ['16:9', '9:16', '1:1', '4:5', '4:3'];

export default function Header({
  onToggleLeft,
  onToggleRight,
  onOpenExport,
  onSendAe,
  onUploadClick,
}: {
  onToggleLeft: () => void;
  onToggleRight: () => void;
  onOpenExport: () => void;
  onSendAe: () => void;
  onUploadClick: () => void;
}) {
  const templateId = useStore((s) => s.templateId);
  const aspectRatio = useStore((s) => s.aspectRatio);
  const userImages = useStore((s) => s.userImages);
  const set = useStore((s) => s.set);
  const resetAllDefaults = useStore((s) => s.resetAllDefaults);

  const tpl = getTemplate(templateId);

  return (
    <header className="h-14 shrink-0 bg-studio-panel border-b border-studio-border px-3 sm:px-4 flex items-center justify-between gap-2 z-30">
      {/* Left: menu + logo + brand */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          id="btn-toggle-left"
          onClick={onToggleLeft}
          className="lg:hidden p-2 rounded-lg bg-studio-card border border-studio-border text-zinc-300 hover:text-white"
          aria-label="Toggle templates panel"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 shadow-lg shadow-indigo-500/25 flex items-center justify-center shrink-0">
          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div className="min-w-0">
          <div className="font-bold text-sm tracking-tight text-white leading-tight">Web Animation Master</div>
          <div className="text-[10px] text-zinc-400 leading-tight">BY: Satish Kumar</div>
        </div>
        <div className="hidden md:flex items-center gap-1.5 border-l border-studio-border pl-3 ml-1 text-xs text-zinc-400">
          <span id="header-template-name" className="text-zinc-200 font-medium truncate max-w-[180px]">
            {tpl ? tpl.name : templateId}
          </span>
          <span>•</span>
          <span id="header-media-count" className="text-indigo-400">
            {userImages.length > 0 ? `${userImages.length} media items` : 'Sample images'}
          </span>
        </div>
      </div>

      {/* Center: aspect ratio buttons */}
      <div className="hidden md:flex items-center gap-1 bg-studio-bg p-1 rounded-xl border border-studio-border">
        {RATIOS.map((ratio) => (
          <button
            key={ratio}
            data-ratio={ratio}
            onClick={() => {
              set({ aspectRatio: ratio });
              const engine = getEngine();
              if (engine) engine.resizeViewport();
            }}
            className={
              aspectRatio === ratio
                ? 'ratio-btn px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-600 text-white transition'
                : 'ratio-btn px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-400 hover:text-white transition'
            }
          >
            {ratio}
          </button>
        ))}
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          id="btn-reset-all-top"
          onClick={() => {
            resetAllDefaults();
            toast.info('All settings restored to defaults');
          }}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-studio-card hover:bg-zinc-800 border border-studio-border text-amber-400 hover:text-amber-300 text-xs font-medium transition"
          title={`Reset all settings (${TEMPLATE_COUNT} templates)`}
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span className="hidden sm:inline">Reset</span>
        </button>
        <button
          id="btn-upload-images-top"
          onClick={onUploadClick}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-studio-card hover:bg-zinc-800 border border-studio-border text-indigo-400 hover:text-indigo-300 text-xs font-medium transition"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className="hidden sm:inline">Upload your content</span>
        </button>
        <button
          id="btn-open-export"
          onClick={onOpenExport}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/25 transition"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Export MP4
        </button>
        <button
          id="btn-send-ae"
          onClick={onSendAe}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-violet-950/90 hover:bg-violet-900 border border-violet-500/50 text-violet-200 text-xs font-medium transition"
          title="Bake 3D keyframes and send to Adobe After Effects"
        >
          <span className="px-1 py-0.5 rounded bg-violet-500/30 text-[10px] font-bold text-violet-100">Ae</span>
          <span className="hidden sm:inline">Send to AE</span>
        </button>
        <button
          id="btn-toggle-right"
          onClick={onToggleRight}
          className="lg:hidden p-2 rounded-lg bg-studio-card border border-studio-border text-zinc-300 hover:text-white"
          aria-label="Toggle settings panel"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>
    </header>
  );
}