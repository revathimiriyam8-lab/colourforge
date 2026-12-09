import React, { useEffect, useRef, useState } from 'react';
import { Copy, Download, Plus, RotateCw, Save, Trash2 } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { GradientStop, SavedGradient } from '../types/colorforge';
import { buildGradientCss, clamp, randomStudioHex } from '../utils/colorMath';
import { triggerFileDownload } from '../utils/exporters';

/** Curated studio gradient presets. */
const GRADIENT_PRESETS: Omit<SavedGradient, 'id' | 'createdAt'>[] = [
  {
    name: 'Lavender Silk Dawn',
    type: 'linear',
    angle: 135,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { id: 'pr1-1', color: '#7C5CFA', opacity: 1, position: 0 },
      { id: 'pr1-2', color: '#B978C4', opacity: 1, position: 50 },
      { id: 'pr1-3', color: '#F49D6E', opacity: 1, position: 100 },
    ],
  },
  {
    name: 'Cream & Orchid Mist',
    type: 'linear',
    angle: 115,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { id: 'pr2-1', color: '#FAF7F2', opacity: 1, position: 0 },
      { id: 'pr2-2', color: '#E2D4FF', opacity: 1, position: 55 },
      { id: 'pr2-3', color: '#8F5BD6', opacity: 1, position: 100 },
    ],
  },
  {
    name: 'Emerald Studio Glass',
    type: 'linear',
    angle: 125,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { id: 'pr3-1', color: '#1E5245', opacity: 1, position: 0 },
      { id: 'pr3-2', color: '#2D8A68', opacity: 1, position: 52 },
      { id: 'pr3-3', color: '#AEE3CB', opacity: 1, position: 100 },
    ],
  },
  {
    name: 'Plum Eclipse Halo',
    type: 'radial',
    angle: 90,
    radialShape: 'circle',
    radialPosition: '32% 30%',
    stops: [
      { id: 'pr4-1', color: '#D7CBFF', opacity: 1, position: 0 },
      { id: 'pr4-2', color: '#7C5CFA', opacity: 1, position: 42 },
      { id: 'pr4-3', color: '#27152E', opacity: 1, position: 100 },
    ],
  },
  {
    name: 'Kiln Apricot Glow',
    type: 'linear',
    angle: 45,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { id: 'pr5-1', color: '#C93048', opacity: 1, position: 0 },
      { id: 'pr5-2', color: '#F27D3B', opacity: 1, position: 55 },
      { id: 'pr5-3', color: '#F5DA7B', opacity: 1, position: 100 },
    ],
  },
  {
    name: 'Nordic Lagoon',
    type: 'radial',
    angle: 180,
    radialShape: 'ellipse',
    radialPosition: '50% 20%',
    stops: [
      { id: 'pr6-1', color: '#D9EFF7', opacity: 1, position: 0 },
      { id: 'pr6-2', color: '#3886C8', opacity: 1, position: 55 },
      { id: 'pr6-3', color: '#2B2B6E', opacity: 1, position: 100 },
    ],
  },
];

const RADIAL_POSITIONS = ['center', 'top left', 'top', 'top right', '30% 30%', 'bottom left', 'bottom right'];

/** Multi-stop linear and radial gradient builder with SVG/CSS export. */
export const GradientStudioView: React.FC = () => {
  const {
    state,
    selectedGradientId,
    setSelectedGradientId,
    saveGradient,
    deleteGradient,
    copyText,
    showToast,
  } = useStudio();

  const initial =
    state.gradients.find((g) => g.id === selectedGradientId) ?? state.gradients[0];

  const [name, setName] = useState(initial?.name ?? 'Lavender Silk Dawn');
  const [type, setType] = useState<'linear' | 'radial'>(initial?.type ?? 'linear');
  const [angle, setAngle] = useState(initial?.angle ?? 135);
  const [radialShape, setRadialShape] = useState<'circle' | 'ellipse'>(
    initial?.radialShape ?? 'circle'
  );
  const [radialPosition, setRadialPosition] = useState(initial?.radialPosition ?? 'center');
  const [stops, setStops] = useState<GradientStop[]>(
    initial?.stops ?? GRADIENT_PRESETS[0].stops
  );
  const [activeStopId, setActiveStopId] = useState<string>(
    (initial?.stops ?? GRADIENT_PRESETS[0].stops)[0].id
  );

  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingStopId = useRef<string | null>(null);
  const dialRef = useRef<SVGSVGElement | null>(null);
  const draggingDial = useRef(false);

  // Sync if user clicked a gradient card from Dashboard
  useEffect(() => {
    if (!selectedGradientId) return;
    const found = state.gradients.find((g) => g.id === selectedGradientId);
    if (found) {
      setName(found.name);
      setType(found.type);
      setAngle(found.angle);
      setRadialShape(found.radialShape);
      setRadialPosition(found.radialPosition);
      setStops(found.stops.map((s) => ({ ...s })));
      setActiveStopId(found.stops[0]?.id ?? '');
    }
    setSelectedGradientId(null);
  }, [selectedGradientId, state.gradients, setSelectedGradientId]);

  // Dragging color stops on horizontal track + angle dial
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (draggingStopId.current && trackRef.current) {
        const rect = trackRef.current.getBoundingClientRect();
        const pos = clamp(Math.round(((e.clientX - rect.left) / rect.width) * 100), 0, 100);
        const targetId = draggingStopId.current;
        setStops((prev) =>
          prev.map((s) => (s.id === targetId ? { ...s, position: pos } : s))
        );
      }
      if (draggingDial.current && dialRef.current) {
        const rect = dialRef.current.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const deg = Math.round(((Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 450) % 360);
        setAngle(deg);
      }
    };
    const onUp = () => {
      draggingStopId.current = null;
      draggingDial.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const gradientCss = buildGradientCss(type, angle, radialShape, radialPosition, stops);
  const sortedStops = [...stops].sort((a, b) => a.position - b.position);
  const barCss = buildGradientCss('linear', 90, 'circle', 'center', sortedStops);

  const updateStop = (id: string, patch: Partial<GradientStop>) => {
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  /** Appends a new color stop to the gradient track. */
  const addStop = () => {
    if (stops.length >= 8) {
      showToast('Maximum 8 stops supported');
      return;
    }
    const newStop: GradientStop = {
      id: `stop-${Date.now().toString(36)}`,
      color: randomStudioHex(),
      opacity: 1,
      position: 50,
    };
    setStops((prev) => [...prev, newStop]);
    setActiveStopId(newStop.id);
  };

  /** Removes a stop while enforcing a minimum of two stops. */
  const removeStop = (id: string) => {
    if (stops.length <= 2) {
      showToast('A gradient requires at least 2 stops');
      return;
    }
    const next = stops.filter((s) => s.id !== id);
    setStops(next);
    if (activeStopId === id) setActiveStopId(next[0].id);
  };

  /** Mirrors all stop positions across the 0-100% axis. */
  const reverseStops = () => {
    setStops((prev) => prev.map((s) => ({ ...s, position: 100 - s.position })));
  };

  const loadPreset = (preset: Omit<SavedGradient, 'id' | 'createdAt'>) => {
    setName(preset.name);
    setType(preset.type);
    setAngle(preset.angle);
    setRadialShape(preset.radialShape);
    setRadialPosition(preset.radialPosition);
    const cloned = preset.stops.map((s, idx) => ({ ...s, id: `st-${Date.now()}-${idx}` }));
    setStops(cloned);
    setActiveStopId(cloned[0].id);
  };

  /** Persists the current gradient configuration to studio state. */
  const handleSave = () => {
    saveGradient({
      name: name.trim() || 'Untitled Gradient',
      type,
      angle,
      radialShape,
      radialPosition,
      stops: sortedStops,
    });
  };

  /** Generates and downloads an SVG representation of the gradient. */
  const exportGradientSvg = () => {
    const rad = ((angle - 90) * Math.PI) / 180;
    const x1 = 50 - Math.cos(rad) * 50;
    const y1 = 50 - Math.sin(rad) * 50;
    const x2 = 50 + Math.cos(rad) * 50;
    const y2 = 50 + Math.sin(rad) * 50;

    const stopNodes = sortedStops
      .map(
        (s) =>
          `      <stop offset="${s.position}%" stop-color="${s.color}" stop-opacity="${s.opacity}"/>`
      )
      .join('\n');

    const gradDef =
      type === 'linear'
        ? `<linearGradient id="cfGrad" x1="${x1.toFixed(1)}%" y1="${y1.toFixed(1)}%" x2="${x2.toFixed(1)}%" y2="${y2.toFixed(1)}%">\n${stopNodes}\n    </linearGradient>`
        : `<radialGradient id="cfGrad" cx="50%" cy="50%" r="50%">\n${stopNodes}\n    </radialGradient>`;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="720" viewBox="0 0 1200 720">
  <defs>
    ${gradDef}
  </defs>
  <rect width="1200" height="720" fill="url(#cfGrad)"/>
</svg>`;
    triggerFileDownload(svg, `${name.toLowerCase().replace(/\s+/g, '-') || 'gradient'}.svg`, 'image/svg+xml');
    showToast('Downloaded SVG gradient file');
  };

  const cssSnippet = `background-color: ${sortedStops[0]?.color ?? '#7C5CFA'};\nbackground-image: ${gradientCss};`;

  const dialRad = ((angle - 90) * Math.PI) / 180;
  const dialX = 50 + 34 * Math.cos(dialRad);
  const dialY = 50 + 34 * Math.sin(dialRad);

  return (
    <div className="w-full">
      <div className="w-full bg-white border-b border-[#E6DFD3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#27152E]">Gradient Studio</h1>
          <p className="text-xs sm:text-sm text-[#5C4766] mt-0.5">
            Compose multi-stop linear and radial gradients with draggable stops, angle dial, presets, and live CSS export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={reverseStops}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#C7B8FF] rounded-lg cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5 text-[#7C5CFA]" />
            Reverse Stops
          </button>
          <button
            type="button"
            onClick={exportGradientSvg}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#C7B8FF] rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#7C5CFA]" />
            Export SVG
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Gradient
          </button>
        </div>
      </div>

      {/* Main Live Gradient Surface + Draggable Stop Track — full-bleed */}
      <div className="w-full bg-white border-b border-[#E6DFD3]">
        <div className="h-64 sm:h-72 w-full overflow-hidden border-b border-black/10 bg-checkerboard relative">
          <div className="w-full h-full" style={{ background: gradientCss }} />
        </div>

        {/* Interactive Stop Position Bar */}
        <div className="px-5 py-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#5C4766]">
            <span className="font-medium">Interactive Stop Track — drag handles to reposition</span>
            <button
              type="button"
              onClick={addStop}
              className="inline-flex items-center gap-1 font-semibold text-[#7C5CFA] hover:text-[#5132C7] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Color Stop
            </button>
          </div>
          <div
            ref={trackRef}
            className="relative h-8 rounded-lg border border-black/15 bg-checkerboard select-none touch-none"
          >
            <div className="absolute inset-0 rounded-lg" style={{ background: barCss }} />
            {stops.map((stop) => {
              const isSelected = stop.id === activeStopId;
              return (
                <button
                  key={stop.id}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setActiveStopId(stop.id);
                    draggingStopId.current = stop.id;
                  }}
                  style={{ left: `${stop.position}%`, backgroundColor: stop.color }}
                  title={`${stop.color} at ${stop.position}%`}
                  className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-9 rounded-md border-2 border-white shadow-md cursor-ew-resize transition-transform ${
                    isSelected ? 'ring-2 ring-[#27152E] scale-110 z-20' : 'ring-1 ring-black/40 z-10'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-px bg-[#E6DFD3]">
        {/* Left: Geometry & Color Stops Editor */}
        <div className="xl:col-span-7 bg-[#FAF7F2] p-5 space-y-5">
          {/* Type & Geometry */}
          <section className="p-5 bg-white border border-[#E6DFD3] rounded-xl space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#5C4766]">Gradient Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#5C4766]">Gradient Type</label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4EFE7] rounded-lg">
                  {(['linear', 'radial'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                        type === t
                          ? 'bg-white text-[#27152E] shadow-xs'
                          : 'text-[#5C4766] hover:text-[#27152E]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {type === 'linear' ? (
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-6">
                {/* Interactive SVG Angle Dial */}
                <svg
                  ref={dialRef}
                  viewBox="0 0 100 100"
                  onPointerDown={() => {
                    draggingDial.current = true;
                  }}
                  className="w-24 h-24 shrink-0 cursor-pointer select-none touch-none"
                >
                  <circle cx="50" cy="50" r="44" fill="#FAF7F2" stroke="#E6DFD3" strokeWidth="2" />
                  <line x1="50" y1="50" x2={dialX} y2={dialY} stroke="#7C5CFA" strokeWidth="2.5" strokeLinecap="round" />
                  <circle cx="50" cy="50" r="3.5" fill="#27152E" />
                  <circle cx={dialX} cy={dialY} r="6.5" fill="#7C5CFA" stroke="#FFFFFF" strokeWidth="2" />
                </svg>

                <div className="flex-1 w-full space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#5C4766]">Linear Angle</span>
                    <span className="font-mono font-semibold text-[#27152E] tabular-nums">{angle}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={angle}
                    onChange={(e) => setAngle(Number(e.target.value))}
                    className="w-full studio-slider"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((presetAngle) => (
                      <button
                        key={presetAngle}
                        type="button"
                        onClick={() => setAngle(presetAngle)}
                        className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                          angle === presetAngle
                            ? 'bg-[#EAE3FF] border-[#C7B8FF] text-[#5132C7] font-semibold'
                            : 'bg-[#FAF7F2] border-[#E6DFD3] text-[#5C4766] hover:text-[#27152E]'
                        }`}
                      >
                        {presetAngle}°
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#5C4766]">Radial Shape</label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4EFE7] rounded-lg">
                    {(['circle', 'ellipse'] as const).map((shape) => (
                      <button
                        key={shape}
                        type="button"
                        onClick={() => setRadialShape(shape)}
                        className={`py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                          radialShape === shape
                            ? 'bg-white text-[#27152E] shadow-xs'
                            : 'text-[#5C4766]'
                        }`}
                      >
                        {shape}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#5C4766]">Focal Origin</label>
                  <select
                    value={radialPosition}
                    onChange={(e) => setRadialPosition(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
                  >
                    {RADIAL_POSITIONS.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </section>

          {/* Stops Table */}
          <section className="p-5 bg-white border border-[#E6DFD3] rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#27152E]">Color Stops ({stops.length})</h2>
              <button
                type="button"
                onClick={addStop}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#7C5CFA] bg-[#F4F1FF] hover:bg-[#EAE3FF] rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Stop
              </button>
            </div>

            <div className="divide-y divide-[#F0EAE0]">
              {sortedStops.map((stop) => (
                <div
                  key={stop.id}
                  onClick={() => setActiveStopId(stop.id)}
                  className={`py-3 flex flex-wrap sm:flex-nowrap items-center gap-3 rounded-lg px-2 transition-colors ${
                    activeStopId === stop.id ? 'bg-[#FAF7F2]' : ''
                  }`}
                >
                  <input
                    type="color"
                    value={stop.color}
                    onChange={(e) => updateStop(stop.id, { color: e.target.value.toUpperCase() })}
                    className="w-9 h-9 rounded-md border border-[#E6DFD3] bg-transparent cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={stop.color}
                    onChange={(e) => updateStop(stop.id, { color: e.target.value.toUpperCase() })}
                    className="w-24 px-2 py-1.5 text-xs font-mono bg-white border border-[#E6DFD3] rounded-md"
                  />
                  <div className="flex-1 min-w-[110px] space-y-0.5">
                    <div className="flex justify-between text-[11px] text-[#725D7D]">
                      <span>Position</span>
                      <span className="font-mono tabular-nums">{stop.position}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={stop.position}
                      onChange={(e) => updateStop(stop.id, { position: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </div>
                  <div className="w-24 space-y-0.5">
                    <div className="flex justify-between text-[11px] text-[#725D7D]">
                      <span>Opacity</span>
                      <span className="font-mono tabular-nums">{Math.round(stop.opacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(stop.opacity * 100)}
                      onChange={(e) => updateStop(stop.id, { opacity: Number(e.target.value) / 100 })}
                      className="w-full studio-slider"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeStop(stop.id)}
                    aria-label="Remove stop"
                    className="p-1.5 text-[#937F9E] hover:text-[#C93048] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: CSS Output + Presets + Saved Gradients */}
        <div className="xl:col-span-5 bg-white p-5 space-y-5">
          {/* CSS Gradient Export */}
          <section className="p-5 bg-white border border-[#E6DFD3] rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#27152E]">CSS Gradient Export</h2>
              <button
                type="button"
                onClick={() => copyText(cssSnippet, 'CSS Gradient', sortedStops[0]?.color)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy CSS
              </button>
            </div>
            <pre className="p-3.5 rounded-lg bg-[#27152E] text-[#FAF7F2] text-xs font-mono overflow-x-auto leading-relaxed whitespace-pre-wrap break-all">
              {cssSnippet}
            </pre>
          </section>

          {/* Studio Presets */}
          <section className="p-5 bg-white border border-[#E6DFD3] rounded-xl space-y-3">
            <h2 className="text-base font-bold text-[#27152E]">Gradient Presets</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {GRADIENT_PRESETS.map((preset) => {
                const css = buildGradientCss(
                  preset.type,
                  preset.angle,
                  preset.radialShape,
                  preset.radialPosition,
                  preset.stops
                );
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => loadPreset(preset)}
                    className="text-left rounded-lg overflow-hidden border border-[#E6DFD3] hover:border-[#7C5CFA] transition-colors cursor-pointer"
                  >
                    <div className="h-14 w-full" style={{ background: css }} />
                    <p className="px-2 py-1.5 text-[11px] font-medium text-[#27152E] truncate bg-[#FAF7F2]">
                      {preset.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Saved Gradients */}
          <section className="p-5 bg-white border border-[#E6DFD3] rounded-xl space-y-3">
            <h2 className="text-base font-bold text-[#27152E]">
              Saved Studio Gradients ({state.gradients.length})
            </h2>
            <div className="space-y-2">
              {state.gradients.map((grad) => {
                const css = buildGradientCss(
                  grad.type,
                  grad.angle,
                  grad.radialShape,
                  grad.radialPosition,
                  grad.stops
                );
                return (
                  <div
                    key={grad.id}
                    className="flex items-center gap-3 p-2 rounded-lg border border-[#E6DFD3] hover:border-[#C7B8FF]"
                  >
                    <button
                      type="button"
                      onClick={() => loadPreset(grad)}
                      className="w-14 h-9 rounded-md shrink-0 border border-black/10 cursor-pointer"
                      style={{ background: css }}
                      title={`Load ${grad.name}`}
                    />
                    <button
                      type="button"
                      onClick={() => loadPreset(grad)}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-[#27152E] truncate">{grad.name}</p>
                      <p className="text-[11px] text-[#725D7D] capitalize tabular-nums">
                        {grad.type} · {grad.stops.length} stops
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteGradient(grad.id)}
                      aria-label={`Delete ${grad.name}`}
                      className="p-1.5 text-[#937F9E] hover:text-[#C93048] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
