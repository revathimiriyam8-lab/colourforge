import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, FileCode2, FileImage, FileJson, FileSpreadsheet } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { PaletteColor } from '../types/colorforge';
import { slugifyName } from '../utils/colorMath';
import {
  exportAsCss,
  exportAsJson,
  exportAsScss,
  generateSvgChart,
  renderPngSheetToCanvas,
  triggerCanvasPngDownload,
  triggerFileDownload,
} from '../utils/exporters';

/** Supported export output formats. */
type ExportFormat = 'css' | 'scss' | 'json' | 'svg' | 'png';

/** Multi-format export center for CSS, SCSS, JSON, SVG, and PNG sheets. */
export const ExportCenterView: React.FC = () => {
  const {
    state,
    exportSourceId,
    setExportSourceId,
    copyText,
    logActivity,
    showToast,
  } = useStudio();

  const [format, setFormat] = useState<ExportFormat>('css');
  const [darkSheet, setDarkSheet] = useState(false);
  const pngCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const resolvedSource = useMemo(() => {
    if (exportSourceId === 'tokens') {
      const tokenColors: PaletteColor[] = state.tokens.map((t) => ({
        id: t.id,
        hex: t.value,
        name: t.name,
      }));
      return {
        title: 'ColorForge Design Tokens',
        subtitle: `Semantic Token System · ${state.tokens.length} variables`,
        colors: tokenColors,
        tokens: state.tokens,
      };
    }

    const foundPalette = state.palettes.find((p) => p.id === exportSourceId);
    if (foundPalette) {
      return {
        title: foundPalette.name,
        subtitle: `${foundPalette.category} · ${foundPalette.harmony} harmony`,
        colors: foundPalette.colors,
        tokens: undefined,
      };
    }

    return {
      title: 'Active Working Palette',
      subtitle: `${state.workingHarmony} studio composition`,
      colors: state.workingPalette,
      tokens: undefined,
    };
  }, [exportSourceId, state.palettes, state.tokens, state.workingHarmony, state.workingPalette]);

  const cssOutput = useMemo(
    () => exportAsCss(resolvedSource.title, resolvedSource.colors, resolvedSource.tokens),
    [resolvedSource]
  );
  const scssOutput = useMemo(
    () => exportAsScss(resolvedSource.title, resolvedSource.colors, resolvedSource.tokens),
    [resolvedSource]
  );
  const jsonOutput = useMemo(
    () => exportAsJson(resolvedSource.title, resolvedSource.colors, resolvedSource.tokens),
    [resolvedSource]
  );
  const svgOutput = useMemo(
    () =>
      generateSvgChart(
        resolvedSource.title,
        resolvedSource.subtitle,
        resolvedSource.colors,
        darkSheet
      ),
    [resolvedSource, darkSheet]
  );

  useEffect(() => {
    if (format !== 'png' || !pngCanvasRef.current) return;
    renderPngSheetToCanvas(
      pngCanvasRef.current,
      resolvedSource.title,
      resolvedSource.subtitle,
      resolvedSource.colors,
      darkSheet
    );
  }, [format, resolvedSource, darkSheet]);

  const baseFile = slugifyName(resolvedSource.title);

  /** Downloads the currently previewed export format. */
  const handleDownload = () => {
    if (format === 'css') {
      triggerFileDownload(cssOutput, `${baseFile}.css`, 'text/css');
    } else if (format === 'scss') {
      triggerFileDownload(scssOutput, `${baseFile}.scss`, 'text/x-scss');
    } else if (format === 'json') {
      triggerFileDownload(jsonOutput, `${baseFile}.json`, 'application/json');
    } else if (format === 'svg') {
      triggerFileDownload(svgOutput, `${baseFile}-chart.svg`, 'image/svg+xml');
    } else if (format === 'png' && pngCanvasRef.current) {
      triggerCanvasPngDownload(pngCanvasRef.current, `${baseFile}-sheet.png`);
    }
    logActivity(
      `Exported ${format.toUpperCase()}`,
      `${resolvedSource.title} (${resolvedSource.colors.length} colors)`,
      'export',
      resolvedSource.colors[0]?.hex
    );
    showToast(`Downloaded ${baseFile}.${format === 'svg' ? 'svg' : format}`);
  };

  const currentTextOutput =
    format === 'css'
      ? cssOutput
      : format === 'scss'
      ? scssOutput
      : format === 'json'
      ? jsonOutput
      : svgOutput;

  /** Format switcher tab definitions */
  const formatTabs: { id: ExportFormat; label: string; icon: React.ReactNode }[] = [
    { id: 'css', label: 'CSS', icon: <FileCode2 className="w-3.5 h-3.5" /> },
    { id: 'scss', label: 'SCSS', icon: <FileCode2 className="w-3.5 h-3.5" /> },
    { id: 'json', label: 'JSON', icon: <FileJson className="w-3.5 h-3.5" /> },
    { id: 'svg', label: 'SVG Color Chart', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
    { id: 'png', label: 'PNG Palette Sheet', icon: <FileImage className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="w-full">
      <div className="w-full bg-white border-b border-[#E6DFD3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#27152E]">Export Center</h1>
          <p className="text-xs sm:text-sm text-[#5C4766] mt-0.5">
            Download production-ready CSS, SCSS, JSON tokens, vector SVG color charts, and high-DPI PNG palette sheets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {format !== 'png' && (
            <button
              type="button"
              onClick={() =>
                copyText(
                  currentTextOutput,
                  `${format.toUpperCase()} export`,
                  resolvedSource.colors[0]?.hex
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#C7B8FF] rounded-lg cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[#7C5CFA]" />
              Copy {format.toUpperCase()}
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download {format.toUpperCase()}
          </button>
        </div>
      </div>

      {/* Source Selector & Format Tabs — full-bleed */}
      <div className="w-full px-5 py-3.5 bg-[#FAF7F2] border-b border-[#E6DFD3] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-[#5C4766]">Export Source</label>
          <select
            value={exportSourceId}
            onChange={(e) => setExportSourceId(e.target.value)}
            className="px-3 py-2 text-sm font-medium bg-white border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
          >
            <option value="working">Active Working Palette ({state.workingPalette.length} colors)</option>
            <option value="tokens">Design Token System ({state.tokens.length} tokens)</option>
            <optgroup label="Saved Library Palettes">
              {state.palettes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.colors.length} colors)
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg">
          {formatTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFormat(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                format === tab.id
                  ? 'bg-white text-[#27152E] shadow-xs'
                  : 'text-[#5C4766] hover:text-[#27152E]'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Swatch Strip Summary — full-bleed */}
      <div className="w-full flex h-8 border-b border-[#E6DFD3]">
        {resolvedSource.colors.map((c) => (
          <div
            key={c.id}
            className="flex-1 h-full"
            style={{ backgroundColor: c.hex }}
            title={`${c.name} (${c.hex})`}
          />
        ))}
      </div>

      {/* Live Output Stage — full-bleed */}
      <section className="w-full p-5 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#27152E]">{resolvedSource.title}</h2>
            <p className="text-xs text-[#725D7D]">{resolvedSource.subtitle}</p>
          </div>

          {(format === 'svg' || format === 'png') && (
            <div className="flex items-center gap-1 p-1 bg-[#F4EFE7] rounded-lg">
              <button
                type="button"
                onClick={() => setDarkSheet(false)}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  !darkSheet ? 'bg-white text-[#27152E] shadow-xs' : 'text-[#5C4766]'
                }`}
              >
                Cream Sheet
              </button>
              <button
                type="button"
                onClick={() => setDarkSheet(true)}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  darkSheet ? 'bg-white text-[#27152E] shadow-xs' : 'text-[#5C4766]'
                }`}
              >
                Dark Plum Sheet
              </button>
            </div>
          )}
        </div>

        {format === 'css' || format === 'scss' || format === 'json' ? (
          <pre className="p-4 rounded-xl bg-[#27152E] text-[#FAF7F2] text-xs font-mono overflow-auto max-h-[540px] leading-relaxed">
            {currentTextOutput}
          </pre>
        ) : format === 'svg' ? (
          <div className="space-y-4">
            <div
              className="rounded-xl overflow-hidden border border-[#E6DFD3] bg-[#FAF7F2]"
              dangerouslySetInnerHTML={{
                __html: svgOutput.replace(
                  /<svg /,
                  '<svg style="width:100%;height:auto;display:block;" '
                ),
              }}
            />
            <details className="text-xs text-[#5C4766]">
              <summary className="cursor-pointer font-semibold text-[#7C5CFA]">
                Inspect SVG Vector Source
              </summary>
              <pre className="mt-2 p-3 rounded-lg bg-[#27152E] text-[#FAF7F2] font-mono overflow-auto max-h-60">
                {svgOutput}
              </pre>
            </details>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl overflow-hidden border border-[#E6DFD3] bg-[#FAF7F2]">
              <canvas ref={pngCanvasRef} className="w-full h-auto block" />
            </div>
            <p className="text-xs text-[#725D7D]">
              Rendered at 1600px print-ready resolution via HTML5 Canvas. Click "Download PNG" above to save the palette specimen sheet.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
