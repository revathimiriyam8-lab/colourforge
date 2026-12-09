import React, { useState } from 'react';
import { Copy, Pipette } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import {
  adjustLightness,
  formatCmyk,
  formatHsl,
  formatHsla,
  formatHsv,
  formatRgb,
  formatRgba,
  generateHarmonyHexes,
  generateShades,
  generateTints,
  generateTones,
  getComplementaryHex,
  getContrastRatio,
  getNearestColorName,
  getReadableInk,
  hexToCmyk,
  hexToHsl,
  hexToHsv,
  hexToRgb,
  parseAnyColor,
} from '../utils/colorMath';

/** Universal color format converter and shade/tint/tone ramp calculator. */
export const ConverterView: React.FC = () => {
  const { state, setActiveColor, inspectColor, copyText } = useStudio();

  const [inputStr, setInputStr] = useState(state.activeColor);
  const [hex, setHex] = useState(state.activeColor);
  const [alpha, setAlpha] = useState(1);
  const [parseError, setParseError] = useState('');
  const [rampSteps, setRampSteps] = useState(7);
  const [variationStep, setVariationStep] = useState(14);

  /** Parses HEX, RGB, or HSL input strings into studio state. */
  const handleUniversalInput = (val: string) => {
    setInputStr(val);
    const parsed = parseAnyColor(val);
    if (parsed) {
      setHex(parsed.hex);
      setAlpha(parsed.alpha);
      setActiveColor(parsed.hex, parsed.alpha);
      setParseError('');
    } else if (val.trim()) {
      setParseError('Enter valid HEX, rgb(), rgba(), hsl(), hsla(), hsv(), or cmyk()');
    } else {
      setParseError('');
    }
  };

  /** Applies a native color picker selection. */
  const handleSwatchPick = (newHex: string) => {
    setHex(newHex);
    setInputStr(newHex);
    setAlpha(1);
    setParseError('');
    setActiveColor(newHex, 1);
  };

  const rgb = hexToRgb(hex);
  const hsl = hexToHsl(hex);
  const hsv = hexToHsv(hex);
  const cmyk = hexToCmyk(hex);
  const colorName = getNearestColorName(hex);

  const formats = [
    { label: 'HEX', value: hex },
    { label: 'RGB', value: formatRgb(rgb) },
    { label: 'RGBA', value: formatRgba({ ...rgb, a: alpha }) },
    { label: 'HSL', value: formatHsl(hsl) },
    { label: 'HSLA', value: formatHsla(hsl, alpha) },
    { label: 'HSV', value: formatHsv(hsv) },
    { label: 'CMYK', value: formatCmyk(cmyk) },
  ];

  const tints = generateTints(hex, rampSteps);
  const shades = generateShades(hex, rampSteps);
  const tones = generateTones(hex, rampSteps);

  /** Computed lightness step variations */
  const lighterDarker = [
    { label: `+${variationStep * 2}%`, hex: adjustLightness(hex, variationStep * 2) },
    { label: `+${variationStep}%`, hex: adjustLightness(hex, variationStep) },
    { label: 'Base', hex },
    { label: `-${variationStep}%`, hex: adjustLightness(hex, -variationStep) },
    { label: `-${variationStep * 2}%`, hex: adjustLightness(hex, -variationStep * 2) },
  ];

  const compHex = getComplementaryHex(hex);
  const splitComps = generateHarmonyHexes(hex, 'split-complementary', 3);
  const compContrast = getContrastRatio(hex, compHex);

  return (
    <div className="w-full">
      <div className="w-full bg-white border-b border-[#E6DFD3] px-5 py-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#27152E]">Color Conversion Tools</h1>
        <p className="text-xs sm:text-sm text-[#5C4766] mt-0.5">
          Convert between HEX, RGB, RGBA, HSL, HSLA, HSV, and CMYK, and calculate exact shades, tints, lighter/darker steps, and complements.
        </p>
      </div>

      {/* Universal Input Bar — full-bleed */}
      <section className="w-full px-5 py-5 bg-[#FAF7F2] border-b border-[#E6DFD3] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex items-center gap-3">
            <label className="relative w-14 h-14 rounded-xl border border-black/15 overflow-hidden cursor-pointer shrink-0">
              <input
                type="color"
                value={hex}
                onChange={(e) => handleSwatchPick(e.target.value.toUpperCase())}
                className="sr-only"
              />
              <span className="block w-full h-full" style={{ backgroundColor: hex }} />
            </label>
            <div>
              <p className="text-base font-bold text-[#27152E]">{colorName}</p>
              <p className="text-xs font-mono text-[#725D7D]">{hex}</p>
            </div>
          </div>

          <div className="flex-1 space-y-1">
            <input
              type="text"
              value={inputStr}
              onChange={(e) => handleUniversalInput(e.target.value)}
              placeholder="Paste any color: #7C5CFA, rgb(124, 92, 250), hsl(252, 94%, 67%), cmyk(50%, 63%, 0%, 2%)"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
            />
            {parseError ? (
              <p className="text-xs text-[#C93048]">{parseError}</p>
            ) : (
              <p className="text-xs text-[#725D7D]">
                Supports HEX, RGB, RGBA, HSL, HSLA, HSV, and CMYK syntax automatically
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => inspectColor(hex, 'picker')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#7C5CFA] rounded-lg cursor-pointer shrink-0"
          >
            <Pipette className="w-3.5 h-3.5 text-[#7C5CFA]" />
            Open in Picker
          </button>
        </div>

        {/* All Color Spaces Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {formats.map((f) => (
            <button
              key={f.label}
              type="button"
              onClick={() => copyText(f.value, `${f.label} value`, hex)}
              className="p-3 bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#7C5CFA] rounded-lg text-left group transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#725D7D]">{f.label}</span>
                <Copy className="w-3.5 h-3.5 text-[#937F9E] group-hover:text-[#7C5CFA]" />
              </div>
              <p className="mt-1 text-xs font-mono font-semibold text-[#27152E] truncate">
                {f.value}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Shades, Tints, & Tones Ramp — full-bleed */}
      <section className="w-full px-5 py-5 bg-white border-b border-[#E6DFD3] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#27152E]">Shades, Tints & Tones</h2>
            <p className="text-xs text-[#725D7D]">
              Click any step swatch to copy its HEX code
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#5C4766]">Steps:</span>
            <div className="flex items-center gap-1 p-1 bg-[#F4EFE7] rounded-lg">
              {[5, 7, 9, 11].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRampSteps(n)}
                  className={`px-2.5 py-1 text-xs font-mono rounded cursor-pointer ${
                    rampSteps === n ? 'bg-white text-[#27152E] shadow-xs font-semibold' : 'text-[#5C4766]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        {[
          { label: 'Tints (Mixed with White)', list: tints },
          { label: 'Shades (Mixed with Black)', list: shades },
          { label: 'Tones (Mixed with Neutral Gray)', list: tones },
        ].map((row) => (
          <div key={row.label} className="space-y-2">
            <p className="text-xs font-semibold text-[#5C4766]">{row.label}</p>
            <div className="flex h-16 rounded-xl overflow-hidden border border-black/10">
              {row.list.map((swatchHex, i) => {
                const ink = getReadableInk(swatchHex);
                return (
                  <button
                    key={`${row.label}-${i}`}
                    type="button"
                    onClick={() => copyText(swatchHex, swatchHex, swatchHex)}
                    className="flex-1 h-full flex flex-col justify-end p-2 transition-all hover:flex-[1.35] cursor-pointer"
                    style={{ backgroundColor: swatchHex, color: ink }}
                    title={`Copy ${swatchHex}`}
                  >
                    <span className="text-[10px] font-mono font-semibold truncate hidden sm:block">
                      {swatchHex}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* Bottom 2-column: Lighter/Darker Variations + Complementary Calculator — full-bleed */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-px bg-[#E6DFD3] border-b border-[#E6DFD3]">
        {/* Lighter & Darker Variations */}
        <section className="p-5 bg-[#FAF7F2] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#27152E]">Lighter & Darker Variations</h2>
            <span className="text-xs font-mono text-[#725D7D] tabular-nums">
              Step ±{variationStep}%
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={25}
            value={variationStep}
            onChange={(e) => setVariationStep(Number(e.target.value))}
            className="w-full studio-slider"
          />
          <div className="grid grid-cols-5 gap-2">
            {lighterDarker.map((v) => {
              const ink = getReadableInk(v.hex);
              return (
                <button
                  key={v.label}
                  type="button"
                  onClick={() => copyText(v.hex, `${v.label} (${v.hex})`, v.hex)}
                  className="h-24 rounded-lg border border-black/10 p-2 flex flex-col justify-between text-left cursor-pointer"
                  style={{ backgroundColor: v.hex, color: ink }}
                >
                  <span className="text-[11px] font-semibold">{v.label}</span>
                  <span className="text-[10px] font-mono font-semibold truncate">{v.hex}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Complementary Calculator */}
        <section className="p-5 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#27152E]">Complementary Calculator</h2>
            <span className="text-xs font-mono text-[#725D7D] tabular-nums">
              Pair Contrast: {compContrast.toFixed(2)}:1
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { title: 'Base Color', val: hex },
              { title: 'Exact Complement (180°)', val: compHex },
            ].map((item) => {
              const ink = getReadableInk(item.val);
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => copyText(item.val, `${item.title} (${item.val})`, item.val)}
                  className="h-24 rounded-xl border border-black/10 p-3.5 flex flex-col justify-between text-left cursor-pointer"
                  style={{ backgroundColor: item.val, color: ink }}
                >
                  <span className="text-xs font-medium opacity-85">{item.title}</span>
                  <div>
                    <p className="text-sm font-mono font-bold">{item.val}</p>
                    <p className="text-[11px] opacity-85">{getNearestColorName(item.val)}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#725D7D]">Split-Complementary Trio</p>
            <div className="grid grid-cols-3 gap-2">
              {splitComps.map((sHex, idx) => (
                <button
                  key={`${sHex}-${idx}`}
                  type="button"
                  onClick={() => copyText(sHex, sHex, sHex)}
                  className="py-2.5 px-3 rounded-lg border border-black/10 text-xs font-mono font-semibold text-left cursor-pointer"
                  style={{ backgroundColor: sHex, color: getReadableInk(sHex) }}
                >
                  {sHex}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
