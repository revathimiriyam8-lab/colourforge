import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRightLeft, Copy, Pin, Save } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { HarmonyRule } from '../types/colorforge';
import {
  clamp,
  getNearestColorName,
  getReadableInk,
  getRelativeLuminance,
  hexToHsl,
  hslToHex,
  wrapHue,
} from '../utils/colorMath';

/** Geometric color wheel harmony rules. */
const WHEEL_RULES: { id: Exclude<HarmonyRule, 'custom'>; label: string; description: string }[] = [
  { id: 'complementary', label: 'Complementary', description: 'Opposite hues (180°) for bold visual contrast' },
  { id: 'analogous', label: 'Analogous', description: 'Adjacent hues creating natural editorial warmth' },
  { id: 'triadic', label: 'Triadic', description: 'Three equidistant points (120°) for balanced vibrancy' },
  { id: 'split-complementary', label: 'Split Comp', description: 'Base hue paired with two neighbors of its opposite' },
  { id: 'tetradic', label: 'Tetradic', description: 'Four-point square geometry for multi-accent systems' },
  { id: 'monochromatic', label: 'Monochromatic', description: 'Single hue modulated across saturation and lightness' },
];

interface WheelNode {
  h: number;
  s: number;
  l: number;
  hex: string;
  role: string;
}

/** Interactive HSL color wheel and geometric harmony explorer. */
export const HarmonyEngineView: React.FC = () => {
  const { state, setActiveColor, copyText, savePalette, setWorkingPalette, showToast } = useStudio();

  const initialHsl = hexToHsl(state.activeColor);
  const [baseH, setBaseH] = useState(initialHsl.h);
  const [baseS, setBaseS] = useState(Math.max(initialHsl.s, 45));
  const [baseL, setBaseL] = useState(clamp(initialHsl.l, 25, 72));
  const [rule, setRule] = useState<Exclude<HarmonyRule, 'custom'>>('split-complementary');
  const [spread, setSpread] = useState(30);

  const [compareA, setCompareA] = useState<{ label: string; colors: string[] }>({
    label: 'Velvet Parchment (Ref)',
    colors: state.palettes[0]?.colors.map((c) => c.hex) ?? ['#FAF7F2', '#C7B8FF', '#7C5CFA', '#27152E'],
  });
  const [compareB, setCompareB] = useState<{ label: string; colors: string[] } | null>(null);

  const wheelCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wheelContainerRef = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);

  // Render smooth chromatic HSL color wheel on HTML5 Canvas
  useEffect(() => {
    const canvas = wheelCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const radius = size / 2;
    const image = ctx.createImageData(size, size);
    const data = image.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - radius;
        const dy = y - radius;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const idx = (y * size + x) * 4;

        if (dist <= radius) {
          const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
          const hue = wrapHue(angle + 90);
          const sat = clamp((dist / radius) * 100, 0, 100);
          const hex = hslToHex({ h: hue, s: sat, l: baseL });
          data[idx] = parseInt(hex.slice(1, 3), 16);
          data[idx + 1] = parseInt(hex.slice(3, 5), 16);
          data[idx + 2] = parseInt(hex.slice(5, 7), 16);
          // Soft anti-aliased outer edge
          data[idx + 3] = dist > radius - 1.5 ? Math.max(0, Math.round((radius - dist) * 170)) : 255;
        } else {
          data[idx + 3] = 0;
        }
      }
    }
    ctx.putImageData(image, 0, 0);
  }, [baseL]);

  const nodes: WheelNode[] = useMemo(() => {
    const build = (h: number, s: number, l: number, role: string): WheelNode => {
      const nh = wrapHue(h);
      const ns = clamp(s, 10, 100);
      const nl = clamp(l, 14, 92);
      return { h: nh, s: ns, l: nl, hex: hslToHex({ h: nh, s: ns, l: nl }), role };
    };

    switch (rule) {
      case 'complementary':
        return [
          build(baseH, baseS, baseL, 'Primary'),
          build(baseH, baseS - 20, baseL + 22, 'Tint'),
          build(baseH + 180, baseS, baseL, 'Complement'),
          build(baseH + 180, baseS - 12, baseL - 16, 'Deep Comp'),
        ];
      case 'analogous':
        return [
          build(baseH - spread * 1.4, baseS - 6, baseL - 4, 'Outer Left'),
          build(baseH - spread * 0.7, baseS, baseL + 4, 'Left'),
          build(baseH, baseS, baseL, 'Primary'),
          build(baseH + spread * 0.7, baseS, baseL + 4, 'Right'),
          build(baseH + spread * 1.4, baseS - 6, baseL - 6, 'Outer Right'),
        ];
      case 'triadic':
        return [
          build(baseH, baseS, baseL, 'Primary'),
          build(baseH + 120, baseS, baseL, 'Triad II'),
          build(baseH + 240, baseS, baseL, 'Triad III'),
          build(baseH, baseS - 28, baseL + 26, 'Neutral Tint'),
        ];
      case 'split-complementary':
        return [
          build(baseH, baseS, baseL, 'Primary'),
          build(baseH + 180 - spread, baseS, baseL + 2, 'Split Left'),
          build(baseH + 180 + spread, baseS, baseL - 2, 'Split Right'),
          build(baseH, baseS - 25, baseL + 26, 'Highlight'),
        ];
      case 'tetradic':
        return [
          build(baseH, baseS, baseL, 'Primary'),
          build(baseH + 90, baseS, baseL, 'Quadrant II'),
          build(baseH + 180, baseS, baseL, 'Quadrant III'),
          build(baseH + 270, baseS, baseL, 'Quadrant IV'),
        ];
      case 'monochromatic':
        return [
          build(baseH, baseS, clamp(baseL - 28, 12, 85), 'Deep'),
          build(baseH, baseS, clamp(baseL - 12, 16, 88), 'Shadow'),
          build(baseH, baseS, baseL, 'Primary'),
          build(baseH, clamp(baseS - 12, 15, 95), clamp(baseL + 16, 20, 92), 'Soft'),
          build(baseH, clamp(baseS - 22, 10, 90), clamp(baseL + 30, 26, 95), 'Tint'),
        ];
    }
  }, [baseH, baseS, baseL, rule, spread]);

  /** Updates base hue and saturation from pointer coordinates on the wheel. */
  const updateFromWheelPointer = useCallback(
    (clientX: number, clientY: number) => {
      const container = wheelContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const radius = rect.width / 2;

      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.min(Math.sqrt(dx * dx + dy * dy), radius);
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      const nextH = Math.round(wrapHue(angle + 90));
      const nextS = Math.round(clamp((dist / radius) * 100, 12, 100));

      setBaseH(nextH);
      setBaseS(nextS);
      setActiveColor(hslToHex({ h: nextH, s: nextS, l: baseL }));
    },
    [baseL, setActiveColor]
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current) return;
      updateFromWheelPointer(e.clientX, e.clientY);
    };
    const onUp = () => {
      dragging.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [updateFromWheelPointer]);

  /** Converts polar hue/saturation coordinates to SVG percentage positions. */
  const polarToPercent = (h: number, s: number) => {
    const rad = ((h - 90) * Math.PI) / 180;
    const r = (clamp(s, 0, 100) / 100) * 50;
    return {
      x: 50 + r * Math.cos(rad),
      y: 50 + r * Math.sin(rad),
    };
  };

  /** Saves the generated harmony nodes as a library palette. */
  const handleSaveHarmony = () => {
    const paletteColors = nodes.map((n, idx) => ({
      id: `hm-${Date.now().toString(36)}-${idx}`,
      hex: n.hex,
      name: `${getNearestColorName(n.hex)}`,
    }));
    savePalette({
      name: `${rule.charAt(0).toUpperCase() + rule.slice(1)} ${baseH}°`,
      description: `Color Wheel harmony anchored at ${baseH}° hue, ${baseS}% saturation.`,
      harmony: rule,
      category: 'Harmony',
      colors: paletteColors,
      isFavorite: false,
    });
    setWorkingPalette(paletteColors, rule);
  };

  /** Pins the current harmony snapshot for side-by-side comparison. */
  const pinToSlot = (slot: 'A' | 'B') => {
    const snapshot = {
      label: `${rule} · ${baseH}°`,
      colors: nodes.map((n) => n.hex),
    };
    if (slot === 'A') setCompareA(snapshot);
    else setCompareB(snapshot);
    showToast(`Pinned current harmony to Compare Slot ${slot}`, nodes[0]?.hex);
  };

  const currentRuleMeta = WHEEL_RULES.find((r) => r.id === rule)!;

  return (
    <div className="w-full">
      <div className="w-full bg-white border-b border-[#E6DFD3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#27152E]">Color Harmony Engine</h1>
          <p className="text-xs sm:text-sm text-[#5C4766] mt-0.5">
            Drag directly on the chromatic color wheel to visualize geometric color relationships and compare harmonies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => pinToSlot('A')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#C7B8FF] rounded-lg cursor-pointer"
          >
            <Pin className="w-3.5 h-3.5 text-[#7C5CFA]" />
            Pin Slot A
          </button>
          <button
            type="button"
            onClick={() => pinToSlot('B')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#C7B8FF] rounded-lg cursor-pointer"
          >
            <Pin className="w-3.5 h-3.5 text-[#7C5CFA]" />
            Pin Slot B
          </button>
          <button
            type="button"
            onClick={handleSaveHarmony}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Harmony
          </button>
        </div>
      </div>

      {/* Harmony Rule Segmented Bar — full-bleed */}
      <div className="w-full px-5 py-3 bg-[#FAF7F2] border-b border-[#E6DFD3] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg">
          {WHEEL_RULES.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRule(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                rule === opt.id
                  ? 'bg-white text-[#27152E] shadow-xs'
                  : 'text-[#5C4766] hover:text-[#27152E]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-[#725D7D] px-1">{currentRuleMeta.description}</p>
      </div>

      <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-px bg-[#E6DFD3] border-b border-[#E6DFD3]">
        {/* Interactive Canvas + SVG Color Wheel */}
        <div className="xl:col-span-5 p-6 bg-white flex flex-col items-center gap-6">
          <div
            ref={wheelContainerRef}
            onPointerDown={(e) => {
              dragging.current = true;
              updateFromWheelPointer(e.clientX, e.clientY);
            }}
            className="relative w-72 h-72 sm:w-80 sm:h-80 select-none touch-none cursor-crosshair"
          >
            <canvas
              ref={wheelCanvasRef}
              width={320}
              height={320}
              className="w-full h-full rounded-full block shadow-inner"
            />
            {/* Geometric Relationship SVG Overlay */}
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <circle cx="50" cy="50" r="49.5" fill="none" stroke="rgba(39,21,46,0.14)" strokeWidth="0.6" />
              <circle cx="50" cy="50" r="25" fill="none" stroke="rgba(39,21,46,0.1)" strokeDasharray="1.5 1.5" strokeWidth="0.4" />
              {/* Connect each harmony node to center & polygon perimeter */}
              {nodes.map((node, idx) => {
                const pt = polarToPercent(node.h, node.s);
                return (
                  <line
                    key={`spoke-${idx}`}
                    x1="50"
                    y1="50"
                    x2={pt.x}
                    y2={pt.y}
                    stroke="rgba(255,255,255,0.85)"
                    strokeWidth="0.8"
                  />
                );
              })}
              {nodes.length >= 2 && (
                <polygon
                  points={nodes
                    .map((n) => {
                      const p = polarToPercent(n.h, n.s);
                      return `${p.x},${p.y}`;
                    })
                    .join(' ')}
                  fill="rgba(255,255,255,0.12)"
                  stroke="#27152E"
                  strokeOpacity="0.6"
                  strokeWidth="0.7"
                />
              )}
              <circle cx="50" cy="50" r="1.4" fill="#27152E" />
            </svg>

            {/* Draggable / Visible Color Nodes */}
            {nodes.map((node, idx) => {
              const pos = polarToPercent(node.h, node.s);
              const isPrimary = idx === 0;
              return (
                <div
                  key={`node-${idx}`}
                  className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ${
                    isPrimary ? 'w-7 h-7 ring-2 ring-[#27152E]' : 'w-5 h-5 ring-1 ring-[#27152E]/60'
                  }`}
                  style={{
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                    backgroundColor: node.hex,
                  }}
                />
              );
            })}
          </div>

          {/* Wheel Sliders */}
          <div className="w-full space-y-3 pt-2 border-t border-[#F0EAE0]">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[#5C4766]">Anchor Hue</span>
                <span className="font-mono text-[#27152E] tabular-nums">{baseH}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={baseH}
                onChange={(e) => {
                  const h = Number(e.target.value);
                  setBaseH(h);
                  setActiveColor(hslToHex({ h, s: baseS, l: baseL }));
                }}
                className="w-full studio-slider"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#5C4766]">Lightness</span>
                  <span className="font-mono text-[#27152E] tabular-nums">{baseL}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={78}
                  value={baseL}
                  onChange={(e) => setBaseL(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#5C4766]">Angle Spread</span>
                  <span className="font-mono text-[#27152E] tabular-nums">{spread}°</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={60}
                  value={spread}
                  onChange={(e) => setSpread(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Active Harmony Swatches + Side-by-Side Palette Comparator */}
        <div className="xl:col-span-7 bg-[#FAF7F2] p-5 space-y-5">
          {/* Active Harmony Result */}
          <section className="p-5 bg-white border border-[#E6DFD3] rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#27152E]">Generated Harmony</h2>
              <span className="text-xs font-mono text-[#725D7D] tabular-nums">
                {nodes.length} synchronized hues
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
              {nodes.map((node, idx) => {
                const ink = getReadableInk(node.hex);
                return (
                  <button
                    key={`${node.role}-${idx}`}
                    type="button"
                    onClick={() => copyText(node.hex, `${node.role} (${node.hex})`, node.hex)}
                    className="rounded-xl overflow-hidden border border-black/10 text-left group cursor-pointer"
                  >
                    <div
                      className="h-24 p-2.5 flex flex-col justify-between"
                      style={{ backgroundColor: node.hex, color: ink }}
                    >
                      <span className="text-[11px] font-medium opacity-85">{node.role}</span>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold">{node.hex}</span>
                        <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                    <div className="px-2.5 py-2 bg-[#FAF7F2]">
                      <p className="text-xs font-medium text-[#27152E] truncate">
                        {getNearestColorName(node.hex)}
                      </p>
                      <p className="text-[10px] font-mono text-[#725D7D] tabular-nums">
                        {node.h}° · {node.s}% · {node.l}%
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Side-by-Side Palette Comparison */}
          <section className="p-5 bg-white border border-[#E6DFD3] rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-[#7C5CFA]" />
                <h2 className="text-lg font-bold text-[#27152E]">Compare Palettes</h2>
              </div>
              <span className="text-xs text-[#725D7D]">
                Pin snapshots above to evaluate two harmonies side by side
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { slot: 'Slot A', data: compareA },
                {
                  slot: 'Slot B (Live)',
                  data: compareB ?? {
                    label: `${rule} · ${baseH}° (Live)`,
                    colors: nodes.map((n) => n.hex),
                  },
                },
              ].map(({ slot, data }) => {
                const avgLum =
                  data.colors.reduce((sum, hex) => sum + getRelativeLuminance(hex), 0) /
                  Math.max(1, data.colors.length);
                const primary = data.colors[0] || '#7C5CFA';
                const secondary = data.colors[1] || '#F49D6E';
                const surface = data.colors[data.colors.length - 1] || '#FAF7F2';

                return (
                  <div
                    key={slot}
                    className="p-4 bg-[#FAF7F2] border border-[#E6DFD3] rounded-xl space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#27152E]">{slot}</span>
                      <span className="text-[#725D7D] capitalize truncate max-w-[160px]">
                        {data.label}
                      </span>
                    </div>

                    <div className="flex h-12 rounded-lg overflow-hidden border border-black/10">
                      {data.colors.map((hex, i) => (
                        <button
                          key={`${hex}-${i}`}
                          type="button"
                          onClick={() => copyText(hex, hex, hex)}
                          className="flex-1 h-full cursor-pointer"
                          style={{ backgroundColor: hex }}
                          title={`Copy ${hex}`}
                        />
                      ))}
                    </div>

                    {/* Mini UI Application Preview */}
                    <div
                      className="p-3 rounded-lg border border-black/10 space-y-2"
                      style={{ backgroundColor: surface, color: getReadableInk(surface) }}
                    >
                      <p className="text-xs font-bold">Interface Balance Preview</p>
                      <p className="text-[11px] opacity-80">
                        Evaluates visual weight and accent legibility together.
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <span
                          className="px-2.5 py-1 rounded text-[11px] font-semibold"
                          style={{
                            backgroundColor: primary,
                            color: getReadableInk(primary),
                          }}
                        >
                          Primary CTA
                        </span>
                        <span
                          className="px-2.5 py-1 rounded text-[11px] font-semibold"
                          style={{
                            backgroundColor: secondary,
                            color: getReadableInk(secondary),
                          }}
                        >
                          Secondary
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] font-mono text-[#725D7D] tabular-nums">
                      Mean Luminance: {(avgLum * 100).toFixed(1)}% · {data.colors.length} swatches
                    </p>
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
