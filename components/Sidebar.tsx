'use client';

import { useMemo, useRef } from 'react';
import { useStore } from '@/lib/store';
import { CATEGORIES, TEMPLATES, TEMPLATE_COUNT } from '@/lib/templates';
import { addMediaFiles, clearMedia } from '@/lib/media';
import { toast } from '@/lib/toast';
import { getEngine } from '@/lib/engine';
import { clamp } from '@/lib/math';
import { getEffectivePoseProgress } from '@/lib/keyframes';
import { updateTemplatePose } from '@/lib/choreographies';

export default function Sidebar({
  open,
  onPickFiles,
  onPickFolder,
}: {
  open: boolean;
  onPickFiles: () => void;
  onPickFolder: () => void;
}) {
  const sidebarTab = useStore((s) => s.sidebarTab);
  const templateId = useStore((s) => s.templateId);
  const activeCategory = useStore((s) => s.activeCategory);
  const searchQuery = useStore((s) => s.searchQuery);
  const userImages = useStore((s) => s.userImages);
  const cardCount = useStore((s) => s.cardCount);
  const set = useStore((s) => s.set);

  const dropRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TEMPLATES.filter((t) => {
      const matchCat = activeCategory === 'All' || t.category === activeCategory;
      const matchSearch = !q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [searchQuery, activeCategory]);

  const hasUserMedia = userImages.length > 0;

  return (
    <aside
      id="left-sidebar"
      className={`fixed lg:static inset-y-14 left-0 w-72 sm:w-80 bg-studio-panel border-r border-studio-border flex flex-col z-20 transform transition-transform duration-200 ${
        open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}
    >
      {/* Tabs */}
      <div className="p-2.5 border-b border-studio-border flex gap-1.5">
        <button
          id="tab-btn-templates"
          onClick={() => set({ sidebarTab: 'templates' })}
          className={
            sidebarTab === 'templates'
              ? 'flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold bg-indigo-600 text-white transition'
              : 'flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold bg-studio-card text-zinc-400 hover:text-white transition'
          }
        >
          Templates ({TEMPLATE_COUNT})
        </button>
        <button
          id="tab-btn-media"
          onClick={() => set({ sidebarTab: 'media' })}
          className={
            sidebarTab === 'media'
              ? 'flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold bg-indigo-600 text-white transition flex items-center justify-center gap-1.5'
              : 'flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold bg-studio-card text-zinc-400 hover:text-white transition flex items-center justify-center gap-1.5'
          }
        >
          Media
          <span id="badge-media-count" className="px-1.5 py-0.5 rounded-full text-[10px] bg-zinc-800 text-zinc-300">
            {userImages.length}
          </span>
        </button>
      </div>

      {sidebarTab === 'templates' ? (
        <div id="tab-templates" className="flex-1 flex flex-col min-h-0">
          <div className="p-2.5 border-b border-studio-border space-y-2">
            <div className="relative">
              <svg
                className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
              </svg>
              <input
                id="template-search"
                type="text"
                value={searchQuery}
                onChange={(e) => set({ searchQuery: e.target.value })}
                placeholder="Search 61 templates..."
                className="w-full bg-studio-card border border-studio-border rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-indigo-500 placeholder:text-zinc-500"
              />
            </div>
            <div className="flex flex-wrap gap-1.5" id="category-pills">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => set({ activeCategory: cat })}
                  className={
                    activeCategory === cat
                      ? 'px-2 py-1 rounded-lg text-[10px] font-medium bg-indigo-600 text-white transition'
                      : 'px-2 py-1 rounded-lg text-[10px] font-medium bg-studio-card border border-studio-border text-zinc-400 hover:text-white transition'
                  }
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div id="template-list" className="flex-1 overflow-y-auto p-2.5 grid grid-cols-2 gap-2 content-start">
            {filtered.length === 0 ? (
              <div className="col-span-2 text-center py-8 text-xs text-zinc-500">
                No templates match &quot;{searchQuery}&quot;
              </div>
            ) : (
              filtered.map((tpl) => {
                const active = templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    onClick={() => {
                      set({ templateId: tpl.id });
                      const s = useStore.getState();
                      const engine = getEngine();
                      if (engine) {
                        updateTemplatePose(engine.cardMeshes, {
                          templateId: tpl.id,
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
                        engine.renderFrame();
                      }
                    }}
                    className={
                      'group text-left p-2.5 rounded-xl border transition flex flex-col gap-1.5 ' +
                      (active
                        ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-md shadow-indigo-500/15'
                        : 'bg-studio-card border-studio-border text-zinc-300 hover:border-zinc-600 hover:text-white')
                    }
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base leading-none">{tpl.icon}</span>
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>}
                    </div>
                    <div className="text-[11px] font-semibold leading-tight truncate">{tpl.name}</div>
                    <div className="text-[9px] text-zinc-500 truncate">{tpl.category}</div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div id="tab-media" className="flex-1 flex flex-col min-h-0 p-3 gap-3">
          <div
            id="media-dropzone"
            ref={dropRef}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer && e.dataTransfer.files) addMediaFiles(Array.from(e.dataTransfer.files));
            }}
            className="rounded-xl bg-studio-card border border-dashed border-indigo-500/40 p-3.5 text-center space-y-2.5"
          >
            <div className="w-9 h-9 mx-auto rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <div className="text-xs font-semibold text-zinc-200">Upload Your Content</div>
            <p className="text-[11px] text-zinc-400">
              Drop images (PNG, JPG, WebP) or videos (MP4, WebM, MOV) here, or pick files.
            </p>
            <div className="flex gap-1.5">
              <button
                id="btn-pick-files"
                onClick={onPickFiles}
                className="flex-1 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold transition"
              >
                Upload your content
              </button>
              <button
                id="btn-pick-folder"
                onClick={onPickFolder}
                className="flex-1 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-semibold transition"
              >
                Select Folder
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span id="media-status-text">{hasUserMedia ? `${userImages.length} items loaded` : 'Using sample cards'}</span>
            <div className="flex items-center gap-2.5">
              {hasUserMedia && (
                <>
                  <button
                    id="btn-match-count"
                    onClick={() => {
                      if (userImages.length === 0) return;
                      const count = clamp(userImages.length, 1, 64);
                      set({ cardCount: count });
                      const engine = getEngine();
                      if (engine) engine.rebuildCards();
                      toast.info(`Card count matched to ${count}`);
                    }}
                    className="text-indigo-400 hover:text-indigo-300 font-medium"
                  >
                    Match count ({cardCount} cards)
                  </button>
                  <button
                    id="btn-clear-media"
                    onClick={() => {
                      clearMedia();
                      const engine = getEngine();
                      if (engine) engine.rebuildCards();
                    }}
                    className="text-rose-400 hover:text-rose-300 font-medium"
                  >
                    Clear
                  </button>
                </>
              )}
            </div>
          </div>

          <div id="media-list" className="flex-1 overflow-y-auto space-y-2 pr-0.5">
            {hasUserMedia ? (
              userImages.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2.5 bg-studio-card border border-studio-border rounded-xl px-2.5 py-2"
                >
                  <div className="w-9 h-9 rounded-lg bg-zinc-800 overflow-hidden shrink-0 flex items-center justify-center">
                    {item.kind === 'image' ? (
                      <img src={item.url} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium text-zinc-200 truncate">{item.name}</div>
                    <div className="text-[10px] text-zinc-500">{item.kind === 'video' ? 'Video' : 'Image'}</div>
                  </div>
                  <span
                    className={
                      'text-[9px] px-1.5 py-0.5 rounded-full ' +
                      (item.textureReady ? 'bg-emerald-950/80 text-emerald-300' : 'bg-zinc-800 text-zinc-400')
                    }
                  >
                    {item.textureReady ? 'ready' : 'loading'}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-[11px] text-zinc-500">
                Using built-in sample artwork.
                <br />
                Upload your own images or videos to display them on the 3D cards.
              </div>
            )}
          </div>
        </div>
      )}

      <div className="shrink-0 px-3 py-1.5 border-t border-studio-border text-zinc-500 text-center" style={{ fontSize: '7pt' }}>
        Copyright BM&amp;C Creative
      </div>
    </aside>
  );
}