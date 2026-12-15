'use client';

import { useStore } from '@/lib/store';
import { toast } from '@/lib/toast';
import {
  KF_THRESHOLD,
  applyKeyframesAt,
  recordKeyframeAt,
  sortedKeyframes,
} from '@/lib/keyframes';

const NAV_BTN =
  'px-2 py-1 rounded-lg bg-studio-card hover:bg-zinc-800 border border-studio-border text-[11px] font-medium text-zinc-300 hover:text-white flex items-center gap-1 transition';

export default function KeyframeBar() {
  const progress = useStore((s) => s.progress);
  const loopDuration = useStore((s) => s.loopDuration);
  const keyframes = useStore((s) => s.keyframes);
  const animFrozen = useStore((s) => s.animFrozen);
  const reverse = useStore((s) => s.reverse);
  const set = useStore((s) => s.set);

  const onKf = keyframes.some((k) => Math.abs(k.t - progress) <= KF_THRESHOLD);
  const count = keyframes.length;

  const seek = (t: number) => {
    set({ progress: t });
    applyKeyframesAt(t);
  };

  const goPrev = () => {
    if (count === 0) return;
    const sorted = sortedKeyframes();
    const prev = [...sorted].reverse().find((k) => k.t < progress - KF_THRESHOLD);
    const target = prev || sorted[sorted.length - 1];
    seek(target.t);
  };

  const goNext = () => {
    if (count === 0) return;
    const sorted = sortedKeyframes();
    const next = sorted.find((k) => k.t > progress + KF_THRESHOLD);
    const target = next || sorted[0];
    seek(target.t);
  };

  return (
    <div className="shrink-0 bg-studio-panel/95 border-t border-studio-border px-3 sm:px-5 py-1.5 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 flex-wrap">
        <button id="btn-kf-home" onClick={() => seek(0)} className={NAV_BTN}>
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
          </svg>
          Home
        </button>
        <button id="btn-kf-prev" onClick={goPrev} className={NAV_BTN}>
          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Prev KF
        </button>
        <button
          id="btn-add-keyframe"
          onClick={() => {
            const result = recordKeyframeAt(useStore.getState().progress);
            const tSec = (useStore.getState().progress * useStore.getState().loopDuration).toFixed(1);
            if (result === 'replaced') toast.info(`Updated keyframe at ${tSec}s`);
            else toast.success(`Recorded keyframe at ${tSec}s`);
          }}
          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold shadow shadow-rose-600/25 flex items-center gap-1.5 transition"
        >
          <span className="w-2 h-2 bg-white rotate-45 inline-block"></span>
          Keyframe
        </button>
        <button
          id="btn-freeze-toggle"
          onClick={() => {
            const s = useStore.getState();
            const nextFrozen = !s.animFrozen;
            const patch: Record<string, unknown> = { animFrozen: nextFrozen, manualFreezeActive: nextFrozen };
            if (nextFrozen) patch.manualFreezePose = s.reverse ? (1 - s.progress) % 1 : s.progress;
            set(patch as never);
            toast.info(
              nextFrozen
                ? 'Animation Frozen — click Keyframe to lock this frame'
                : 'Animation Unfrozen — click Keyframe to resume motion',
            );
          }}
          className={
            'px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 transition ' +
            (animFrozen
              ? 'bg-cyan-600 border-cyan-500 text-white'
              : 'bg-studio-card hover:bg-zinc-800 border-studio-border text-zinc-300 hover:text-white')
          }
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v20M4.93 4.93l14.14 14.14M2 12h20M19.07 4.93L4.93 19.07" />
          </svg>
          <span id="freeze-toggle-label">{animFrozen ? 'Frozen' : 'Freeze'}</span>
        </button>
        <button
          id="btn-remove-keyframe"
          onClick={() => {
            const idx = useStore.getState().removeKeyframeAt(useStore.getState().progress, KF_THRESHOLD);
            if (idx !== -1) toast.warn('Removed keyframe');
          }}
          disabled={!onKf}
          className={
            onKf
              ? 'px-2 py-1 rounded-lg bg-rose-600/20 border border-rose-500/60 text-rose-300 text-[11px] font-semibold flex items-center gap-1 transition'
              : 'px-2 py-1 rounded-lg bg-studio-card border border-studio-border text-[11px] font-semibold text-zinc-500 opacity-45 cursor-not-allowed'
          }
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
          Remove Keyframe
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <button id="btn-kf-next" onClick={goNext} className={NAV_BTN}>
          Next KF
          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
        <button id="btn-kf-end" onClick={() => seek(1)} className={NAV_BTN}>
          End
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
            <path d="M16 6h2v12h-2zm-1.5 6L6 6v12z" />
          </svg>
        </button>
        <span id="kf-count-label" className="text-[11px] font-mono text-zinc-400 ml-1.5">
          {count} Keyframe{count === 1 ? '' : 's'}
        </span>
      </div>
    </div>
  );
}