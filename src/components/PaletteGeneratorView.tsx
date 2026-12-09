import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Download,
  Heart,
  Layers,
  Lock,
  Pipette,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { HarmonyRule, PaletteColor } from '../types/colorforge';
import {
  formatHsl,
  formatRgb,
  generateHarmonyHexes,
  generateShades,
  generateTints,
  getNearestColorName,
  getReadableInk,
  hexToHsl,
  hexToRgb,
  normalizeHex,
  randomStudioHex,
} from '../utils/colorMath';

/** Harmony generation modes available in the palette generator. */
const HARMONY_OPTIONS: { id: HarmonyRule; label: string }[] = [
  { id: 'complementary', label: 'Complementary' },
  { id: 'analogous', label: 'Analogous' },
  { id: 'triadic', label: 'Triadic' },
  { id: 'split-complementary', label: 'Split Complementary' },
  { id: 'monochromatic', label: 'Monochromatic' },
  { id: 'custom', label: 'Custom Mix' },
];

export const PaletteGeneratorView: React.FC = () => {
  const {
    state,
    setWorkingPalette,
    setActiveColor,
    inspectColor,
    savePalette,
    copyText,
    toggleFavoriteColor,
    isColorFavorite,
    generateTokensFromColors,
    setExportSourceId,
    setActiveModule,
    showToast,
  } = useStudio();

  const [baseHex, setBaseHex] = useState(state.activeColor);
  const [harmony, setHarmony] = useState<HarmonyRule>(state.workingHarmony);
  const [swatchCount, setSwatchCount] = useState<number>(state.workingPalette.length || 5);
  const [expandedShadesId, setExpandedShadesId] = useState<string | null>(null);
  const [showSaveBar, setShowSaveBar] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saveCategory, setSaveCategory] = useState('Brand');
  const [saveProjectId, setSaveProjectId] = useState(state.projects[0]?.id ?? '');

  const regeneratePalette = useCallback(
    (seedHex: string, rule: HarmonyRule, count: number, keepLocked = true) => {
      const generatedHexes = generateHarmonyHexes(seedHex, rule, count);
      const nextColors: PaletteColor[] = generatedHexes.map((hex, index) => {
        const existing = state.workingPalette[index];
        if (keepLocked && existing?.locked) {
          return existing;
        }
        return {
          id: `wp-${Date.now().toString(36)}-${index}`,
          hex,
          name: getNearestColorName(hex),
          locked: false,
        };
      });
      setWorkingPalette(nextColors, rule);
    },
    [state.workingPalette, setWorkingPalette]
  );

  // Spacebar shortcut to generate a fresh palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        const freshBase = randomStudioHex();
        setBaseHex(freshBase);
        setActiveColor(freshBase);
        regeneratePalette(freshBase, harmony, swatchCount, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [harmony, swatchCount, regeneratePalette, setActiveColor]);

  /** Switches harmony rule and regenerates unlocked swatches. */
  const handleRuleChange = (nextRule: HarmonyRule) => {
    setHarmony(nextRule);
    regeneratePalette(baseHex, nextRule, swatchCount, true);
  };

  const handleCountChange = (nextCount: number) => {
    setSwatchCount(nextCount);
    regeneratePalette(baseHex, harmony, nextCount, true);
  };

  const handleBaseChange = (hex: string) => {
    setBaseHex(hex);
    const norm = normalizeHex(hex);
    if (norm) {
      setActiveColor(norm);
      regeneratePalette(norm, harmony, swatchCount, true);
    }
  };

  /** Randomizes the base seed color while preserving locked swatches. */
  const handleRandomize = () => {
    const fresh = randomStudioHex();
    setBaseHex(fresh);
    setActiveColor(fresh);
    regeneratePalette(fresh, harmony, swatchCount, true);
  };

  /** Toggles lock state on a palette swatch. */
  const toggleLock = (id: string) => {
    setWorkingPalette(
      state.workingPalette.map((c) => (c.id === id ? { ...c, locked: !c.locked } : c)),
      harmony
    );
  };

  const updateSwatchHex = (id: string, hex: string) => {
    const norm = normalizeHex(hex);
    if (!norm) return;
    setWorkingPalette(
      state.workingPalette.map((c) =>
        c.id === id ? { ...c, hex: norm, name: getNearestColorName(norm) } : c
      ),
      'custom'
    );
    setHarmony('custom');
  };

  const moveSwatch = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= state.workingPalette.length) return;
    const copy = [...state.workingPalette];
    const [item] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, item);
    setWorkingPalette(copy, harmony);
  };

  /** Removes an unlocked swatch from the working palette. */
  const removeSwatch = (id: string) => {
    if (state.workingPalette.length <= 3) {
      showToast('Palettes require at least 3 colors');
      return;
    }
    const next = state.workingPalette.filter((c) => c.id !== id);
    setSwatchCount(next.length);
    setWorkingPalette(next, 'custom');
  };

  const addSwatch = () => {
    if (state.workingPalette.length >= 8) {
      showToast('Maximum 8 swatches per palette');
      return;
    }
    const hex = randomStudioHex();
    const next = [
      ...state.workingPalette,
      { id: `wp-${Date.now().toString(36)}`, hex, name: getNearestColorName(hex), locked: false },
    ];
    setSwatchCount(next.length);
    setWorkingPalette(next, 'custom');
    setHarmony('custom');
  };

  const handleSavePalette = (e: React.FormEvent) => {
    e.preventDefault();
    const name = saveName.trim() || `${harmony.charAt(0).toUpperCase() + harmony.slice(1)} Studio Set`;
    savePalette({
      name,
      description: `Generated in ${harmony} mode with ${state.workingPalette.length} curated swatches.`,
      harmony,
      category: saveCategory,
      projectId: saveProjectId || undefined,
      colors: state.workingPalette.map(({ id, hex, name: cName }) => ({ id, hex, name: cName })),
      isFavorite: false,
    });
    setSaveName('');
    setShowSaveBar(false);
  };

  return (
    <div className="w-full flex flex-col min-h-[calc(100vh-3.5rem)]">
      {/* Header & Controls — full-bleed */}
      <div className="w-full bg-white border-b border-[#E6DFD3] px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#27152E]">Palette Generator</h1>
          <p className="text-xs sm:text-sm text-[#5C4766] mt-0.5">
            Press <kbd className="px-1.5 py-0.5 text-xs font-mono bg-white border border-[#E6DFD3] rounded">Space</kbd> to generate new harmonies while keeping locked swatches fixed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRandomize}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            Generate
          </button>
          <button
            type="button"
            onClick={() => setShowSaveBar((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#27152E] bg-white border border-[#E6DFD3] hover:border-[#C7B8FF] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Save className="w-4 h-4 text-[#7C5CFA]" />
            Save Palette
          </button>
          <button
            type="button"
            onClick={() => {
              generateTokensFromColors(state.workingPalette);
              setActiveModule('tokens');
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#27152E] bg-white border border-[#E6DFD3] hover:border-[#C7B8FF] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-4 h-4 text-[#7C5CFA]" />
            To Tokens
          </button>
          <button
            type="button"
            onClick={() => {
              setExportSourceId('working');
              setActiveModule('export');
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#27152E] bg-white border border-[#E6DFD3] hover:border-[#C7B8FF] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#7C5CFA]" />
            Export
          </button>
        </div>
      </div>

      {/* Save Palette Bar */}
      {showSaveBar && (
        <form
          onSubmit={handleSavePalette}
          className="w-full px-5 py-4 bg-[#F4F1FF] border-b border-[#D7CBFF] flex flex-wrap items-center gap-3"
        >
          <input
            type="text"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            placeholder="Palette name (e.g., Lavender Atelier)"
            className="flex-1 min-w-[200px] px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
            required
          />
          <select
            value={saveCategory}
            onChange={(e) => setSaveCategory(e.target.value)}
            className="px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
          >
            <option value="Brand">Brand</option>
            <option value="Editorial">Editorial</option>
            <option value="UI System">UI System</option>
            <option value="Packaging">Packaging</option>
            <option value="Illustration">Illustration</option>
          </select>
          <select
            value={saveProjectId}
            onChange={(e) => setSaveProjectId(e.target.value)}
            className="px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
          >
            <option value="">No project</option>
            {state.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg transition-colors cursor-pointer"
          >
            Confirm Save
          </button>
        </form>
      )}

      {/* Harmony Rule & Seed Toolbar — full-bleed */}
      <div className="w-full px-5 py-3.5 bg-[#FAF7F2] border-b border-[#E6DFD3] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* Segmented Harmony Mode */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg">
          {HARMONY_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleRuleChange(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                harmony === opt.id
                  ? 'bg-white text-[#27152E] shadow-xs'
                  : 'text-[#5C4766] hover:text-[#27152E]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Base Seed Color + Swatch Count */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#725D7D]">Base Seed</span>
            <label className="relative flex items-center gap-2 px-2.5 py-1.5 bg-white border border-[#E6DFD3] rounded-lg cursor-pointer">
              <input
                type="color"
                value={normalizeHex(baseHex) ?? '#7C5CFA'}
                onChange={(e) => handleBaseChange(e.target.value.toUpperCase())}
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="text-xs font-mono font-medium text-[#27152E]">{baseHex}</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#725D7D]">Swatches</span>
            <div className="flex items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg">
              {[3, 4, 5, 6, 7].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => handleCountChange(cnt)}
                  className={`w-7 h-7 text-xs font-mono font-medium rounded transition-colors cursor-pointer ${
                    state.workingPalette.length === cnt
                      ? 'bg-white text-[#27152E] shadow-xs'
                      : 'text-[#5C4766] hover:text-[#27152E]'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={addSwatch}
              title="Add custom swatch"
              className="p-2 text-[#5C4766] hover:text-[#7C5CFA] bg-white border border-[#E6DFD3] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Full-Height Swatch Columns — flush edge-to-edge */}
      <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 xl:grid-flow-col xl:auto-cols-fr gap-0 min-h-[460px]">
        {state.workingPalette.map((swatch, index) => {
          const ink = getReadableInk(swatch.hex);
          const rgb = hexToRgb(swatch.hex);
          const hsl = hexToHsl(swatch.hex);
          const starred = isColorFavorite(swatch.hex);
          const showShades = expandedShadesId === swatch.id;
          const ramp = showShades
            ? [...generateTints(swatch.hex, 4).reverse(), ...generateShades(swatch.hex, 4).slice(1)]
            : [];

          return (
            <div
              key={swatch.id}
              className="overflow-hidden border-r border-black/10 last:border-r-0 flex flex-col justify-between transition-transform min-h-[380px]"
              style={{ backgroundColor: swatch.hex, color: ink }}
            >
              {/* Top Column Controls */}
              <div className="p-3 flex items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveSwatch(index, -1)}
                    disabled={index === 0}
                    title="Move left"
                    className="p-1.5 rounded-md hover:bg-black/10 disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSwatch(index, 1)}
                    disabled={index === state.workingPalette.length - 1}
                    title="Move right"
                    className="p-1.5 rounded-md hover:bg-black/10 disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleLock(swatch.id)}
                    title={swatch.locked ? 'Unlock swatch' : 'Lock swatch'}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      swatch.locked ? 'bg-black/20' : 'hover:bg-black/10'
                    }`}
                  >
                    {swatch.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteColor(swatch.hex, swatch.name)}
                    title={starred ? 'Remove from favorites' : 'Star color'}
                    className="p-1.5 rounded-md hover:bg-black/10 cursor-pointer"
                  >
                    <Heart className={`w-3.5 h-3.5 ${starred ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSwatch(swatch.id)}
                    title="Remove swatch"
                    className="p-1.5 rounded-md hover:bg-black/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Optional Shade Picker Drawer inside column */}
              {showShades ? (
                <div className="flex-1 flex flex-col px-3 py-1 gap-1">
                  {ramp.map((shadeHex, sIdx) => {
                    const shadeInk = getReadableInk(shadeHex);
                    return (
                      <button
                        key={`${shadeHex}-${sIdx}`}
                        type="button"
                        onClick={() => {
                          updateSwatchHex(swatch.id, shadeHex);
                          setExpandedShadesId(null);
                        }}
                        className="flex-1 rounded-md px-2.5 flex items-center justify-between text-[11px] font-mono font-medium cursor-pointer border border-black/10"
                        style={{ backgroundColor: shadeHex, color: shadeInk }}
                      >
                        <span>{shadeHex}</span>
                        <span>{shadeHex === swatch.hex ? 'Active' : 'Select'}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center p-4">
                  <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-black/10 hover:bg-black/15 text-xs font-medium transition-colors">
                    Adjust Color
                    <input
                      type="color"
                      value={swatch.hex}
                      onChange={(e) => updateSwatchHex(swatch.id, e.target.value.toUpperCase())}
                      className="sr-only"
                    />
                  </label>
                </div>
              )}

              {/* Bottom Swatch Metadata & Actions */}
              <div className="p-4 space-y-2.5 bg-black/5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(swatch.hex, `${swatch.name} (${swatch.hex})`, swatch.hex)}
                    className="text-lg font-mono font-bold tracking-tight hover:underline cursor-pointer"
                  >
                    {swatch.hex}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(swatch.hex, swatch.hex, swatch.hex)}
                    title="Copy HEX"
                    className="p-1.5 rounded-md hover:bg-black/10 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <p className="text-sm font-semibold truncate">{swatch.name}</p>
                  <p className="text-[11px] font-mono opacity-80 truncate">{formatRgb(rgb)}</p>
                  <p className="text-[11px] font-mono opacity-80 truncate">{formatHsl(hsl)}</p>
                </div>

                <div className="pt-2 border-t border-current/15 flex items-center justify-between text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setExpandedShadesId(showShades ? null : swatch.id)}
                    className="hover:underline cursor-pointer"
                  >
                    {showShades ? 'Close Shades' : 'Shades'}
                  </button>
                  <button
                    type="button"
                    onClick={() => inspectColor(swatch.hex, 'picker')}
                    className="inline-flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Pipette className="w-3 h-3" />
                    Inspect
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
