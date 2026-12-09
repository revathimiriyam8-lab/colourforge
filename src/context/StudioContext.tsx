import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { INITIAL_STATE, STORAGE_KEY } from '../data/defaults';
import type {
  ActivityEntry,
  ColorForgeState,
  DesignToken,
  HarmonyRule,
  ModuleId,
  Palette,
  PaletteColor,
  SavedGradient,
  StudioProject,
  TokenCategory,
} from '../types/colorforge';
import { getNearestColorName, normalizeHex } from '../utils/colorMath';

/** Ephemeral toast notification payload. */
interface ToastMessage {
  id: string;
  text: string;
  swatchHex?: string;
}

/** Public API exposed by StudioContext. */
interface StudioContextValue {
  state: ColorForgeState;
  activeModule: ModuleId;
  setActiveModule: (mod: ModuleId) => void;
  selectedGradientId: string | null;
  setSelectedGradientId: (id: string | null) => void;
  exportSourceId: string;
  setExportSourceId: (id: string) => void;
  toast: ToastMessage | null;
  showToast: (text: string, swatchHex?: string) => void;
  copyText: (text: string, label?: string, swatchHex?: string) => void;
  setActiveColor: (hex: string, alpha?: number) => void;
  inspectColor: (hex: string, targetModule?: ModuleId) => void;
  setWorkingPalette: (colors: PaletteColor[], harmony?: HarmonyRule) => void;
  loadPaletteToWorkspace: (palette: Palette, targetModule?: ModuleId) => void;
  savePalette: (palette: Omit<Palette, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Palette;
  updatePalette: (id: string, patch: Partial<Palette>) => void;
  deletePalette: (id: string) => void;
  toggleFavoritePalette: (id: string) => void;
  toggleFavoriteColor: (hex: string, customName?: string) => void;
  isColorFavorite: (hex: string) => boolean;
  saveGradient: (gradient: Omit<SavedGradient, 'id' | 'createdAt'> & { id?: string }) => SavedGradient;
  deleteGradient: (id: string) => void;
  addToken: (token: Omit<DesignToken, 'id'>) => void;
  updateToken: (id: string, patch: Partial<DesignToken>) => void;
  deleteToken: (id: string) => void;
  generateTokensFromColors: (colors: PaletteColor[], prefix?: string) => void;
  addProject: (project: Omit<StudioProject, 'id' | 'updatedAt'>) => StudioProject;
  deleteProject: (id: string) => void;
  importPalettesJson: (rawJson: string) => { imported: number; error?: string };
  logActivity: (action: string, detail: string, module: ModuleId, colorHex?: string) => void;
  resetWorkspace: () => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

/** Generates a unique identifier with a semantic prefix. */
function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadInitialState(): ColorForgeState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<ColorForgeState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      palettes: Array.isArray(parsed.palettes) ? parsed.palettes : INITIAL_STATE.palettes,
      projects: Array.isArray(parsed.projects) ? parsed.projects : INITIAL_STATE.projects,
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : INITIAL_STATE.favorites,
      gradients: Array.isArray(parsed.gradients) ? parsed.gradients : INITIAL_STATE.gradients,
      tokens: Array.isArray(parsed.tokens) ? parsed.tokens : INITIAL_STATE.tokens,
      activity: Array.isArray(parsed.activity) ? parsed.activity : INITIAL_STATE.activity,
      workingPalette:
        Array.isArray(parsed.workingPalette) && parsed.workingPalette.length >= 2
          ? parsed.workingPalette
          : INITIAL_STATE.workingPalette,
    };
  } catch {
    return INITIAL_STATE;
  }
}

/** Provides ColorForge workspace state and persistence to the app. */
export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ColorForgeState>(loadInitialState);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [selectedGradientId, setSelectedGradientId] = useState<string | null>(null);
  const [exportSourceId, setExportSourceId] = useState<string>('working');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues silently
    }
  }, [state]);

  const showToast = useCallback((text: string, swatchHex?: string) => {
    const id = makeId('toast');
    setToast({ id, text, swatchHex });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 2600);
  }, []);

  const copyText = useCallback(
    (text: string, label?: string, swatchHex?: string) => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      } else {
        const area = document.createElement('textarea');
        area.value = text;
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      showToast(label ? `Copied ${label}` : `Copied ${text}`, swatchHex);
    },
    [showToast]
  );

  const logActivity = useCallback(
    (action: string, detail: string, module: ModuleId, colorHex?: string) => {
      const entry: ActivityEntry = {
        id: makeId('act'),
        action,
        detail,
        module,
        colorHex,
        timestamp: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        activity: [entry, ...prev.activity].slice(0, 30),
      }));
    },
    []
  );

  const setActiveColor = useCallback((hex: string, alpha?: number) => {
    const norm = normalizeHex(hex);
    if (!norm) return;
    setState((prev) => ({
      ...prev,
      activeColor: norm,
      activeAlpha: alpha !== undefined ? alpha : prev.activeAlpha,
    }));
  }, []);

  const inspectColor = useCallback(
    (hex: string, targetModule: ModuleId = 'picker') => {
      const norm = normalizeHex(hex);
      if (!norm) return;
      setState((prev) => ({ ...prev, activeColor: norm }));
      setActiveModule(targetModule);
    },
    []
  );

  const setWorkingPalette = useCallback((colors: PaletteColor[], harmony?: HarmonyRule) => {
    setState((prev) => ({
      ...prev,
      workingPalette: colors,
      workingHarmony: harmony ?? prev.workingHarmony,
    }));
  }, []);

  /** Loads a saved palette into the active working palette. */
  const loadPaletteToWorkspace = useCallback(
    (palette: Palette, targetModule: ModuleId = 'generator') => {
      setState((prev) => ({
        ...prev,
        workingPalette: palette.colors.map((c) => ({ ...c, locked: false })),
        workingHarmony: palette.harmony,
        activeColor: palette.colors[0]?.hex ?? prev.activeColor,
      }));
      if (targetModule === 'export') {
        setExportSourceId(palette.id);
      }
      setActiveModule(targetModule);
      showToast(`Loaded "${palette.name}"`, palette.colors[0]?.hex);
    },
    [showToast]
  );

  /** Saves or updates a palette in the library. */
  const savePalette = useCallback(
    (input: Omit<Palette, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Palette => {
      const now = new Date().toISOString();
      const created: Palette = {
        ...input,
        id: input.id ?? makeId('pal'),
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => {
        const exists = prev.palettes.some((p) => p.id === created.id);
        const palettes = exists
          ? prev.palettes.map((p) => (p.id === created.id ? { ...created, createdAt: p.createdAt } : p))
          : [created, ...prev.palettes];
        const entry: ActivityEntry = {
          id: makeId('act'),
          action: exists ? 'Updated palette' : 'Saved palette',
          detail: `${created.name} (${created.colors.length} colors)`,
          module: 'library',
          colorHex: created.colors[0]?.hex,
          timestamp: now,
        };
        return {
          ...prev,
          palettes,
          activity: [entry, ...prev.activity].slice(0, 30),
        };
      });
      showToast(`Saved "${created.name}" to Library`, created.colors[0]?.hex);
      return created;
    },
    [showToast]
  );

  const updatePalette = useCallback((id: string, patch: Partial<Palette>) => {
    setState((prev) => ({
      ...prev,
      palettes: prev.palettes.map((p) =>
        p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
      ),
    }));
  }, []);

  const deletePalette = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.palettes.find((p) => p.id === id);
        return {
          ...prev,
          palettes: prev.palettes.filter((p) => p.id !== id),
          activity: target
            ? [
                {
                  id: makeId('act'),
                  action: 'Removed palette',
                  detail: target.name,
                  module: 'library' as ModuleId,
                  colorHex: target.colors[0]?.hex,
                  timestamp: new Date().toISOString(),
                },
                ...prev.activity,
              ].slice(0, 30)
            : prev.activity,
        };
      });
      showToast('Palette removed');
    },
    [showToast]
  );

  /** Toggles favorite status on a saved palette. */
  const toggleFavoritePalette = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      palettes: prev.palettes.map((p) =>
        p.id === id ? { ...p, isFavorite: !p.isFavorite } : p
      ),
    }));
  }, []);

  /** Checks whether a HEX color is in the favorites list. */
  const isColorFavorite = useCallback(
    (hex: string) => {
      const norm = normalizeHex(hex);
      if (!norm) return false;
      return state.favorites.some((f) => f.hex.toUpperCase() === norm);
    },
    [state.favorites]
  );

  const toggleFavoriteColor = useCallback(
    (hex: string, customName?: string) => {
      const norm = normalizeHex(hex);
      if (!norm) return;
      setState((prev) => {
        const exists = prev.favorites.some((f) => f.hex.toUpperCase() === norm);
        if (exists) {
          return {
            ...prev,
            favorites: prev.favorites.filter((f) => f.hex.toUpperCase() !== norm),
          };
        }
        const name = customName || getNearestColorName(norm);
        const now = new Date().toISOString();
        return {
          ...prev,
          favorites: [{ id: makeId('fav'), hex: norm, name, addedAt: now }, ...prev.favorites],
          activity: [
            {
              id: makeId('act'),
              action: 'Starred color',
              detail: `${name} (${norm})`,
              module: 'picker' as ModuleId,
              colorHex: norm,
              timestamp: now,
            },
            ...prev.activity,
          ].slice(0, 30),
        };
      });
    },
    []
  );

  const saveGradient = useCallback(
    (input: Omit<SavedGradient, 'id' | 'createdAt'> & { id?: string }): SavedGradient => {
      const now = new Date().toISOString();
      const saved: SavedGradient = {
        ...input,
        id: input.id ?? makeId('grad'),
        createdAt: now,
      };
      setState((prev) => {
        const exists = prev.gradients.some((g) => g.id === saved.id);
        const gradients = exists
          ? prev.gradients.map((g) => (g.id === saved.id ? saved : g))
          : [saved, ...prev.gradients];
        return {
          ...prev,
          gradients,
          activity: [
            {
              id: makeId('act'),
              action: exists ? 'Updated gradient' : 'Saved gradient',
              detail: `${saved.name} · ${saved.type} (${saved.stops.length} stops)`,
              module: 'gradient' as ModuleId,
              colorHex: saved.stops[0]?.color,
              timestamp: now,
            },
            ...prev.activity,
          ].slice(0, 30),
        };
      });
      showToast(`Saved gradient "${saved.name}"`, saved.stops[0]?.color);
      return saved;
    },
    [showToast]
  );

  /** Removes a saved gradient by ID. */
  const deleteGradient = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        gradients: prev.gradients.filter((g) => g.id !== id),
      }));
      showToast('Gradient deleted');
    },
    [showToast]
  );

  /** Adds a new design token to the studio system. */
  const addToken = useCallback(
    (token: Omit<DesignToken, 'id'>) => {
      const created: DesignToken = { ...token, id: makeId('tok') };
      setState((prev) => ({
        ...prev,
        tokens: [created, ...prev.tokens],
        activity: [
          {
            id: makeId('act'),
            action: 'Added design token',
            detail: `--cf-${created.name} (${created.value})`,
            module: 'tokens' as ModuleId,
            colorHex: created.value,
            timestamp: new Date().toISOString(),
          },
          ...prev.activity,
        ].slice(0, 30),
      }));
      showToast(`Token "--cf-${created.name}" created`, created.value);
    },
    [showToast]
  );

  const updateToken = useCallback((id: string, patch: Partial<DesignToken>) => {
    setState((prev) => ({
      ...prev,
      tokens: prev.tokens.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const deleteToken = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        tokens: prev.tokens.filter((t) => t.id !== id),
      }));
      showToast('Token removed');
    },
    [showToast]
  );

  const generateTokensFromColors = useCallback(
    (colors: PaletteColor[], prefix = 'palette') => {
      const categories: TokenCategory[] = ['Brand', 'Accent', 'Surface', 'Text', 'Semantic'];
      const newTokens: DesignToken[] = colors.map((c, idx) => ({
        id: makeId('tok'),
        name: `${prefix}-${idx + 1}`,
        category: categories[idx % categories.length],
        value: c.hex,
        description: `Generated from ${c.name}`,
      }));
      setState((prev) => ({
        ...prev,
        tokens: [...newTokens, ...prev.tokens],
        activity: [
          {
            id: makeId('act'),
            action: 'Generated tokens',
            detail: `Created ${newTokens.length} color tokens from active palette`,
            module: 'tokens' as ModuleId,
            colorHex: colors[0]?.hex,
            timestamp: new Date().toISOString(),
          },
          ...prev.activity,
        ].slice(0, 30),
      }));
      showToast(`Added ${newTokens.length} tokens to Token Studio`, colors[0]?.hex);
    },
    [showToast]
  );

  /** Creates a new studio project entry. */
  const addProject = useCallback(
    (project: Omit<StudioProject, 'id' | 'updatedAt'>): StudioProject => {
      const created: StudioProject = {
        ...project,
        id: makeId('proj'),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        projects: [created, ...prev.projects],
        activity: [
          {
            id: makeId('act'),
            action: 'Created project',
            detail: `${created.name} · ${created.client}`,
            module: 'dashboard' as ModuleId,
            colorHex: created.accentHex,
            timestamp: created.updatedAt,
          },
          ...prev.activity,
        ].slice(0, 30),
      }));
      showToast(`Project "${created.name}" created`, created.accentHex);
      return created;
    },
    [showToast]
  );

  /** Deletes a studio project by ID. */
  const deleteProject = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
      }));
      showToast('Project deleted');
    },
    [showToast]
  );

  /** Parses and imports palettes from a JSON payload. */
  const importPalettesJson = useCallback(
    (rawJson: string): { imported: number; error?: string } => {
      try {
        const parsed = JSON.parse(rawJson);
        const candidates = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed.palettes)
          ? parsed.palettes
          : parsed.swatches || parsed.colors
          ? [parsed]
          : [];

        if (candidates.length === 0) {
          return { imported: 0, error: 'No valid palettes found in JSON.' };
        }

        const now = new Date().toISOString();
        const validPalettes: Palette[] = [];

        for (const item of candidates) {
          const rawColors = Array.isArray(item.colors)
            ? item.colors
            : Array.isArray(item.swatches)
            ? item.swatches
            : [];
          const normalizedColors: PaletteColor[] = rawColors
            .map((c: string | { hex?: string; value?: string; name?: string }) => {
              const hexVal = typeof c === 'string' ? c : c.hex || c.value || '';
              const norm = normalizeHex(hexVal);
              if (!norm) return null;
              return {
                id: makeId('col'),
                hex: norm,
                name: (typeof c === 'object' && c.name) || getNearestColorName(norm),
              };
            })
            .filter(Boolean) as PaletteColor[];

          if (normalizedColors.length > 0) {
            validPalettes.push({
              id: makeId('pal'),
              name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : 'Imported Palette',
              description: typeof item.description === 'string' ? item.description : 'Imported from JSON file',
              harmony: 'custom',
              category: typeof item.category === 'string' ? item.category : 'Imported',
              colors: normalizedColors,
              isFavorite: Boolean(item.isFavorite),
              createdAt: now,
              updatedAt: now,
            });
          }
        }

        if (validPalettes.length === 0) {
          return { imported: 0, error: 'Could not find any valid HEX colors in JSON.' };
        }

        setState((prev) => ({
          ...prev,
          palettes: [...validPalettes, ...prev.palettes],
          activity: [
            {
              id: makeId('act'),
              action: 'Imported JSON',
              detail: `Imported ${validPalettes.length} palette${validPalettes.length > 1 ? 's' : ''} into Library`,
              module: 'library' as ModuleId,
              colorHex: validPalettes[0].colors[0]?.hex,
              timestamp: now,
            },
            ...prev.activity,
          ].slice(0, 30),
        }));
        showToast(`Imported ${validPalettes.length} palette${validPalettes.length > 1 ? 's' : ''}`);
        return { imported: validPalettes.length };
      } catch {
        return { imported: 0, error: 'Invalid JSON syntax. Please check your file.' };
      }
    },
    [showToast]
  );

  const resetWorkspace = useCallback(() => {
    setState(INITIAL_STATE);
    showToast('Workspace reset to starter library');
  }, [showToast]);

  return (
    <StudioContext.Provider
      value={{
        state,
        activeModule,
        setActiveModule,
        selectedGradientId,
        setSelectedGradientId,
        exportSourceId,
        setExportSourceId,
        toast,
        showToast,
        copyText,
        setActiveColor,
        inspectColor,
        setWorkingPalette,
        loadPaletteToWorkspace,
        savePalette,
        updatePalette,
        deletePalette,
        toggleFavoritePalette,
        toggleFavoriteColor,
        isColorFavorite,
        saveGradient,
        deleteGradient,
        addToken,
        updateToken,
        deleteToken,
        generateTokensFromColors,
        addProject,
        deleteProject,
        importPalettesJson,
        logActivity,
        resetWorkspace,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
};

/** Hook to access the ColorForge StudioContext. */
export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
