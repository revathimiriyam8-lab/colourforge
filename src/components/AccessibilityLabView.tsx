import React, { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import {
  evaluateWcag,
  getContrastRatio,
  getRelativeLuminance,
  normalizeHex,
  suggestAccessibleColor,
} from '../utils/colorMath';

/** WCAG 2.1 contrast checker and accessible color remediation lab. */
export const AccessibilityLabView: React.FC = () => {
  const { state, logActivity, showToast } = useStudio();

  const [fg, setFg] = useState('#27152E');
  const [bg, setBg] = useState('#FAF7F2');
  const [fgText, setFgText] = useState('#27152E');
  const [bgText, setBgText] = useState('#FAF7F2');

  const wcag = evaluateWcag(fg, bg);
  const fgLum = getRelativeLuminance(fg);
  const bgLum = getRelativeLuminance(bg);

  const updateFg = (val: string) => {
    setFgText(val);
    const norm = normalizeHex(val);
    if (norm) setFg(norm);
  };

  const updateBg = (val: string) => {
    setBgText(val);
    const norm = normalizeHex(val);
    if (norm) setBg(norm);
  };

  /** Swaps foreground and background colors. */
  const swapColors = () => {
    setFg(bg);
    setFgText(bg);
    setBg(fg);
    setBgText(fg);
  };

  /** Adjusts foreground lightness to satisfy the target contrast ratio. */
  const applyAccessibleFix = (targetRatio: number) => {
    const suggested = suggestAccessibleColor(fg, bg, targetRatio);
    setFg(suggested);
    setFgText(suggested);
    const newRatio = getContrastRatio(suggested, bg).toFixed(2);
    logActivity(
      `Applied WCAG ${targetRatio >= 7 ? 'AAA' : 'AA'} fix`,
      `${suggested} on ${bg} (${newRatio}:1)`,
      'accessibility',
      suggested
    );
    showToast(`Adjusted foreground to ${suggested} (${newRatio}:1)`, suggested);
  };

  /** WCAG AA/AAA compliance matrix items */
  const checks = [
    { label: 'WCAG AA Normal Text', threshold: '≥ 4.5:1', passed: wcag.aaNormal },
    { label: 'WCAG AA Large Text (18pt / 14pt Bold)', threshold: '≥ 3.0:1', passed: wcag.aaLarge },
    { label: 'WCAG AAA Normal Text', threshold: '≥ 7.0:1', passed: wcag.aaaNormal },
    { label: 'WCAG AAA Large Text', threshold: '≥ 4.5:1', passed: wcag.aaaLarge },
    { label: 'UI Components & Focus Borders', threshold: '≥ 3.0:1', passed: wcag.uiComponent },
  ];

  const matrixColors = state.workingPalette.slice(0, 6);

  return (
    <div className="w-full">
      <div className="w-full bg-white border-b border-[#E6DFD3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#27152E]">Accessibility Lab</h1>
          <p className="text-xs sm:text-sm text-[#5C4766] mt-0.5">
            Exact WCAG 2.1 luminance & contrast verification with live typography previews and palette matrix checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={swapColors}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#C7B8FF] rounded-lg cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4 text-[#7C5CFA]" />
            Swap Pair
          </button>
          {!wcag.aaNormal && (
            <button
              type="button"
              onClick={() => applyAccessibleFix(4.5)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Auto-Fix AA (4.5:1)
            </button>
          )}
          {!wcag.aaaNormal && (
            <button
              type="button"
              onClick={() => applyAccessibleFix(7.0)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#27152E] bg-[#F4F1FF] border border-[#C7B8FF] hover:bg-[#EAE3FF] rounded-lg cursor-pointer"
            >
              Fix AAA (7.0:1)
            </button>
          )}
        </div>
      </div>

      {/* Top Controls + Hero Ratio Display — flush edge-to-edge */}
      <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-px bg-[#E6DFD3] border-b border-[#E6DFD3]">
        {/* Foreground / Background Selector */}
        <div className="xl:col-span-5 p-5 bg-white space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Foreground */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#5C4766]">Foreground (Ink)</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={fg}
                  onChange={(e) => updateFg(e.target.value.toUpperCase())}
                  className="w-11 h-10 rounded-lg border border-[#E6DFD3] bg-transparent cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={fgText}
                  onChange={(e) => updateFg(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono font-semibold bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
                />
              </div>
              <p className="text-[11px] font-mono text-[#725D7D] tabular-nums">
                Relative Luminance: {(fgLum * 100).toFixed(2)}%
              </p>
            </div>

            {/* Background */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#5C4766]">Background (Surface)</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={bg}
                  onChange={(e) => updateBg(e.target.value.toUpperCase())}
                  className="w-11 h-10 rounded-lg border border-[#E6DFD3] bg-transparent cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={bgText}
                  onChange={(e) => updateBg(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono font-semibold bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
                />
              </div>
              <p className="text-[11px] font-mono text-[#725D7D] tabular-nums">
                Relative Luminance: {(bgLum * 100).toFixed(2)}%
              </p>
            </div>
          </div>

          {/* Quick Pick from Active Palette */}
          <div className="pt-3 border-t border-[#F0EAE0] space-y-2">
            <p className="text-xs font-medium text-[#725D7D]">
              Quick assign from Active Palette (Left click = Foreground · Shift+click = Background)
            </p>
            <div className="flex flex-wrap gap-2">
              {state.workingPalette.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={(e) => {
                    if (e.shiftKey) updateBg(c.hex);
                    else updateFg(c.hex);
                  }}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] hover:border-[#7C5CFA] text-xs font-mono cursor-pointer"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-sm border border-black/15"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.hex}
                </button>
              ))}
            </div>
          </div>

          {/* Ratio Metric + Pass/Fail Table */}
          <div className="pt-4 border-t border-[#F0EAE0] space-y-4">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-xs font-medium text-[#725D7D]">Contrast Ratio</span>
                <p className="text-4xl font-bold font-mono text-[#27152E] tabular-nums mt-0.5">
                  {wcag.ratio.toFixed(2)} : 1
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs text-[#725D7D]">Overall Grade</span>
                <p
                  className={`text-lg font-bold ${
                    wcag.grade === 'Fail' ? 'text-[#C93048]' : 'text-[#2D8A68]'
                  }`}
                >
                  {wcag.grade}
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#F0EAE0]">
              {checks.map((item) => (
                <div
                  key={item.label}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-medium text-[#27152E]">{item.label}</span>
                    <span className="ml-2 font-mono text-[#725D7D]">{item.threshold}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 font-semibold shrink-0 ${
                      item.passed ? 'text-[#2D8A68]' : 'text-[#C93048]'
                    }`}
                  >
                    {item.passed ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Pass
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        Fail
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Text & UI Readability Preview */}
        <div className="xl:col-span-7 bg-[#FAF7F2] p-5 space-y-5">
          <section
            className="p-6 sm:p-8 rounded-xl border border-black/10 space-y-6 transition-colors"
            style={{ backgroundColor: bg, color: fg }}
          >
            <div className="space-y-1">
              <p className="text-xs font-mono opacity-80">
                Live Readability Preview · {fg} on {bg}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Typography should feel effortless at every scale.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h3 className="text-base font-bold">Normal Body Copy (16px)</h3>
                <p className="text-base leading-relaxed">
                  Balanced contrast preserves hierarchy without visual fatigue. WCAG AA requires a
                  minimum ratio of 4.5:1 for regular paragraph text across editorial and software
                  surfaces.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-bold">Compact Interface Copy (13px)</h3>
                <p className="text-[13px] leading-relaxed">
                  Dense tables, helper notes, and form captions rely on clear luminance separation
                  between ink and canvas—especially on warm cream or tinted pastel backgrounds.
                </p>
              </div>
            </div>

            {/* Interactive UI Component Specimens */}
            <div className="pt-4 border-t border-current/20 flex flex-wrap items-center gap-4">
              <span
                className="px-4 py-2 rounded-lg text-sm font-semibold"
                style={{ backgroundColor: fg, color: bg }}
              >
                Inverted Primary Button
              </span>
              <span
                className="px-4 py-2 rounded-lg text-sm font-semibold border-2"
                style={{ borderColor: fg, color: fg }}
              >
                Outlined Button
              </span>
              <div
                className="px-3 py-1.5 rounded-lg border text-xs font-mono"
                style={{ borderColor: fg }}
              >
                Input field preview · 14px
              </div>
            </div>
          </section>

          {/* Active Palette Contrast Matrix */}
          <section className="p-5 bg-white border border-[#E6DFD3] rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#27152E]">Active Palette Contrast Matrix</h2>
                <p className="text-xs text-[#725D7D]">
                  Click any cell to load that foreground/background pair into the inspector above
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-[#725D7D] font-medium">FG \ BG</th>
                    {matrixColors.map((col) => (
                      <th key={`th-${col.id}`} className="p-2 text-center font-mono text-[#27152E]">
                        <div className="flex flex-col items-center gap-1">
                          <span
                            className="w-5 h-5 rounded border border-black/15"
                            style={{ backgroundColor: col.hex }}
                          />
                          <span className="text-[10px]">{col.hex}</span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrixColors.map((row) => (
                    <tr key={`tr-${row.id}`} className="border-t border-[#F0EAE0]">
                      <td className="p-2 font-mono text-[#27152E] whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-4 h-4 rounded border border-black/15 shrink-0"
                            style={{ backgroundColor: row.hex }}
                          />
                          <span>{row.hex}</span>
                        </div>
                      </td>
                      {matrixColors.map((col) => {
                        const res = evaluateWcag(row.hex, col.hex);
                        const isSame = row.id === col.id;
                        return (
                          <td key={`td-${row.id}-${col.id}`} className="p-1.5 text-center">
                            {isSame ? (
                              <span className="text-[#BFB3A2]">—</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  updateFg(row.hex);
                                  updateBg(col.hex);
                                }}
                                className="w-full py-1.5 px-1 rounded-md border border-black/10 font-mono text-[11px] font-semibold transition-transform hover:scale-105 cursor-pointer tabular-nums"
                                style={{ backgroundColor: col.hex, color: row.hex }}
                                title={`${row.hex} on ${col.hex}: ${res.ratio.toFixed(2)}:1 (${res.grade})`}
                              >
                                {res.ratio.toFixed(1)}
                                <span className="block text-[9px] opacity-85">{res.grade}</span>
                              </button>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
