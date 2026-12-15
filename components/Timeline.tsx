'use client';

import { useStore } from '@/lib/store';
import { toast } from '@/lib/toast';
import { applyKeyframesAt, sortedKeyframes } from '@/lib/keyframes';

const LOOP_PRESETS = [3, 5, 10, 15, 18, 20, 25, 30];

export default function Timeline() {
  const isPlaying = useStore((s) => s.isPlaying);
  const loopPlayback = useStore((s) => s.loopPlayback);
  const reverse = useStore((s) => s.reverse);
  const progress = useStore((s) => s.progress);
  const loopDuration = useStore((s) => s.loopDuration);
  const keyframes = useStore((s) => s.keyframes);
  const set = useStore((s) => s.set);

  const togglePlay = () => {
    const s = useStore.getState();
    if (!s.isPlaying && !s.loopPlayback && s.progress >= 0.999) {
      s.set({ progress: 0 });
    }
    s.set({ isPlaying: !s.isPlaying });
  };

  const toggleLoop = () => {
    const next = !useStore.getState().loopPlayback;
    set({ loopPlayback: next });
    toast.info(next ? 'Loop Playback: ON' : 'Loop Playback: OFF (plays once)');
  };

  const seek = (t: number) => {
    set({ progress: t });
    applyKeyframesAt(t);
  };

  const sorted = sortedKeyframes();

  // Cyan freeze-range bars: from each frozen kf until the next kf (or 1.0).
  const freezeRanges: Array<{ start: number; width: number }> = [];
  for (let i = 0; i < sorted.length; i++) {
    if (!sorted[i].animFrozen) continue;
    const end = i + 1 < sorted.length ? sorted[i + 1].t : 1;
    freezeRanges.push({ start: sorted[i].t, width: Math.max(0.005, end - sorted[i].t) });
  }

  return (
    <div className="shrink-0 bg-studio-panel border-t border-studio-border px-3 sm:px-5 py-2.5 flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2">
        <button
          id="btn-play-pause"
          onClick={togglePlay}
          className="w-8 h-8 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center transition shadow"
          title="Play / Pause"
        >
          <svg id="icon-pause" className={`w-4 h-4 ${isPlaying ? '' : 'hidden'}`} fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
          </svg>
          <svg id="icon-play" className={`w-4 h-4 ${isPlaying ? 'hidden' : ''}`} fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        </button>

        <button
          id="btn-loop-toggle"
          onClick={toggleLoop}
          className={
            'w-8 h-8 rounded-xl border flex items-center justify-center transition ' +
            (loopPlayback
              ? 'bg-indigo-600/25 border-indigo-500 text-indigo-300 hover:text-white'
              : 'bg-studio-card border-studio-border text-zinc-400 hover:text-white')
          }
          title={loopPlayback ? 'Loop Playback: ON (click to play once)' : 'Loop Playback: OFF'}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>

        <button
          id="btn-reverse-quick"
          onClick={() => set({ reverse: !reverse })}
          className="px-2.5 py-1.5 rounded-xl bg-studio-card hover:bg-zinc-800 border border-studio-border text-xs font-medium text-zinc-300 flex items-center gap-1.5 transition"
          title="Reverse Animation Direction"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
          </svg>
          <span id="reverse-quick-label">{reverse ? 'Reverse' : 'Forward'}</span>
        </button>

        <span id="timeline-clock" className="text-xs font-mono text-zinc-400 ml-1 tabular-nums">
          {(progress * loopDuration).toFixed(1).padStart(4, '0')}s / {loopDuration.toFixed(1)}s
        </span>
      </div>

      {/* Scrubber with keyframe markers & freeze ranges */}
      <div className="flex-1 min-w-[140px] flex items-center relative py-2">
        <div id="timeline-freeze-ranges" className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 rounded-full overflow-hidden z-10">
          {freezeRanges.map((r, i) => (
            <div
              key={i}
              className="absolute top-0 h-full bg-cyan-400/70"
              style={{ left: `${r.start * 100}%`, width: `${r.width * 100}%` }}
            ></div>
          ))}
        </div>
        <input
          id="timeline-scrubber"
          type="range"
          min={0}
          max={1}
          step={0.001}
          value={progress}
          onChange={(e) => seek(parseFloat(e.target.value))}
          className="relative z-10"
        />
        <div id="timeline-kf-markers" className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-4 z-20">
          {sorted.map((kf, i) => (
            <button
              key={i}
              onClick={() => seek(kf.t)}
              title={`${kf.animFrozen ? 'Freeze ' : ''}Keyframe @ ${(kf.t * loopDuration).toFixed(1)}s`}
              className={
                'pointer-events-auto absolute w-2.5 h-2.5 rotate-45 -translate-x-1/2 cursor-pointer ' +
                (kf.animFrozen ? 'bg-cyan-400' : 'bg-rose-500')
              }
              style={{ left: `${kf.t * 100}%` }}
            ></button>
          ))}
        </div>
      </div>

      {/* Loop Duration presets */}
      <div className="flex items-center gap-1 flex-wrap">
        <span className="text-[11px] text-zinc-500 mr-1 hidden sm:inline">Loop:</span>
        {LOOP_PRESETS.map((sec) => (
          <button
            key={sec}
            data-loop={sec}
            onClick={() => set({ loopDuration: sec })}
            className={
              loopDuration === sec
                ? 'loop-btn px-2 py-1 rounded-lg text-[11px] font-medium bg-indigo-600 text-white transition'
                : 'loop-btn px-2 py-1 rounded-lg text-[11px] font-medium bg-studio-card text-zinc-400 hover:text-white transition'
            }
          >
            {sec}s
          </button>
        ))}
      </div>
    </div>
  );
}