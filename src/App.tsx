import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BookMarked,
  Contrast,
  Download,
  Home,
  Layers,
  Menu,
  Palette,
  Pipette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { AccessibilityLabView } from './components/AccessibilityLabView';
import { ColorPickerView } from './components/ColorPickerView';
import { ConverterView } from './components/ConverterView';
import { DashboardView } from './components/DashboardView';
import { ExportCenterView } from './components/ExportCenterView';
import { GradientStudioView } from './components/GradientStudioView';
import { HarmonyEngineView } from './components/HarmonyEngineView';
import { LibraryView } from './components/LibraryView';
import { PaletteGeneratorView } from './components/PaletteGeneratorView';
import { TokenStudioView } from './components/TokenStudioView';
import { StudioProvider, useStudio } from './context/StudioContext';
import type { ModuleId } from './types/colorforge';

/** Sidebar navigation group definition. */
interface NavGroup {
  heading: string;
  items: { id: ModuleId; label: string; icon: React.ReactNode }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Overview',
    items: [
      { id: 'dashboard', label: 'Color Dashboard', icon: <Home className="w-4 h-4" /> },
      { id: 'library', label: 'Palette Library', icon: <BookMarked className="w-4 h-4" /> },
    ],
  },
  {
    heading: 'Create & Explore',
    items: [
      { id: 'generator', label: 'Palette Generator', icon: <Palette className="w-4 h-4" /> },
      { id: 'picker', label: 'Color Picker', icon: <Pipette className="w-4 h-4" /> },
      { id: 'gradient', label: 'Gradient Studio', icon: <Layers className="w-4 h-4" /> },
      { id: 'harmony', label: 'Harmony Engine', icon: <Sparkles className="w-4 h-4" /> },
    ],
  },
  {
    heading: 'Systems & Delivery',
    items: [
      { id: 'accessibility', label: 'Accessibility Lab', icon: <Contrast className="w-4 h-4" /> },
      { id: 'tokens', label: 'Design Tokens', icon: <SlidersHorizontal className="w-4 h-4" /> },
      { id: 'converter', label: 'Color Converter', icon: <ArrowLeftRight className="w-4 h-4" /> },
      { id: 'export', label: 'Export Center', icon: <Download className="w-4 h-4" /> },
    ],
  },
];

const MODULE_TITLES: Record<ModuleId, string> = {
  dashboard: 'Color Dashboard',
  generator: 'Palette Generator',
  picker: 'Color Picker',
  gradient: 'Gradient Studio',
  harmony: 'Color Harmony Engine',
  accessibility: 'Accessibility Lab',
  tokens: 'Design Token Studio',
  converter: 'Color Conversion Tools',
  library: 'Palette Library',
  export: 'Export Center',
};

const StudioShell: React.FC = () => {
  const {
    state,
    activeModule,
    setActiveModule,
    toast,
    copyText,
    resetWorkspace,
  } = useStudio();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navigateTo = (id: ModuleId) => {
    setActiveModule(id);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Renders the active ColorForge studio module. */
  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardView />;
      case 'generator':
        return <PaletteGeneratorView />;
      case 'picker':
        return <ColorPickerView />;
      case 'gradient':
        return <GradientStudioView />;
      case 'harmony':
        return <HarmonyEngineView />;
      case 'accessibility':
        return <AccessibilityLabView />;
      case 'tokens':
        return <TokenStudioView />;
      case 'converter':
        return <ConverterView />;
      case 'library':
        return <LibraryView />;
      case 'export':
        return <ExportCenterView />;
    }
  };

  /** Shared sidebar navigation markup for desktop and mobile drawers. */
  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Mark */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#E6DFD3]">
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="8" fill="#27152E" />
            <circle cx="11.5" cy="11.5" r="5" fill="#7C5CFA" />
            <circle cx="17.5" cy="15.5" r="4.5" fill="#F49D6E" fillOpacity="0.92" />
            <circle cx="12.5" cy="18.2" r="3.2" fill="#C7B8FF" />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight text-[#27152E]">
            ColorForge
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 text-[#5C4766] hover:text-[#27152E] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Studio Modules">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading} className="space-y-1">
            <p className="px-3 text-[11px] font-semibold text-[#85728F]">{group.heading}</p>
            {group.items.map((item) => {
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#EAE3FF] text-[#27152E] font-semibold'
                      : 'text-[#5C4766] hover:bg-[#EFEAE0] hover:text-[#27152E]'
                  }`}
                >
                  <span className={active ? 'text-[#7C5CFA]' : 'text-[#85728F]'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Active Studio Swatch Footer */}
      <div className="p-4 border-t border-[#E6DFD3] space-y-3 bg-[#FAF7F2]/60">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigateTo('picker')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer group"
          >
            <span
              className="w-8 h-8 rounded-lg border border-black/15 shrink-0"
              style={{ backgroundColor: state.activeColor }}
            />
            <div className="min-w-0 text-left">
              <p className="text-[11px] text-[#725D7D]">Active Swatch</p>
              <p className="text-xs font-mono font-bold text-[#27152E] group-hover:text-[#7C5CFA] truncate">
                {state.activeColor}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => copyText(state.activeColor, state.activeColor, state.activeColor)}
            className="px-2 py-1 text-[11px] font-medium text-[#5C4766] hover:text-[#27152E] bg-white border border-[#E6DFD3] rounded-md cursor-pointer"
          >
            Copy
          </button>
        </div>

        <button
          type="button"
          onClick={resetWorkspace}
          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-medium text-[#725D7D] hover:text-[#27152E] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset Starter Data
        </button>
      </div>
    </div>
  );

  return (
    <div className="w-full min-h-screen flex bg-[#FAF7F2] text-[#27152E]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 bg-[#F4EFE7] border-r border-[#E6DFD3] sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1D0E23]/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-[#F4EFE7] border-r border-[#E6DFD3] h-full">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 w-full flex flex-col">
        {/* Contextual Top Bar */}
        <header className="h-14 w-full px-4 sm:px-5 bg-white/95 backdrop-blur-xs border-b border-[#E6DFD3] sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-[#27152E] hover:bg-[#EFEAE0] rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className="text-[#725D7D] hover:text-[#27152E] whitespace-nowrap shrink-0 cursor-pointer"
              >
                ColorForge
              </button>
              <span className="text-[#BFB3A2]" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#27152E] truncate">
                {MODULE_TITLES[activeModule]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Working Palette Mini Preview */}
            <div className="hidden md:flex items-center h-7 w-28 rounded-md overflow-hidden border border-black/10">
              {state.workingPalette.slice(0, 6).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => copyText(c.hex, `${c.name} (${c.hex})`, c.hex)}
                  title={`Copy ${c.hex}`}
                  className="flex-1 h-full cursor-pointer"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => navigateTo('export')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#27152E] hover:bg-[#3B2145] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Studio
            </button>
          </div>
        </header>

        {/* Active Module Viewport — full width edge-to-edge, zero left/right gap */}
        <main className="flex-1 w-full max-w-none mx-0 px-0 py-0">
          {renderModule()}
        </main>
      </div>

      {/* Live Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-2.5 bg-[#27152E] text-[#FAF7F2] text-xs font-medium rounded-xl shadow-lg border border-white/10"
        >
          {toast.swatchHex && (
            <span
              className="w-3.5 h-3.5 rounded-sm border border-white/30 shrink-0"
              style={{ backgroundColor: toast.swatchHex }}
            />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
};

/** Root ColorForge application component wrapped in StudioProvider. */
export default function App() {
  return (
    <StudioProvider>
      <StudioShell />
    </StudioProvider>
  );
}
