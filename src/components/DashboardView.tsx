import React, { useState } from 'react';
import {
  ArrowUpRight,
  Copy,
  FolderPlus,
  Heart,
  Layers,
  Palette as PaletteIcon,
  Pipette,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { buildGradientCss, getReadableInk } from '../utils/colorMath';

/** Formats an ISO timestamp into a concise relative time label. */
function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.round(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}

/** Studio overview dashboard with metrics, palettes, gradients, and projects. */
export const DashboardView: React.FC = () => {
  const {
    state,
    setActiveModule,
    setSelectedGradientId,
    loadPaletteToWorkspace,
    inspectColor,
    copyText,
    toggleFavoriteColor,
    addProject,
    deleteProject,
  } = useStudio();

  const [showProjectForm, setShowProjectForm] = useState(false);
  const [projName, setProjName] = useState('');
  const [projClient, setProjClient] = useState('');
  const [projSummary, setProjSummary] = useState('');
  const [projAccent, setProjAccent] = useState('#7C5CFA');

  /** Handles new studio project form submission. */
  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    addProject({
      name: projName.trim(),
      client: projClient.trim() || 'Internal Studio',
      summary: projSummary.trim() || 'Color system and palette workspace.',
      accentHex: projAccent,
    });
    setProjName('');
    setProjClient('');
    setProjSummary('');
    setShowProjectForm(false);
  };

  return (
    <div className="w-full">
      {/* Studio Welcome & Interactive Strip — full-bleed edge-to-edge */}
      <section className="w-full bg-white px-5 py-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#E6DFD3]">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#725D7D]">
            Color System Workspace · Local Storage Synced
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#27152E]">
            Studio Color Dashboard
          </h1>
          <p className="text-sm text-[#5C4766] leading-relaxed">
            Inspect active palettes, orchestrate color projects, fine-tune multi-stop gradients,
            and verify accessible tokens from one unified creative bench.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveModule('generator')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PaletteIcon className="w-4 h-4" />
            New Palette
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('gradient')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#C7B8FF] hover:bg-[#F4F1FF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-4 h-4 text-[#7C5CFA]" />
            Gradient Studio
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('harmony')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#27152E] bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#C7B8FF] hover:bg-[#F4F1FF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#7C5CFA]" />
            Color Wheel
          </button>
        </div>
      </section>

      {/* Studio Metrics Strip — flush edge-to-edge */}
      <section className="w-full grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#E6DFD3] border-b border-[#E6DFD3]">
        {[
          {
            label: 'Saved Palettes',
            value: state.palettes.length,
            detail: `${state.palettes.filter((p) => p.isFavorite).length} starred`,
            target: 'library' as const,
          },
          {
            label: 'Favorite Colors',
            value: state.favorites.length,
            detail: 'Click any swatch to inspect',
            target: 'picker' as const,
          },
          {
            label: 'Saved Gradients',
            value: state.gradients.length,
            detail: 'Linear & radial mixes',
            target: 'gradient' as const,
          },
          {
            label: 'Design Tokens',
            value: state.tokens.length,
            detail: 'Ready for CSS & JSON export',
            target: 'tokens' as const,
          },
        ].map((metric) => (
          <button
            key={metric.label}
            type="button"
            onClick={() => setActiveModule(metric.target)}
            className="text-left p-5 bg-white hover:bg-[#FAF7F2] transition-colors group cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#725D7D]">{metric.label}</span>
              <ArrowUpRight className="w-4 h-4 text-[#937F9E] group-hover:text-[#7C5CFA] transition-colors" />
            </div>
            <p className="mt-2 text-3xl font-bold font-display text-[#27152E] tabular-nums">
              {metric.value}
            </p>
            <p className="mt-1 text-xs text-[#725D7D]">{metric.detail}</p>
          </button>
        ))}
      </section>

      {/* Main 2-column Dashboard Grid — flush edge-to-edge */}
      <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-px bg-[#E6DFD3]">
        {/* Left Column: Recent Palettes + Recently Used Gradients */}
        <div className="xl:col-span-8 bg-[#FAF7F2] p-5 space-y-8">
          {/* Curated and recent palette cards */}
          {/* Recent Palettes */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#27152E]">Recent Palettes</h2>
                <p className="text-xs text-[#725D7D] mt-0.5">
                  Click any swatch to copy HEX or open the full set in the Generator
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('library')}
                className="text-xs font-semibold text-[#7C5CFA] hover:text-[#5132C7] whitespace-nowrap cursor-pointer"
              >
                Open Library
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.palettes.slice(0, 4).map((palette) => (
                <div
                  key={palette.id}
                  className="bg-white border border-[#E6DFD3] rounded-xl overflow-hidden flex flex-col"
                >
                  {/* Interactive Color Surface Bar */}
                  <div className="flex h-24 w-full">
                    {palette.colors.map((c) => {
                      const ink = getReadableInk(c.hex);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => copyText(c.hex, `${c.name} (${c.hex})`, c.hex)}
                          title={`Copy ${c.name} ${c.hex}`}
                          className="flex-1 h-full relative group transition-all hover:flex-[1.5] focus-visible:outline-none cursor-pointer"
                          style={{ backgroundColor: c.hex }}
                        >
                          <span
                            className="absolute inset-x-1 bottom-2 text-[10px] font-mono font-semibold opacity-0 group-hover:opacity-100 transition-opacity truncate text-center"
                            style={{ color: ink }}
                          >
                            {c.hex}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#27152E] truncate">
                        {palette.name}
                      </h3>
                      <p className="text-xs text-[#725D7D] mt-0.5 truncate">
                        {palette.category} · {palette.colors.length} colors · {palette.harmony}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadPaletteToWorkspace(palette, 'generator')}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#27152E] bg-[#FAF7F2] hover:bg-[#EAE3FF] hover:text-[#5132C7] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => loadPaletteToWorkspace(palette, 'export')}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#5C4766] hover:text-[#27152E] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Export
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Saved gradient previews */}
          {/* Recently Used Gradients */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#27152E]">Recently Used Gradients</h2>
                <p className="text-xs text-[#725D7D] mt-0.5">
                  Multi-stop linear and radial surfaces ready for CSS export
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('gradient')}
                className="text-xs font-semibold text-[#7C5CFA] hover:text-[#5132C7] whitespace-nowrap cursor-pointer"
              >
                Open Studio
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {state.gradients.slice(0, 4).map((grad) => {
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
                    className="bg-white border border-[#E6DFD3] rounded-xl overflow-hidden"
                  >
                    <div
                      className="h-24 w-full cursor-pointer transition-transform"
                      style={{ background: css }}
                      onClick={() => {
                        setSelectedGradientId(grad.id);
                        setActiveModule('gradient');
                      }}
                    />
                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#27152E] truncate">
                          {grad.name}
                        </h3>
                        <p className="text-xs text-[#725D7D] capitalize tabular-nums">
                          {grad.type} · {grad.type === 'linear' ? `${grad.angle}°` : grad.radialShape}{' '}
                          · {grad.stops.length} stops
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(`background: ${css};`, `${grad.name} CSS`, grad.stops[0]?.color)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#27152E] bg-[#FAF7F2] hover:bg-[#EAE3FF] rounded-md transition-colors cursor-pointer shrink-0"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        CSS
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Saved Projects */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#27152E]">Saved Projects</h2>
                <p className="text-xs text-[#725D7D] mt-0.5">
                  Organize brand color systems, palettes, and tokens by client or product
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowProjectForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#7C5CFA] bg-[#F4F1FF] hover:bg-[#EAE3FF] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                {showProjectForm ? 'Close Form' : 'New Project'}
              </button>
            </div>

            {showProjectForm && (
              <form
                onSubmit={handleCreateProject}
                className="p-4 bg-white border border-[#D7CBFF] rounded-xl space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Project name"
                    value={projName}
                    onChange={(e) => setProjName(e.target.value)}
                    className="px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Client or brand"
                    value={projClient}
                    onChange={(e) => setProjClient(e.target.value)}
                    className="px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={projAccent}
                      onChange={(e) => setProjAccent(e.target.value.toUpperCase())}
                      className="w-10 h-9 rounded-md border border-[#E6DFD3] bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={projAccent}
                      onChange={(e) => setProjAccent(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs font-mono bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
                    />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    placeholder="Short color system description..."
                    value={projSummary}
                    onChange={(e) => setProjSummary(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E6DFD3] rounded-lg focus:outline-none focus:border-[#7C5CFA]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#7C5CFA] hover:bg-[#6644E8] rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Create Project
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {state.projects.map((project) => {
                const linkedPalettes = state.palettes.filter(
                  (p) => p.projectId === project.id
                ).length;
                const linkedTokens = state.tokens.filter(
                  (t) => t.projectId === project.id
                ).length;

                return (
                  <div
                    key={project.id}
                    className="p-4 bg-white border border-[#E6DFD3] rounded-xl flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-4 h-4 rounded-md shrink-0 border border-black/10"
                            style={{ backgroundColor: project.accentHex }}
                          />
                          <h3 className="text-sm font-semibold text-[#27152E] truncate">
                            {project.name}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteProject(project.id)}
                          aria-label={`Delete ${project.name}`}
                          className="p-1 text-[#937F9E] hover:text-[#C93048] rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-[#725D7D]">
                        {project.client} · Updated {formatRelativeTime(project.updatedAt)}
                      </p>
                      <p className="text-xs text-[#5C4766] leading-relaxed line-clamp-2">
                        {project.summary}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#F0EAE0] flex items-center justify-between text-xs text-[#725D7D] tabular-nums">
                      <span>
                        {linkedPalettes} palettes · {linkedTokens} tokens
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveModule('library')}
                        className="font-semibold text-[#7C5CFA] hover:text-[#5132C7] cursor-pointer"
                      >
                        Browse
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Favorite Colors + Design Activity */}
        <div className="xl:col-span-4 bg-white divide-y divide-[#E6DFD3]">
          {/* Quick-copy favorite color swatches */}
          {/* Favorite Colors */}
          <section className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#27152E]">Favorite Colors</h2>
              <button
                type="button"
                onClick={() => setActiveModule('picker')}
                className="text-xs font-semibold text-[#7C5CFA] hover:text-[#5132C7] cursor-pointer"
              >
                Pick Color
              </button>
            </div>

            {state.favorites.length === 0 ? (
              <p className="text-xs text-[#725D7D] py-4">
                No favorite swatches yet. Star any color in the Picker or Palette Generator.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {state.favorites.map((fav) => (
                  <div
                    key={fav.id}
                    className="group border border-[#E6DFD3] rounded-lg overflow-hidden bg-[#FAF7F2]"
                  >
                    <button
                      type="button"
                      onClick={() => copyText(fav.hex, `${fav.name} (${fav.hex})`, fav.hex)}
                      className="w-full h-14 flex items-end justify-between p-2 cursor-pointer"
                      style={{ backgroundColor: fav.hex }}
                      title={`Copy ${fav.hex}`}
                    >
                      <span
                        className="text-[11px] font-mono font-semibold"
                        style={{ color: getReadableInk(fav.hex) }}
                      >
                        {fav.hex}
                      </span>
                    </button>
                    <div className="px-2.5 py-2 flex items-center justify-between gap-1">
                      <span className="text-xs font-medium text-[#27152E] truncate">
                        {fav.name}
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => inspectColor(fav.hex, 'picker')}
                          title="Inspect in Color Picker"
                          className="p-1 text-[#725D7D] hover:text-[#7C5CFA] cursor-pointer"
                        >
                          <Pipette className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFavoriteColor(fav.hex)}
                          title="Remove from favorites"
                          className="p-1 text-[#C93048] hover:opacity-75 cursor-pointer"
                        >
                          <Heart className="w-3.5 h-3.5 fill-current" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Design Activity */}
          <section className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#27152E]">Design Activity</h2>
              <span className="text-xs text-[#725D7D] tabular-nums">
                {state.activity.length} events
              </span>
            </div>

            <div className="divide-y divide-[#F0EAE0]">
              {state.activity.slice(0, 8).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setActiveModule(entry.module)}
                  className="w-full py-3 first:pt-0 last:pb-0 flex items-start gap-3 text-left hover:opacity-80 transition-opacity cursor-pointer"
                >
                  <span
                    className="mt-1 w-3.5 h-3.5 rounded-sm shrink-0 border border-black/10"
                    style={{ backgroundColor: entry.colorHex || '#7C5CFA' }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-[#27152E] truncate">
                        {entry.action}
                      </span>
                      <span className="text-[11px] text-[#85728F] tabular-nums shrink-0">
                        {formatRelativeTime(entry.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C4766] mt-0.5 truncate">{entry.detail}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
