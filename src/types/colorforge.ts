/** Available workspace module identifiers. */
export type ModuleId =
  | 'dashboard'
  | 'generator'
  | 'picker'
  | 'gradient'
  | 'harmony'
  | 'accessibility'
  | 'tokens'
  | 'converter'
  | 'library'
  | 'export';

/** Color harmony generation rule. */
export type HarmonyRule =
  | 'complementary'
  | 'analogous'
  | 'triadic'
  | 'split-complementary'
  | 'monochromatic'
  | 'tetradic'
  | 'custom';

/** Red, Green, Blue color channels (0-255). */
export interface RGB {
  r: number; // 0-255
  g: number; // 0-255
  b: number; // 0-255
}

/** RGB color with alpha channel (0-1). */
export interface RGBA extends RGB {
  a: number; // 0-1
}

export interface HSL {
  h: number; // 0-360
  s: number; // 0-100
  l: number; // 0-100
}

export interface HSLA extends HSL {
  a: number; // 0-1
}

/** Hue, Saturation, Value color representation. */
export interface HSV {
  h: number; // 0-360
  s: number; // 0-100
  v: number; // 0-100
}

/** Cyan, Magenta, Yellow, Key (Black) print color channels. */
export interface CMYK {
  c: number; // 0-100
  m: number; // 0-100
  y: number; // 0-100
  k: number; // 0-100
}

/** Single color entry within a palette. */
export interface PaletteColor {
  id: string;
  hex: string;
  name: string;
  locked?: boolean;
}

/** Named color palette with harmony metadata. */
export interface Palette {
  id: string;
  name: string;
  description: string;
  harmony: HarmonyRule;
  category: string;
  projectId?: string;
  colors: PaletteColor[];
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GradientStop {
  id: string;
  color: string;
  opacity: number; // 0-1
  position: number; // 0-100
}

export interface SavedGradient {
  id: string;
  name: string;
  type: 'linear' | 'radial';
  angle: number; // 0-360
  radialShape: 'circle' | 'ellipse';
  radialPosition: string; // e.g. 'center', 'top left'
  stops: GradientStop[];
  createdAt: string;
}

/** Semantic category for a design token. */
export type TokenCategory =
  | 'Brand'
  | 'Surface'
  | 'Text'
  | 'Border'
  | 'Accent'
  | 'Semantic';

/** Named design token mapped to a HEX color. */
export interface DesignToken {
  id: string;
  name: string; // e.g. brand-primary
  category: TokenCategory;
  value: string; // hex
  description: string;
  projectId?: string;
}

/** Client or product project grouping palettes and tokens. */
export interface StudioProject {
  id: string;
  name: string;
  client: string;
  summary: string;
  accentHex: string;
  updatedAt: string;
}

/** Starred color saved in the user's favorites. */
export interface FavoriteColor {
  id: string;
  hex: string;
  name: string;
  addedAt: string;
}

export interface ActivityEntry {
  id: string;
  action: string;
  detail: string;
  module: ModuleId;
  colorHex?: string;
  timestamp: string;
}

export interface ColorForgeState {
  activeColor: string;
  activeAlpha: number;
  workingPalette: PaletteColor[];
  workingHarmony: HarmonyRule;
  palettes: Palette[];
  projects: StudioProject[];
  favorites: FavoriteColor[];
  gradients: SavedGradient[];
  tokens: DesignToken[];
  activity: ActivityEntry[];
}
