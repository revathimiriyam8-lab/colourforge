import React, { useMemo, useState } from 'react';
import { Copy, Download, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { TokenCategory } from '../types/colorforge';
import { normalizeHex, slugifyName } from '../utils/colorMath';
import { exportAsCss, exportAsJson, triggerFileDownload } from '../utils/exporters';

/** Supported semantic design token categories. */
const CATEGORIES: TokenCategory[] = ['Brand', 'Surface', 'Text', 'Border', 'Accent', 'Semantic'];

/** Design token manager with live CSS/JSON code preview. */
export const TokenStudioView: React.FC = () => {
  const {
    state,
    addToken,
    updateToken,
    deleteToken,
    generateTokensFromColors,
    copyText,
    showToast,
  } = useStudio();

  const [filterCat, setFilterCat] = useState<'All' | TokenCategory>('All');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<TokenCategory>('Brand');
  const [value, setValue] = useState(state.activeColor);
  const [description, setDescription] = useState('');
  const [previewFormat, setPreviewFormat] = useState<'css' | 'json'>('css');

  const filteredTokens = useMemo(() => {
    if (filterCat === 'All') return state.tokens;
    return state.tokens.filter((t) => t.category === filterCat);
  }, [state.tokens, filterCat]);

  /** Validates and adds a new design token. */
  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = slugifyName(name);
    const norm = normalizeHex(value);
    if (!cleanName || !norm) {
      showToast('Please enter a valid token name and HEX color');
      return;
    }
    addToken({
      name: cleanName,
      category,
      value: norm,
      description: description.trim() || `${category} design token`,
    });
    setName('');
    setDescription('');
  };

  const cssCode = useMemo(
    () => exportAsCss('ColorForge Design Tokens', [], state.tokens),
    [state.tokens]
  );
  const jsonCode = useMemo(
    () => exportAsJson('ColorForge Design Tokens', [], state.tokens),
    [state.tokens]
  );
  const activeCode = previewFormat === 'css' ? cssCode : jsonCode;

  /** Exports the token set as CSS or W3C JSON. */
  const handleDownload = () => {
    if (previewFormat === 'css') {
      triggerFileDownload(cssCode, 'colorforge-tokens.css', 'text/css');
    } else {
      triggerFileDownload(jsonCode, 'colorforge-tokens.json', 'application/json');
    }
    showToast(`Downloaded colorforge-tokens.${previewFormat}`);
  };

  return (
    <div className="w-full">
      <div className="w-full bg-white border-b border-[#E6DFD3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#27152E]">Design Token Studio</h1>
          <p className="text-xs sm:text-sm text-[#5C4766] mt-0.5">
            Define semantic color variables, organize by architecture tier, and export production CSS or W3C JSON tokens.
          </p>
        </div>

        <button
          type="button"
          onClick={() => generateTokensFromColors(state.workingPalette, 'studio')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg transition-colors cursor-pointer shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          Import Active Palette
        </button>
      </div>

      {/* Add Token Form — full-bleed */}
      <form
        onSubmit={handleAdd}
        className="w-full px-5 py-4 bg-[#FAF7F2] border-b border-[#E6DFD3] grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <div className="md:col-span-3 space-y-1">
          <label className="text-xs font-medium text-[#5C4766]">Token Name</label>
          <input
            type="text"
            placeholder="e.g. brand-accent"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
            required
          />
        </div>

        <div className="md:col-span-2 space-y-1">
          <label className="text-xs font-medium text-[#5C4766]">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as TokenCategory)}
            className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2 space-y-1">
          <label className="text-xs font-medium text-[#5C4766]">Color Value</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={normalizeHex(value) ?? '#7C5CFA'}
              onChange={(e) => setValue(e.target.value.toUpperCase())}
              className="w-10 h-9 rounded-md border border-[#E6DFD3] bg-transparent cursor-pointer shrink-0"
            />
            <input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value.toUpperCase())}
              className="w-full px-2.5 py-2 text-xs font-mono bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
            />
          </div>
        </div>

        <div className="md:col-span-3 space-y-1">
          <label className="text-xs font-medium text-[#5C4766]">Description</label>
          <input
            type="text"
            placeholder="Usage notes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
          />
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#27152E] hover:bg-[#3B2145] rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Token
          </button>
        </div>
      </form>

      {/* Main Split: Token Directory + Live Code Export — flush edge-to-edge */}
      <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-px bg-[#E6DFD3] border-b border-[#E6DFD3]">
        {/* Token Table */}
        <div className="xl:col-span-7 bg-white overflow-hidden flex flex-col">
          <div className="p-4 border-b border-[#F0EAE0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4EFE7] rounded-lg">
              {(['All', ...CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCat(cat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    filterCat === cat
                      ? 'bg-white text-[#27152E] shadow-xs'
                      : 'text-[#5C4766] hover:text-[#27152E]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#725D7D] tabular-nums">
              {filteredTokens.length} tokens
            </span>
          </div>

          <div className="divide-y divide-[#F0EAE0] overflow-x-auto">
            {filteredTokens.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#725D7D]">
                No tokens in this category yet. Create one above or import your active palette.
              </p>
            ) : (
              filteredTokens.map((token) => (
                <div
                  key={token.id}
                  className="px-4 py-3 flex flex-wrap sm:flex-nowrap items-center gap-3 hover:bg-[#FAF7F2]/70 transition-colors"
                >
                  <input
                    type="color"
                    value={token.value}
                    onChange={(e) =>
                      updateToken(token.id, { value: e.target.value.toUpperCase() })
                    }
                    className="w-8 h-8 rounded-md border border-black/15 cursor-pointer shrink-0 bg-transparent"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <code className="text-xs font-mono font-semibold text-[#27152E] truncate">
                        --cf-{token.name}
                      </code>
                      <span className="text-[11px] text-[#725D7D]">· {token.category}</span>
                    </div>
                    <p className="text-xs text-[#5C4766] truncate mt-0.5">
                      {token.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        copyText(`var(--cf-${token.name})`, `var(--cf-${token.name})`, token.value)
                      }
                      className="px-2 py-1 text-xs font-mono text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#7C5CFA] rounded cursor-pointer"
                      title="Copy CSS variable reference"
                    >
                      {token.value}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteToken(token.id)}
                      aria-label={`Delete ${token.name}`}
                      className="p-1.5 text-[#937F9E] hover:text-[#C93048] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Live Token Code Preview */}
        <div className="xl:col-span-5 bg-[#FAF7F2] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#F4EFE7] rounded-lg">
              <button
                type="button"
                onClick={() => setPreviewFormat('css')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  previewFormat === 'css'
                    ? 'bg-white text-[#27152E] shadow-xs'
                    : 'text-[#5C4766]'
                }`}
              >
                CSS Variables
              </button>
              <button
                type="button"
                onClick={() => setPreviewFormat('json')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  previewFormat === 'json'
                    ? 'bg-white text-[#27152E] shadow-xs'
                    : 'text-[#5C4766]'
                }`}
              >
                JSON Tokens
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => copyText(activeCode, `${previewFormat.toUpperCase()} tokens`)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#27152E] bg-[#FAF7F2] hover:bg-[#EAE3FF] rounded-lg cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </div>

          <pre className="flex-1 max-h-[520px] p-4 rounded-lg bg-[#27152E] text-[#FAF7F2] text-xs font-mono overflow-auto leading-relaxed">
            {activeCode}
          </pre>
        </div>
      </div>
    </div>
  );
};
