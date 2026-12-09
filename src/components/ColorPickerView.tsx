import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Eye, Heart, Sparkles } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import {
  clamp,
  cmykToHex,
  evaluateWcag,
  formatCmyk,
  formatHsl,
  formatHsla,
  formatHsv,
  formatRgb,
  formatRgba,
  getNearestColorName,
  getReadableInk,
  hexToCmyk,
  hexToHsl,
  hexToHsv,
  hexToRgb,
  hexWithAlpha,
  hslToHex,
  hsvToHex,
  normalizeHex,
  rgbToHex,
} from '../utils/colorMath';

/** Interactive 2D SV canvas and synchronized multi-model color picker. */
export const ColorPickerView: React.FC = () => {
  const {
    state,
    setActiveColor,
    copyText,
    toggleFavoriteColor,
    isColorFavorite,
    inspectColor,
  } = useStudio();

  const [hsv, setHsv] = useState(() => hexToHsv(state.activeColor));
  const [alpha, setAlpha] = useState(state.activeAlpha);
  const [hexInput, setHexInput] = useState(state.activeColor);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDraggingSv = useRef(false);

  // Sync external color updates (e.g. clicking "Inspect" from another module)
  useEffect(() => {
    const currentHex = hsvToHex(hsv);
    if (state.activeColor.toUpperCase() !== currentHex.toUpperCase()) {
      setHsv(hexToHsv(state.activeColor));
      setHexInput(state.activeColor);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.activeColor]);

  const currentHex = hsvToHex(hsv);
  const rgb = hexToRgb(currentHex);
  const hsl = hexToHsl(currentHex);
  const cmyk = hexToCmyk(currentHex);
  const colorName = getNearestColorName(currentHex);
  const starred = isColorFavorite(currentHex);

  const commitHex = useCallback(
    (nextHex: string, nextAlpha = alpha) => {
      setHexInput(nextHex);
      setActiveColor(nextHex, nextAlpha);
    },
    [alpha, setActiveColor]
  );

  // Draw 2D Saturation-Value Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Base pure hue
    ctx.fillStyle = `hsl(${hsv.h}, 100%, 50%)`;
    ctx.fillRect(0, 0, w, h);

    // White horizontal gradient (Saturation)
    const whiteGrad = ctx.createLinearGradient(0, 0, w, 0);
    whiteGrad.addColorStop(0, 'rgba(255,255,255,1)');
    whiteGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = whiteGrad;
    ctx.fillRect(0, 0, w, h);

    // Black vertical gradient (Value)
    const blackGrad = ctx.createLinearGradient(0, 0, 0, h);
    blackGrad.addColorStop(0, 'rgba(0,0,0,0)');
    blackGrad.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = blackGrad;
    ctx.fillRect(0, 0, w, h);
  }, [hsv.h]);

  /** Updates saturation and value from pointer coordinates on the SV canvas. */
  const updateSvFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const s = clamp(Math.round(((clientX - rect.left) / rect.width) * 100), 0, 100);
      const v = clamp(Math.round((1 - (clientY - rect.top) / rect.height) * 100), 0, 100);
      const nextHsv = { ...hsv, s, v };
      setHsv(nextHsv);
      commitHex(hsvToHex(nextHsv));
    },
    [hsv, commitHex]
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!isDraggingSv.current) return;
      updateSvFromPointer(e.clientX, e.clientY);
    };
    const onUp = () => {
      isDraggingSv.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [updateSvFromPointer]);

  /** Parses and applies direct HEX input edits. */
  const handleHexChange = (val: string) => {
    setHexInput(val);
    const norm = normalizeHex(val);
    if (norm) {
      setHsv(hexToHsv(norm));
      setActiveColor(norm, alpha);
    }
  };

  /** Synchronizes RGB channel slider changes across all models. */
  const handleRgbChange = (channel: 'r' | 'g' | 'b', val: number) => {
    const nextRgb = { ...rgb, [channel]: clamp(val || 0, 0, 255) };
    const nextHex = rgbToHex(nextRgb);
    setHsv(hexToHsv(nextHex));
    commitHex(nextHex);
  };

  /** Synchronizes HSL channel slider changes across all models. */
  const handleHslChange = (channel: 'h' | 's' | 'l', val: number) => {
    const max = channel === 'h' ? 360 : 100;
    const nextHsl = { ...hsl, [channel]: clamp(val || 0, 0, max) };
    const nextHex = hslToHex(nextHsl);
    setHsv(hexToHsv(nextHex));
    commitHex(nextHex);
  };

  const handleHsvChange = (channel: 'h' | 's' | 'v', val: number) => {
    const max = channel === 'h' ? 360 : 100;
    const nextHsv = { ...hsv, [channel]: clamp(val || 0, 0, max) };
    setHsv(nextHsv);
    commitHex(hsvToHex(nextHsv));
  };

  const handleCmykChange = (channel: 'c' | 'm' | 'y' | 'k', val: number) => {
    const nextCmyk = { ...cmyk, [channel]: clamp(val || 0, 0, 100) };
    const nextHex = cmykToHex(nextCmyk);
    setHsv(hexToHsv(nextHex));
    commitHex(nextHex);
  };

  /** Updates active alpha opacity channel. */
  const handleAlphaChange = (nextAlpha: number) => {
    const a = Number(clamp(nextAlpha, 0, 1).toFixed(2));
    setAlpha(a);
    setActiveColor(currentHex, a);
  };

  const copyFormat = (key: string, value: string) => {
    copyText(value, `${key} value`, currentHex);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1400);
  };

  const formattedStrings = [
    { key: 'HEX', value: alpha < 1 ? hexWithAlpha(currentHex, alpha) : currentHex },
    { key: 'RGB', value: formatRgb(rgb) },
    { key: 'RGBA', value: formatRgba({ ...rgb, a: alpha }) },
    { key: 'HSL', value: formatHsl(hsl) },
    { key: 'HSLA', value: formatHsla(hsl, alpha) },
    { key: 'HSV', value: formatHsv(hsv) },
    { key: 'CMYK', value: formatCmyk(cmyk) },
  ];

  const contrastOnCream = evaluateWcag(currentHex, '#FAF7F2');
  const contrastOnPlum = evaluateWcag(currentHex, '#27152E');

  return (
    <div className="w-full">
      <div className="w-full bg-white border-b border-[#E6DFD3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#27152E]">Color Picker</h1>
          <p className="text-xs sm:text-sm text-[#5C4766] mt-0.5">
            Interactive 2D canvas selection with synchronized HEX, RGB, RGBA, HSL, HSLA, HSV, and CMYK models.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => toggleFavoriteColor(currentHex, colorName)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
              starred
                ? 'bg-[#F4F1FF] border-[#C7B8FF] text-[#5132C7]'
                : 'bg-[#FAF7F2] border-[#E6DFD3] text-[#27152E] hover:border-[#C7B8FF]'
            }`}
          >
            <Heart className={`w-4 h-4 ${starred ? 'fill-current' : ''}`} />
            {starred ? 'Starred' : 'Star Color'}
          </button>
          <button
            type="button"
            onClick={() => inspectColor(currentHex, 'harmony')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#C7B8FF] rounded-lg transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#7C5CFA]" />
            Open in Wheel
          </button>
          <button
            type="button"
            onClick={() => inspectColor(currentHex, 'accessibility')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            Test Contrast
          </button>
        </div>
      </div>

      <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-px bg-[#E6DFD3] border-b border-[#E6DFD3]">
        {/* Left: Interactive Canvas + Hue/Alpha Sliders + Live Preview */}
        <div className="xl:col-span-5 bg-white divide-y divide-[#E6DFD3]">
          <div className="p-5 space-y-4">
            {/* 2D Saturation / Value Canvas */}
            <div className="relative rounded-lg overflow-hidden border border-black/10 select-none touch-none">
              <canvas
                ref={canvasRef}
                width={420}
                height={260}
                onPointerDown={(e) => {
                  isDraggingSv.current = true;
                  updateSvFromPointer(e.clientX, e.clientY);
                }}
                className="w-full h-60 block cursor-crosshair"
              />
              {/* Selection Reticle */}
              <div
                className="pointer-events-none absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(39,21,46,0.75)]"
                style={{
                  left: `${hsv.s}%`,
                  top: `${100 - hsv.v}%`,
                  backgroundColor: currentHex,
                }}
              />
            </div>

            {/* Hue Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#5C4766]">Hue</span>
                <span className="font-mono text-[#27152E] tabular-nums">{hsv.h}°</span>
              </div>
              <div
                className="h-4 rounded-full relative flex items-center px-1 border border-black/10"
                style={{
                  background:
                    'linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)',
                }}
              >
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={hsv.h}
                  onChange={(e) => handleHsvChange('h', Number(e.target.value))}
                  className="w-full appearance-none bg-transparent cursor-pointer accent-[#27152E]"
                  aria-label="Hue"
                />
              </div>
            </div>

            {/* Alpha Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#5C4766]">Alpha Opacity</span>
                <span className="font-mono text-[#27152E] tabular-nums">
                  {Math.round(alpha * 100)}%
                </span>
              </div>
              <div className="h-4 rounded-full relative overflow-hidden border border-black/10 bg-checkerboard flex items-center px-1">
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(to right, rgba(${rgb.r},${rgb.g},${rgb.b},0), rgba(${rgb.r},${rgb.g},${rgb.b},1))`,
                  }}
                />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(alpha * 100)}
                  onChange={(e) => handleAlphaChange(Number(e.target.value) / 100)}
                  className="relative z-10 w-full appearance-none bg-transparent cursor-pointer accent-[#27152E]"
                  aria-label="Alpha Opacity"
                />
              </div>
            </div>

            {/* Live Swatch Surface Preview */}
            <div className="grid grid-cols-12 gap-3 pt-2">
              <div className="col-span-5 h-24 rounded-lg overflow-hidden border border-black/10 bg-checkerboard relative">
                <div
                  className="w-full h-full flex flex-col justify-end p-3"
                  style={{ backgroundColor: formatRgba({ ...rgb, a: alpha }) }}
                >
                  <span
                    className="text-xs font-mono font-semibold"
                    style={{ color: getReadableInk(currentHex) }}
                  >
                    {currentHex}
                  </span>
                </div>
              </div>
              <div className="col-span-7 flex flex-col justify-between">
                <div>
                  <p className="text-base font-bold text-[#27152E]">{colorName}</p>
                  <p className="text-xs text-[#725D7D] mt-0.5 tabular-nums">
                    Contrast on Cream: {contrastOnCream.ratio.toFixed(2)}:1 ({contrastOnCream.grade})
                  </p>
                  <p className="text-xs text-[#725D7D] tabular-nums">
                    Contrast on Plum: {contrastOnPlum.ratio.toFixed(2)}:1 ({contrastOnPlum.grade})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-[#5C4766]">HEX</label>
                  <input
                    type="text"
                    value={hexInput}
                    onChange={(e) => handleHexChange(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 text-sm font-mono font-semibold text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Quick Format Copy Sheet */}
          <div className="p-5 space-y-2.5">
            <h2 className="text-sm font-bold text-[#27152E]">Formatted Output</h2>
            <div className="divide-y divide-[#F0EAE0]">
              {formattedStrings.map((item) => (
                <div
                  key={item.key}
                  className="py-2 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="font-semibold text-[#725D7D] w-12 shrink-0">{item.key}</span>
                  <code className="flex-1 font-mono text-[#27152E] truncate">{item.value}</code>
                  <button
                    type="button"
                    onClick={() => copyFormat(item.key, item.value)}
                    className="p-1.5 text-[#5C4766] hover:text-[#7C5CFA] rounded transition-colors cursor-pointer shrink-0"
                    title={`Copy ${item.key}`}
                  >
                    {copiedKey === item.key ? (
                      <Check className="w-3.5 h-3.5 text-[#2D8A68]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Synchronized Color Space Editors (RGB/RGBA, HSL/HSLA, HSV, CMYK) */}
        <div className="xl:col-span-7 bg-[#FAF7F2] p-5 grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
          {/* RGB / RGBA */}
          <section className="p-5 bg-white border border-[#E6DFD3] rounded-xl space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-bold text-[#27152E]">RGB / RGBA</h2>
              <span className="text-xs font-mono text-[#725D7D]">0–255 · Alpha</span>
            </div>
            {(
              [
                { k: 'r', label: 'Red', max: 255, val: rgb.r },
                { k: 'g', label: 'Green', max: 255, val: rgb.g },
                { k: 'b', label: 'Blue', max: 255, val: rgb.b },
              ] as const
            ).map((ch) => (
              <div key={ch.k} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5C4766] font-medium">{ch.label}</span>
                  <input
                    type="number"
                    min={0}
                    max={ch.max}
                    value={ch.val}
                    onChange={(e) => handleRgbChange(ch.k, Number(e.target.value))}
                    className="w-16 px-2 py-0.5 text-right font-mono text-xs bg-[#FAF7F2] border border-[#E6DFD3] rounded"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={ch.max}
                  value={ch.val}
                  onChange={(e) => handleRgbChange(ch.k, Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            ))}
            <div className="space-y-1 pt-1 border-t border-[#F0EAE0]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#5C4766] font-medium">Alpha</span>
                <input
                  type="number"
                  min={0}
                  max={1}
                  step={0.01}
                  value={alpha}
                  onChange={(e) => handleAlphaChange(Number(e.target.value))}
                  className="w-16 px-2 py-0.5 text-right font-mono text-xs bg-[#FAF7F2] border border-[#E6DFD3] rounded"
                />
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(alpha * 100)}
                onChange={(e) => handleAlphaChange(Number(e.target.value) / 100)}
                className="w-full studio-slider"
              />
            </div>
          </section>

          {/* HSL / HSLA */}
          <section className="p-5 bg-white border border-[#E6DFD3] rounded-xl space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-bold text-[#27152E]">HSL / HSLA</h2>
              <span className="text-xs font-mono text-[#725D7D]">360° · % · %</span>
            </div>
            {(
              [
                { k: 'h', label: 'Hue (°)', max: 360, val: hsl.h },
                { k: 's', label: 'Saturation (%)', max: 100, val: hsl.s },
                { k: 'l', label: 'Lightness (%)', max: 100, val: hsl.l },
              ] as const
            ).map((ch) => (
              <div key={ch.k} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5C4766] font-medium">{ch.label}</span>
                  <input
                    type="number"
                    min={0}
                    max={ch.max}
                    value={ch.val}
                    onChange={(e) => handleHslChange(ch.k, Number(e.target.value))}
                    className="w-16 px-2 py-0.5 text-right font-mono text-xs bg-[#FAF7F2] border border-[#E6DFD3] rounded"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={ch.max}
                  value={ch.val}
                  onChange={(e) => handleHslChange(ch.k, Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            ))}
          </section>

          {/* HSV */}
          <section className="p-5 bg-white border border-[#E6DFD3] rounded-xl space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-bold text-[#27152E]">HSV (HSB)</h2>
              <span className="text-xs font-mono text-[#725D7D]">Hue · Sat · Value</span>
            </div>
            {(
              [
                { k: 'h', label: 'Hue (°)', max: 360, val: hsv.h },
                { k: 's', label: 'Saturation (%)', max: 100, val: hsv.s },
                { k: 'v', label: 'Value / Brightness (%)', max: 100, val: hsv.v },
              ] as const
            ).map((ch) => (
              <div key={ch.k} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5C4766] font-medium">{ch.label}</span>
                  <input
                    type="number"
                    min={0}
                    max={ch.max}
                    value={ch.val}
                    onChange={(e) => handleHsvChange(ch.k, Number(e.target.value))}
                    className="w-16 px-2 py-0.5 text-right font-mono text-xs bg-[#FAF7F2] border border-[#E6DFD3] rounded"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={ch.max}
                  value={ch.val}
                  onChange={(e) => handleHsvChange(ch.k, Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            ))}
          </section>

          {/* CMYK Print Conversion */}
          <section className="p-5 bg-white border border-[#E6DFD3] rounded-xl space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-bold text-[#27152E]">CMYK Print Model</h2>
              <span className="text-xs font-mono text-[#725D7D]">0–100% Ink</span>
            </div>
            {(
              [
                { k: 'c', label: 'Cyan (%)', val: cmyk.c },
                { k: 'm', label: 'Magenta (%)', val: cmyk.m },
                { k: 'y', label: 'Yellow (%)', val: cmyk.y },
                { k: 'k', label: 'Key / Black (%)', val: cmyk.k },
              ] as const
            ).map((ch) => (
              <div key={ch.k} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5C4766] font-medium">{ch.label}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={ch.val}
                    onChange={(e) => handleCmykChange(ch.k, Number(e.target.value))}
                    className="w-16 px-2 py-0.5 text-right font-mono text-xs bg-[#FAF7F2] border border-[#E6DFD3] rounded"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={ch.val}
                  onChange={(e) => handleCmykChange(ch.k, Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
};
