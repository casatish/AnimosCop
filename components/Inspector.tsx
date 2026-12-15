'use client';

import { useStore, EditorState, ColorFilter, BgMode } from '@/lib/store';
import { toast } from '@/lib/toast';
import { getEngine } from '@/lib/engine';

interface InspectorProps {
  open: boolean;
}

const CARD_INPUT =
  'w-14 shrink-0 bg-studio-card border border-studio-border rounded-md px-1.5 py-0.5 text-[11px] font-mono text-right text-zinc-200 outline-none focus:border-indigo-500';
const SELECT_CLS =
  'bg-studio-card border border-studio-border rounded-lg px-2.5 py-1 text-xs text-zinc-200 outline-none focus:border-indigo-500';

function SectionTitle({ children, extra }: { children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">{children}</h3>
      {extra}
    </div>
  );
}

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  decimals?: number;
  suffix?: string;
  onChange: (v: number) => void;
}

function SliderRow({ id, label, value, min, max, step, decimals = 2, suffix = '', onChange }: SliderRowProps) {
  const fmt = (v: number) => v.toFixed(decimals) + suffix;
  const onNumber = (raw: string) => {
    const n = parseFloat(raw);
    if (!Number.isFinite(n)) return;
    onChange(Math.min(max, Math.max(min, n)));
  };
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-zinc-300">{label}</span>
        <span className="font-mono text-indigo-400" id={`${id}-value`}>
          {fmt(value)}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="flex-1"
        />
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={Number(value.toFixed(decimals))}
          onChange={(e) => onNumber(e.target.value)}
          className={CARD_INPUT}
        />
      </div>
    </div>
  );
}

function ToggleRow({ id, label, sub, active, onToggle }: { id: string; label: string; sub: string; active: boolean; onToggle: () => void }) {
  return (
    <div className="bg-studio-card border border-studio-border rounded-xl px-3 py-2 flex items-center justify-between">
      <div>
        <div className="text-xs text-zinc-200 font-medium">{label}</div>
        <div className="text-[10px] text-zinc-500">{sub}</div>
      </div>
      <div
        id={id}
        role="switch"
        aria-checked={active}
        onClick={onToggle}
        className={`studio-toggle ${active ? 'active' : ''} cursor-pointer`}
      >
        <div className="knob"></div>
      </div>
    </div>
  );
}

export default function Inspector({ open }: InspectorProps) {
  const s = useStore();
  const set = s.set;

  const engine = () => getEngine();

  const setSlider = (key: keyof EditorState) => (v: number) => set({ [key]: v } as never);

  const cameraKeys: Array<keyof EditorState> = ['pitch', 'yaw', 'roll', 'camX', 'camY', 'camZoom', 'fov'];
  const refreshCamera = () => engine()?.updateCameraAndTilt();

  return (
    <aside
      className={`fixed lg:static inset-y-14 right-0 w-76 sm:w-80 bg-studio-panel border-l border-studio-border flex flex-col z-20 transform transition-transform duration-200 overflow-y-auto ${
        open ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
      }`}
    >
      <div className="p-3.5 space-y-5">
        {/* ============ SECTION 1: Motion & Timing ============ */}
        <section className="space-y-3">
          <SectionTitle
            extra={
              <button
                id="btn-reset-all"
                onClick={() => {
                  useStore.getState().resetAllDefaults();
                  toast.info('All settings restored to defaults');
                  const e = engine();
                  if (e) {
                    e.rebuildCards();
                    e.applyVisualEffects();
                    e.updateCameraAndTilt();
                    e.resizeViewport();
                    e.renderFrame();
                  }
                }}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 font-medium transition"
              >
                Reset All
              </button>
            }
          >
            Motion &amp; Timing
          </SectionTitle>

          <ToggleRow
            id="toggle-reverse"
            label="Reverse Direction"
            sub="Applies to all templates"
            active={s.reverse}
            onToggle={() => set({ reverse: !s.reverse })}
          />

          <SliderRow id="ctrl-speed" label="Animation Speed" value={s.speed} min={0} max={1} step={0.01} onChange={setSlider('speed')} />

          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-300">Loop Duration</span>
            <select
              id="ctrl-loop-select"
              value={s.loopDuration}
              onChange={(e) => set({ loopDuration: parseInt(e.target.value, 10) })}
              className={SELECT_CLS}
            >
              {[3, 5, 8, 10, 12, 15, 18, 20, 25, 30].map((sec) => (
                <option key={sec} value={sec}>
                  {sec} seconds
                </option>
              ))}
            </select>
          </div>

          <ToggleRow
            id="toggle-float"
            label="Organic Floating"
            sub="Adds subtle organic drift per card"
            active={s.organicFloat}
            onToggle={() => set({ organicFloat: !s.organicFloat })}
          />
        </section>

        <hr className="border-studio-border" />

        {/* ============ SECTION 2: Cards & Layout ============ */}
        <section className="space-y-3">
          <SectionTitle>Cards &amp; Layout</SectionTitle>

          <SliderRow id="ctrl-cardSize" label="Card Size" value={s.cardSize} min={0} max={10} step={0.05} onChange={setSlider('cardSize')} />
          <SliderRow id="ctrl-cardScaleX" label="Card X Axis" value={s.cardScaleX} min={0.1} max={5} step={0.05} onChange={setSlider('cardScaleX')} />
          <SliderRow id="ctrl-cardScaleY" label="Card Y Axis" value={s.cardScaleY} min={0.1} max={5} step={0.05} onChange={setSlider('cardScaleY')} />

          <SliderRow
            id="ctrl-cardCount"
            label="Card Count"
            value={s.cardCount}
            min={1}
            max={64}
            step={1}
            decimals={0}
            onChange={(v) => {
              set({ cardCount: Math.round(v) });
              const e = engine();
              if (e) {
                e.rebuildCards();
                e.renderFrame();
              }
            }}
          />

          <SliderRow id="ctrl-layoutSize" label="Layout / Ring Size" value={s.layoutSize} min={0} max={20} step={0.1} decimals={1} onChange={setSlider('layoutSize')} />
          <SliderRow id="ctrl-gapX" label="Gap X" value={s.gapX} min={0} max={10} step={0.05} onChange={setSlider('gapX')} />
          <SliderRow id="ctrl-gapY" label="Gap Y" value={s.gapY} min={0} max={10} step={0.05} onChange={setSlider('gapY')} />
          <SliderRow id="ctrl-gapZ" label="Gap Z" value={s.gapZ} min={0} max={10} step={0.05} onChange={setSlider('gapZ')} />

          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-300">Card Ratio</span>
            <select
              id="ctrl-cardRatio"
              value={s.cardRatio}
              onChange={(e) => {
                set({ cardRatio: parseFloat(e.target.value) });
                const en = engine();
                if (en) {
                  en.rebuildCards();
                  en.renderFrame();
                }
              }}
              className={SELECT_CLS}
            >
              <option value={1.7778}>16:9 Landscape</option>
              <option value={1.3333}>4:3 Classic</option>
              <option value={1.0}>1:1 Square</option>
              <option value={0.8}>4:5 Portrait</option>
              <option value={0.5625}>9:16 Vertical</option>
            </select>
          </div>

          <SliderRow
            id="ctrl-cornerRadius"
            label="Corner Radius"
            value={s.cornerRadius}
            min={0}
            max={0.45}
            step={0.01}
            onChange={(v) => {
              set({ cornerRadius: v });
              const en = engine();
              if (en) {
                en.rebuildCards();
                en.renderFrame();
              }
            }}
          />
        </section>

        <hr className="border-studio-border" />

        {/* ============ SECTION 3: 3D Tilt & Camera ============ */}
        <section className="space-y-3">
          <SectionTitle
            extra={
              <button
                id="btn-reset-camera"
                onClick={() => {
                  set({ pitch: 0, yaw: 0, roll: 0, camX: 0, camY: 0, camZoom: 0, fov: 45 });
                  refreshCamera();
                  toast.info('Camera & tilt reset');
                }}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 font-medium transition"
              >
                Reset Camera
              </button>
            }
          >
            3D Tilt &amp; Camera
          </SectionTitle>

          <SliderRow id="ctrl-pitch" label="Pitch (Tilt X)" value={s.pitch} min={-90} max={90} step={1} decimals={0} suffix="°" onChange={(v) => { set({ pitch: v }); refreshCamera(); }} />
          <SliderRow id="ctrl-yaw" label="Yaw (Tilt Y)" value={s.yaw} min={-90} max={90} step={1} decimals={0} suffix="°" onChange={(v) => { set({ yaw: v }); refreshCamera(); }} />
          <SliderRow id="ctrl-roll" label="Roll (Tilt Z)" value={s.roll} min={-90} max={90} step={1} decimals={0} suffix="°" onChange={(v) => { set({ roll: v }); refreshCamera(); }} />

          <div className="pt-2 mt-1 border-t border-studio-border/70 space-y-3">
            <SliderRow id="ctrl-camX" label="Camera X (Left / Right)" value={s.camX} min={-10} max={10} step={0.1} decimals={1} onChange={(v) => { set({ camX: v }); refreshCamera(); }} />
            <SliderRow id="ctrl-camY" label="Camera Y (Top / Bottom)" value={s.camY} min={-10} max={10} step={0.1} decimals={1} onChange={(v) => { set({ camY: v }); refreshCamera(); }} />
            <SliderRow id="ctrl-camZoom" label="Camera Zoom" value={s.camZoom} min={-10} max={10} step={0.1} decimals={1} onChange={(v) => { set({ camZoom: v }); refreshCamera(); }} />
            <SliderRow id="ctrl-fov" label="Perspective (FOV)" value={s.fov} min={20} max={85} step={1} decimals={0} suffix="°" onChange={(v) => { set({ fov: v }); refreshCamera(); }} />
          </div>
        </section>

        <hr className="border-studio-border" />

        {/* ============ SECTION 4: Visual Effects ============ */}
        <section className="space-y-3">
          <SectionTitle>Visual Effects (All Categories)</SectionTitle>

          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-300">Color Filter</span>
            <select
              id="ctrl-filter"
              value={s.colorFilter}
              onChange={(e) => {
                set({ colorFilter: e.target.value as ColorFilter });
                engine()?.applyVisualEffects();
              }}
              className={SELECT_CLS}
            >
              <option value="none">Natural (None)</option>
              <option value="vivid">Vivid Pop</option>
              <option value="cinematic">Cinematic Contrast</option>
              <option value="noir">Noir B&amp;W</option>
              <option value="warm">Warm Sunset</option>
              <option value="cool">Cool Studio</option>
              <option value="cyber">Cyberpunk Neon</option>
              <option value="vintage">Vintage Film</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-zinc-300">Background</span>
            <div className="flex items-center gap-2">
              <select
                id="ctrl-bgMode"
                value={s.bgMode}
                onChange={(e) => {
                  set({ bgMode: e.target.value as BgMode });
                  engine()?.applyVisualEffects();
                }}
                className={SELECT_CLS}
              >
                <option value="solid">Solid Color</option>
                <option value="gradient">Studio Glow</option>
                <option value="transparent">Transparent</option>
              </select>
              <input
                id="ctrl-bgColor"
                type="color"
                value={s.bgColor}
                onChange={(e) => {
                  set({ bgColor: e.target.value });
                  engine()?.applyVisualEffects();
                }}
                className="w-7 h-7 rounded-lg bg-transparent border border-studio-border cursor-pointer"
              />
            </div>
          </div>

          <SliderRow id="ctrl-shadow" label="Drop Shadow" value={s.shadow} min={0} max={1} step={0.05} onChange={(v) => { set({ shadow: v }); engine()?.applyVisualEffects(); }} />
          <SliderRow id="ctrl-glow" label="Card Frame Glow" value={s.glow} min={0} max={1} step={0.05} onChange={(v) => { set({ glow: v }); engine()?.applyVisualEffects(); }} />
          <SliderRow id="ctrl-fog" label="Depth Fog" value={s.fog} min={0} max={1} step={0.05} onChange={(v) => { set({ fog: v }); engine()?.applyVisualEffects(); }} />
          <SliderRow id="ctrl-vignette" label="Vignette" value={s.vignette} min={0} max={1} step={0.05} onChange={(v) => { set({ vignette: v }); engine()?.applyVisualEffects(); }} />

          <ToggleRow
            id="toggle-gloss"
            label="Specular Gloss Sheen"
            sub="Animated highlight sweep across cards"
            active={s.gloss}
            onToggle={() => {
              set({ gloss: !s.gloss });
              engine()?.applyVisualEffects();
            }}
          />
        </section>
      </div>
    </aside>
  );
}