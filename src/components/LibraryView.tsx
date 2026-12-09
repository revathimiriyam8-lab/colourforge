import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  Heart,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { Palette } from '../types/colorforge';
import { getNearestColorName, getReadableInk, randomStudioHex } from '../utils/colorMath';
import { triggerFileDownload } from '../utils/exporters';

/** Searchable, filterable palette library with JSON import/export. */
export const LibraryView: React.FC = () => {
  const {
    state,
    updatePalette,
    deletePalette,
    toggleFavoritePalette,
    loadPaletteToWorkspace,
    copyText,
    importPalettesJson,
    showToast,
  } = useStudio();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    state.palettes.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [state.palettes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.palettes.filter((p) => {
      if (favoritesOnly && !p.isFavorite) return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.colors.some((c) => c.hex.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))
      );
    });
  }, [state.palettes, query, categoryFilter, favoritesOnly]);

  /** Enters inline edit mode for a palette card. */
  const startEdit = (p: Palette) => {
    setEditingId(p.id);
    setEditName(p.name);
    setEditDesc(p.description);
    setEditCategory(p.category);
  };

  const commitEdit = (id: string) => {
    updatePalette(id, {
      name: editName.trim() || 'Untitled Palette',
      description: editDesc.trim(),
      category: editCategory.trim() || 'Brand',
    });
    setEditingId(null);
    showToast('Palette details updated');
  };

  /** Appends a new studio color swatch to a palette. */
  const addColorToPalette = (p: Palette) => {
    if (p.colors.length >= 8) {
      showToast('Maximum 8 swatches per palette');
      return;
    }
    const hex = randomStudioHex();
    updatePalette(p.id, {
      colors: [
        ...p.colors,
        { id: `col-${Date.now().toString(36)}`, hex, name: getNearestColorName(hex) },
      ],
    });
  };

  /** Updates a single swatch HEX inside an existing palette. */
  const updateSwatchInPalette = (p: Palette, colorId: string, newHex: string) => {
    updatePalette(p.id, {
      colors: p.colors.map((c) =>
        c.id === colorId ? { ...c, hex: newHex, name: getNearestColorName(newHex) } : c
      ),
    });
  };

  const removeSwatchFromPalette = (p: Palette, colorId: string) => {
    if (p.colors.length <= 2) {
      showToast('Palettes must keep at least 2 colors');
      return;
    }
    updatePalette(p.id, {
      colors: p.colors.filter((c) => c.id !== colorId),
    });
  };

  /** Downloads the entire palette library as a JSON file. */
  const handleExportLibraryJson = () => {
    const payload = JSON.stringify(
      {
        generator: 'ColorForge',
        exportedAt: new Date().toISOString(),
        palettes: state.palettes,
      },
      null,
      2
    );
    triggerFileDownload(payload, 'colorforge-palette-library.json', 'application/json');
    showToast('Exported palette library JSON');
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const result = importPalettesJson(content);
      if (result.error) {
        setImportError(result.error);
        setShowImportPanel(true);
      } else {
        setImportError('');
        setShowImportPanel(false);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  /** Imports palettes from pasted JSON text. */
  const handlePasteImport = () => {
    const res = importPalettesJson(importText);
    if (res.error) {
      setImportError(res.error);
    } else {
      setImportError('');
      setImportText('');
      setShowImportPanel(false);
    }
  };

  return (
    <div className="w-full">
      <div className="w-full bg-white border-b border-[#E6DFD3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#27152E]">Palette Library</h1>
          <p className="text-xs sm:text-sm text-[#5C4766] mt-0.5">
            Search, filter, edit, star, import, and export your studio palette collections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => setShowImportPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#C7B8FF] rounded-lg cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#7C5CFA]" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={handleExportLibraryJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Library JSON
          </button>
        </div>
      </div>

      {/* Import JSON Drawer — full-bleed */}
      {showImportPanel && (
        <div className="w-full px-5 py-4 bg-[#F4F1FF] border-b border-[#D7CBFF] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#27152E]">Import Palettes from Local JSON</h2>
            <button
              type="button"
              onClick={() => setShowImportPanel(false)}
              className="p-1 text-[#725D7D] hover:text-[#27152E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 text-xs font-semibold text-[#5132C7] bg-[#F4F1FF] border border-[#C7B8FF] hover:bg-[#EAE3FF] rounded-lg cursor-pointer"
            >
              Choose .json File
            </button>
            <span className="text-xs text-[#725D7D]">
              or paste palette JSON below (supports ColorForge exports or arrays of HEX colors)
            </span>
          </div>
          <textarea
            rows={4}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder='{"name": "Autumn Studio", "colors": ["#27152E", "#7C5CFA", "#F49D6E", "#FAF7F2"]}'
            className="w-full p-3 text-xs font-mono bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
          />
          {importError && <p className="text-xs text-[#C93048]">{importError}</p>}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handlePasteImport}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg cursor-pointer"
            >
              Import Pasted JSON
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter Bar — full-bleed */}
      <div className="w-full px-5 py-3.5 bg-[#FAF7F2] border-b border-[#E6DFD3] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#85728F] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by palette name, HEX code, or pigment..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-white text-[#27152E] shadow-xs'
                    : 'text-[#5C4766] hover:text-[#27152E]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setFavoritesOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              favoritesOnly
                ? 'bg-[#F4F1FF] border-[#C7B8FF] text-[#5132C7]'
                : 'bg-white border-[#E6DFD3] text-[#5C4766]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
            Favorites Only
          </button>
        </div>
      </div>

      {/* Palette Collection Grid — flush edge-to-edge */}
      {filtered.length === 0 ? (
        <div className="w-full p-12 bg-white border-b border-[#E6DFD3] text-center space-y-2">
          <p className="text-base font-semibold text-[#27152E]">No matching palettes found</p>
          <p className="text-xs text-[#725D7D]">
            Try clearing your search filter or generate a new palette to save here.
          </p>
        </div>
      ) : (
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-px bg-[#E6DFD3] border-b border-[#E6DFD3]">
          {filtered.map((palette) => {
            const isEditing = editingId === palette.id;
            return (
              <article
                key={palette.id}
                className="bg-white overflow-hidden flex flex-col"
              >
                {/* Interactive Color Strip */}
                <div className="flex h-28 w-full">
                  {palette.colors.map((swatch) => {
                    const ink = getReadableInk(swatch.hex);
                    return (
                      <div
                        key={swatch.id}
                        className="flex-1 h-full relative group transition-all hover:flex-[1.5]"
                        style={{ backgroundColor: swatch.hex }}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            copyText(swatch.hex, `${swatch.name} (${swatch.hex})`, swatch.hex)
                          }
                          className="w-full h-full flex flex-col justify-end p-2 text-left cursor-pointer"
                          title={`Copy ${swatch.hex}`}
                        >
                          <span
                            className="text-[11px] font-mono font-semibold opacity-0 group-hover:opacity-100 transition-opacity truncate"
                            style={{ color: ink }}
                          >
                            {swatch.hex}
                          </span>
                        </button>

                        {isEditing && (
                          <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                            <input
                              type="color"
                              value={swatch.hex}
                              onChange={(e) =>
                                updateSwatchInPalette(
                                  palette,
                                  swatch.id,
                                  e.target.value.toUpperCase()
                                )
                              }
                              className="w-5 h-5 rounded border border-white cursor-pointer"
                            />
                            <button
                              type="button"
                              onClick={() => removeSwatchFromPalette(palette, swatch.id)}
                              className="w-5 h-5 rounded bg-black/50 text-white flex items-center justify-center cursor-pointer"
                              title="Remove swatch"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="px-2.5 py-1.5 text-sm font-semibold bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg"
                        />
                        <input
                          type="text"
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value)}
                          className="px-2.5 py-1.5 text-xs bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg"
                        />
                      </div>
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg"
                      />
                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => addColorToPalette(palette)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C5CFA] hover:text-[#5132C7] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Swatch
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-2.5 py-1 text-xs text-[#5C4766] hover:text-[#27152E] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => commitEdit(palette.id)}
                            className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-[#7C5CFA] rounded-md cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Done
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-[#27152E] truncate">
                            {palette.name}
                          </h3>
                          <p className="text-xs text-[#725D7D] mt-0.5">
                            {palette.category} · {palette.harmony} · {palette.colors.length} colors
                          </p>
                          {palette.description && (
                            <p className="text-xs text-[#5C4766] mt-1.5 line-clamp-2">
                              {palette.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleFavoritePalette(palette.id)}
                            title="Toggle favorite"
                            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                              palette.isFavorite
                                ? 'text-[#C93048]'
                                : 'text-[#937F9E] hover:text-[#27152E]'
                            }`}
                          >
                            <Heart
                              className={`w-4 h-4 ${palette.isFavorite ? 'fill-current' : ''}`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(palette)}
                            title="Edit palette"
                            className="p-1.5 text-[#725D7D] hover:text-[#7C5CFA] rounded-md cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePalette(palette.id)}
                            title="Delete palette"
                            className="p-1.5 text-[#937F9E] hover:text-[#C93048] rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#F0EAE0] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {palette.colors.map((c) => (
                            <button
                              key={`chip-${c.id}`}
                              type="button"
                              onClick={() => copyText(c.hex, `${c.name} (${c.hex})`, c.hex)}
                              className="text-[11px] font-mono text-[#5C4766] hover:text-[#27152E] cursor-pointer"
                            >
                              {c.hex}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => loadPaletteToWorkspace(palette, 'generator')}
                            className="px-2.5 py-1 text-xs font-semibold text-[#27152E] bg-[#FAF7F2] hover:bg-[#EAE3FF] hover:text-[#5132C7] rounded-md transition-colors cursor-pointer"
                          >
                            Generator
                          </button>
                          <button
                            type="button"
                            onClick={() => loadPaletteToWorkspace(palette, 'export')}
                            className="px-2.5 py-1 text-xs font-semibold text-[#7C5CFA] hover:text-[#5132C7] cursor-pointer"
                          >
                            Export
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
