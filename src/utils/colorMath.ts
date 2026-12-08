import type { CMYK, HarmonyRule, HSL, HSV, RGB, RGBA } from '../types/colorforge';

/** Clamps a numeric value between min and max. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Wraps a hue angle into the [0, 360) range. */
export function wrapHue(h: number): number {
  const mod = h % 360;
  return mod < 0 ? mod + 360 : mod;
}

/** Normalizes 3- or 6-digit HEX strings to uppercase #RRGGBB. */
export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = cleaned[0] + cleaned[0];
    const g = cleaned[1] + cleaned[1];
    const b = cleaned[2] + cleaned[2];
    return `#${(r + g + b).toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{8}$/.test(cleaned)) {
    return `#${cleaned.slice(0, 6).toUpperCase()}`;
  }
  return null;
}

/** Converts a HEX color string to RGB channels. */
export function hexToRgb(hex: string): RGB {
  const norm = normalizeHex(hex) ?? '#7C5CFA';
  const clean = norm.slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const toByte = (n: number) =>
    clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

/** Formats a HEX color with an alpha value as RGBA CSS. */
export function hexWithAlpha(hex: string, alpha: number): string {
  const base = normalizeHex(hex) ?? '#7C5CFA';
  const aByte = clamp(Math.round(alpha * 255), 0, 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
  return `${base}${aByte}`;
}

/** Converts RGB channels to HSL. */
export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    switch (max) {
      case rn:
        h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) * 60;
        break;
      case gn:
        h = ((bn - rn) / delta + 2) * 60;
        break;
      case bn:
        h = ((rn - gn) / delta + 4) * 60;
        break;
    }
  }

  return {
    h: Math.round(wrapHue(h)),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

/** Converts HSL values to RGB channels. */
export function hslToRgb({ h, s, l }: HSL): RGB {
  const hn = wrapHue(h) / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

  if (sn === 0) {
    const gray = Math.round(ln * 255);
    return { r: gray, g: gray, b: gray };
  }

  const hue2rgb = (p: number, q: number, t: number): number => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;

  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

/** Converts RGB channels to HSV. */
export function rgbToHsv({ r, g, b }: RGB): HSV {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    switch (max) {
      case rn:
        h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) * 60;
        break;
      case gn:
        h = ((bn - rn) / delta + 2) * 60;
        break;
      case bn:
        h = ((rn - gn) / delta + 4) * 60;
        break;
    }
  }

  const s = max === 0 ? 0 : delta / max;
  const v = max;

  return {
    h: Math.round(wrapHue(h)),
    s: Math.round(s * 100),
    v: Math.round(v * 100),
  };
}

export function hsvToRgb({ h, s, v }: HSV): RGB {
  const hn = wrapHue(h);
  const sn = clamp(s, 0, 100) / 100;
  const vn = clamp(v, 0, 100) / 100;

  const c = vn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = vn - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hn < 60) {
    [r1, g1, b1] = [c, x, 0];
  } else if (hn < 120) {
    [r1, g1, b1] = [x, c, 0];
  } else if (hn < 180) {
    [r1, g1, b1] = [0, c, x];
  } else if (hn < 240) {
    [r1, g1, b1] = [0, x, c];
  } else if (hn < 300) {
    [r1, g1, b1] = [x, 0, c];
  } else {
    [r1, g1, b1] = [c, 0, x];
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

/** Converts RGB channels to CMYK percentages. */
export function rgbToCmyk({ r, g, b }: RGB): CMYK {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;

  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }

  const c = (1 - rn - k) / (1 - k);
  const m = (1 - gn - k) / (1 - k);
  const y = (1 - bn - k) / (1 - k);

  return {
    c: Math.round(c * 100),
    m: Math.round(m * 100),
    y: Math.round(y * 100),
    k: Math.round(k * 100),
  };
}

/** Converts CMYK percentages to RGB channels. */
export function cmykToRgb({ c, m, y, k }: CMYK): RGB {
  const cn = clamp(c, 0, 100) / 100;
  const mn = clamp(m, 0, 100) / 100;
  const yn = clamp(y, 0, 100) / 100;
  const kn = clamp(k, 0, 100) / 100;

  return {
    r: Math.round(255 * (1 - cn) * (1 - kn)),
    g: Math.round(255 * (1 - mn) * (1 - kn)),
    b: Math.round(255 * (1 - yn) * (1 - kn)),
  };
}

/** Converts a HEX color string to HSL. */
export function hexToHsl(hex: string): HSL {
  return rgbToHsl(hexToRgb(hex));
}

/** Converts HSL values to a HEX color string. */
export function hslToHex(hsl: HSL): string {
  return rgbToHex(hslToRgb(hsl));
}

export function hexToHsv(hex: string): HSV {
  return rgbToHsv(hexToRgb(hex));
}

/** Converts HSV values to a HEX color string. */
export function hsvToHex(hsv: HSV): string {
  return rgbToHex(hsvToRgb(hsv));
}

/** Converts a HEX color string to CMYK percentages. */
export function hexToCmyk(hex: string): CMYK {
  return rgbToCmyk(hexToRgb(hex));
}

/** Converts CMYK percentages to a HEX color string. */
export function cmykToHex(cmyk: CMYK): string {
  return rgbToHex(cmykToRgb(cmyk));
}

/** Formats an RGB object as a CSS rgb() string. */
export function formatRgb(rgb: RGB): string {
  return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
}

export function formatRgba(rgba: RGBA): string {
  const a = Number(clamp(rgba.a, 0, 1).toFixed(2));
  return `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${a})`;
}

export function formatHsl(hsl: HSL): string {
  return `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
}

/** Formats HSL and alpha as a CSS hsla() string. */
export function formatHsla(hsl: HSL, alpha: number): string {
  const a = Number(clamp(alpha, 0, 1).toFixed(2));
  return `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${a})`;
}

/** Formats HSV values as a human-readable string. */
export function formatHsv(hsv: HSV): string {
  return `hsv(${hsv.h}°, ${hsv.s}%, ${hsv.v}%)`;
}

/** Formats CMYK values as a human-readable string. */
export function formatCmyk(cmyk: CMYK): string {
  return `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;
}

/**
 * Parses HEX, rgb(), rgba(), hsl(), hsla(), hsv(), or cmyk() strings into hex + alpha.
 */
/** Parses HEX, RGB/RGBA, or HSL/HSLA strings into HEX and alpha. */
export function parseAnyColor(input: string): { hex: string; alpha: number } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // HEX with optional 8-digit alpha
  const hexMatch = trimmed.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);
  if (hexMatch) {
    const raw = hexMatch[1];
    if (raw.length === 8) {
      const hex = `#${raw.slice(0, 6).toUpperCase()}`;
      const alpha = Number((parseInt(raw.slice(6, 8), 16) / 255).toFixed(2));
      return { hex, alpha };
    }
    const norm = normalizeHex(raw);
    return norm ? { hex: norm, alpha: 1 } : null;
  }

  // RGB / RGBA
  const rgbMatch = trimmed.match(
    /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i
  );
  if (rgbMatch) {
    const r = clamp(Number(rgbMatch[1]), 0, 255);
    const g = clamp(Number(rgbMatch[2]), 0, 255);
    const b = clamp(Number(rgbMatch[3]), 0, 255);
    let alpha = 1;
    if (rgbMatch[4] !== undefined) {
      alpha = rgbMatch[4].endsWith('%')
        ? clamp(parseFloat(rgbMatch[4]) / 100, 0, 1)
        : clamp(parseFloat(rgbMatch[4]), 0, 1);
    }
    return { hex: rgbToHex({ r, g, b }), alpha: Number(alpha.toFixed(2)) };
  }

  // HSL / HSLA
  const hslMatch = trimmed.match(
    /^hsla?\(\s*([-\d.]+)(?:deg|°)?\s*[,\s]\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i
  );
  if (hslMatch) {
    const h = wrapHue(Number(hslMatch[1]));
    const s = clamp(Number(hslMatch[2]), 0, 100);
    const l = clamp(Number(hslMatch[3]), 0, 100);
    let alpha = 1;
    if (hslMatch[4] !== undefined) {
      alpha = hslMatch[4].endsWith('%')
        ? clamp(parseFloat(hslMatch[4]) / 100, 0, 1)
        : clamp(parseFloat(hslMatch[4]), 0, 1);
    }
    return { hex: hslToHex({ h, s, l }), alpha: Number(alpha.toFixed(2)) };
  }

  // HSV / HSB
  const hsvMatch = trimmed.match(
    /^hs[vb]\(\s*([-\d.]+)(?:deg|°)?\s*[,\s]\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?\s*\)$/i
  );
  if (hsvMatch) {
    const h = wrapHue(Number(hsvMatch[1]));
    const s = clamp(Number(hsvMatch[2]), 0, 100);
    const v = clamp(Number(hsvMatch[3]), 0, 100);
    return { hex: hsvToHex({ h, s, v }), alpha: 1 };
  }

  // CMYK
  const cmykMatch = trimmed.match(
    /^cmyk\(\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?\s*\)$/i
  );
  if (cmykMatch) {
    const c = clamp(Number(cmykMatch[1]), 0, 100);
    const m = clamp(Number(cmykMatch[2]), 0, 100);
    const y = clamp(Number(cmykMatch[3]), 0, 100);
    const k = clamp(Number(cmykMatch[4]), 0, 100);
    return { hex: cmykToHex({ c, m, y, k }), alpha: 1 };
  }

  return null;
}

/**
 * Exact WCAG 2.1 Relative Luminance
 */
export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const linearize = (channel: number): number => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

/**
 * Exact WCAG 2.1 Contrast Ratio (1.0 to 21.0)
 */
/** Computes WCAG 2.1 contrast ratio between two HEX colors. */
export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** WCAG 2.1 compliance evaluation result. */
export interface WcagResult {
  ratio: number;
  aaNormal: boolean; // >= 4.5
  aaLarge: boolean; // >= 3.0
  aaaNormal: boolean; // >= 7.0
  aaaLarge: boolean; // >= 4.5
  uiComponent: boolean; // >= 3.0
  grade: 'AAA' | 'AA' | 'AA Large' | 'Fail';
}

/** Evaluates foreground/background contrast against WCAG AA and AAA. */
export function evaluateWcag(fg: string, bg: string): WcagResult {
  const ratio = getContrastRatio(fg, bg);
  const aaNormal = ratio >= 4.5;
  const aaLarge = ratio >= 3.0;
  const aaaNormal = ratio >= 7.0;
  const aaaLarge = ratio >= 4.5;
  const uiComponent = ratio >= 3.0;

  let grade: WcagResult['grade'] = 'Fail';
  if (aaaNormal) grade = 'AAA';
  else if (aaNormal) grade = 'AA';
  else if (aaLarge) grade = 'AA Large';

  return { ratio, aaNormal, aaLarge, aaaNormal, aaaLarge, uiComponent, grade };
}

/**
 * Returns optimal high-contrast text ink (#27152E or #FFFFFF) for a given swatch background.
 */
/** Selects dark or light ink for optimal readability on bgHex. */
export function getReadableInk(bgHex: string): string {
  const darkPlum = '#27152E';
  const white = '#FFFFFF';
  return getContrastRatio(bgHex, darkPlum) >= getContrastRatio(bgHex, white)
    ? darkPlum
    : white;
}

/**
 * Suggests the closest foreground color (preserving hue/saturation) that reaches targetRatio against bgHex.
 */
export function suggestAccessibleColor(
  fgHex: string,
  bgHex: string,
  targetRatio = 4.5
): string {
  if (getContrastRatio(fgHex, bgHex) >= targetRatio) return fgHex;
  const hsl = hexToHsl(fgHex);
  const bgLum = getRelativeLuminance(bgHex);
  // Try moving lightness away from background luminance
  const direction = bgLum > 0.5 ? -1 : 1;

  for (let step = 1; step <= 100; step++) {
    const candidateL = clamp(hsl.l + direction * step, 0, 100);
    const candidateHex = hslToHex({ h: hsl.h, s: hsl.s, l: candidateL });
    if (getContrastRatio(candidateHex, bgHex) >= targetRatio) {
      return candidateHex;
    }
  }
  // Fallback opposite direction
  for (let step = 1; step <= 100; step++) {
    const candidateL = clamp(hsl.l - direction * step, 0, 100);
    const candidateHex = hslToHex({ h: hsl.h, s: hsl.s, l: candidateL });
    if (getContrastRatio(candidateHex, bgHex) >= targetRatio) {
      return candidateHex;
    }
  }
  return bgLum > 0.5 ? '#1D0E23' : '#FFFFFF';
}

/** Linearly interpolates between two HEX colors. */
export function mixColors(hex1: string, hex2: string, weight = 0.5): string {
  const c1 = hexToRgb(hex1);
  const c2 = hexToRgb(hex2);
  const w = clamp(weight, 0, 1);
  return rgbToHex({
    r: c1.r * (1 - w) + c2.r * w,
    g: c1.g * (1 - w) + c2.g * w,
    b: c1.b * (1 - w) + c2.b * w,
  });
}

/** Generates a ramp of lighter tints toward white. */
export function generateTints(hex: string, count = 7): string[] {
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    const weight = count === 1 ? 0 : (i / (count - 1)) * 0.88;
    result.push(mixColors(hex, '#FFFFFF', weight));
  }
  return result;
}

/** Generates a ramp of darker shades toward black. */
export function generateShades(hex: string, count = 7): string[] {
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    const weight = count === 1 ? 0 : (i / (count - 1)) * 0.85;
    result.push(mixColors(hex, '#000000', weight));
  }
  return result;
}

/** Generates a ramp of muted tones toward neutral gray. */
export function generateTones(hex: string, count = 7): string[] {
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    const weight = count === 1 ? 0 : (i / (count - 1)) * 0.85;
    result.push(mixColors(hex, '#808080', weight));
  }
  return result;
}

export function adjustLightness(hex: string, delta: number): string {
  const hsl = hexToHsl(hex);
  return hslToHex({
    h: hsl.h,
    s: hsl.s,
    l: clamp(hsl.l + delta, 2, 98),
  });
}

/** Returns the 180-degree complementary HEX color. */
export function getComplementaryHex(hex: string): string {
  const hsl = hexToHsl(hex);
  return hslToHex({ h: wrapHue(hsl.h + 180), s: hsl.s, l: hsl.l });
}

/** Generates a palette of HEX colors for a given harmony rule. */
export function generateHarmonyHexes(
  baseHex: string,
  rule: HarmonyRule,
  count = 5,
  spread = 30
): string[] {
  const base = hexToHsl(baseHex);
  const clampedCount = clamp(count, 3, 8);
  const colors: HSL[] = [];

  switch (rule) {
    case 'complementary': {
      const compH = wrapHue(base.h + 180);
      const templates: HSL[] = [
        { h: base.h, s: clamp(base.s - 8, 15, 95), l: clamp(base.l - 18, 14, 86) },
        { h: base.h, s: base.s, l: base.l },
        { h: base.h, s: clamp(base.s - 25, 12, 85), l: clamp(base.l + 26, 22, 93) },
        { h: compH, s: clamp(base.s - 5, 18, 95), l: clamp(base.l + 6, 18, 84) },
        { h: compH, s: clamp(base.s + 4, 20, 95), l: clamp(base.l - 14, 14, 78) },
        { h: compH, s: clamp(base.s - 30, 10, 75), l: clamp(base.l + 30, 30, 94) },
        { h: base.h, s: clamp(base.s - 35, 8, 45), l: 94 },
        { h: compH, s: clamp(base.s - 25, 10, 50), l: 18 },
      ];
      colors.push(...templates.slice(0, clampedCount));
      break;
    }

    case 'analogous': {
      const step = spread / 2;
      const mid = Math.floor(clampedCount / 2);
      for (let i = 0; i < clampedCount; i++) {
        const offset = i - mid;
        colors.push({
          h: wrapHue(base.h + offset * step),
          s: clamp(base.s - Math.abs(offset) * 3, 20, 96),
          l: clamp(base.l + offset * 4, 16, 86),
        });
      }
      break;
    }

    case 'triadic': {
      const h1 = base.h;
      const h2 = wrapHue(base.h + 120);
      const h3 = wrapHue(base.h + 240);
      const templates: HSL[] = [
        { h: h1, s: base.s, l: base.l },
        { h: h1, s: clamp(base.s - 22, 15, 85), l: clamp(base.l + 24, 24, 92) },
        { h: h2, s: clamp(base.s - 4, 20, 95), l: clamp(base.l + 2, 20, 82) },
        { h: h3, s: clamp(base.s - 2, 20, 95), l: clamp(base.l - 4, 18, 80) },
        { h: h3, s: clamp(base.s - 18, 14, 80), l: clamp(base.l + 22, 25, 91) },
        { h: h2, s: clamp(base.s - 15, 15, 85), l: clamp(base.l - 18, 14, 72) },
        { h: h1, s: clamp(base.s - 28, 10, 60), l: 94 },
        { h: h2, s: clamp(base.s - 10, 15, 75), l: 18 },
      ];
      colors.push(...templates.slice(0, clampedCount));
      break;
    }

    case 'split-complementary': {
      const h1 = base.h;
      const h2 = wrapHue(base.h + 180 - spread);
      const h3 = wrapHue(base.h + 180 + spread);
      const templates: HSL[] = [
        { h: h1, s: base.s, l: base.l },
        { h: h1, s: clamp(base.s - 20, 14, 85), l: clamp(base.l + 25, 25, 92) },
        { h: h2, s: clamp(base.s - 4, 20, 94), l: clamp(base.l + 4, 20, 82) },
        { h: h3, s: clamp(base.s - 4, 20, 94), l: clamp(base.l - 4, 18, 80) },
        { h: h3, s: clamp(base.s - 24, 12, 80), l: clamp(base.l - 20, 14, 72) },
        { h: h2, s: clamp(base.s - 22, 12, 80), l: clamp(base.l + 24, 28, 92) },
        { h: h1, s: clamp(base.s - 10, 15, 85), l: clamp(base.l - 22, 12, 65) },
        { h: h2, s: clamp(base.s - 30, 8, 50), l: 94 },
      ];
      colors.push(...templates.slice(0, clampedCount));
      break;
    }

    case 'monochromatic': {
      const minL = 16;
      const maxL = 90;
      for (let i = 0; i < clampedCount; i++) {
        const ratio = clampedCount === 1 ? 0.5 : i / (clampedCount - 1);
        const l = Math.round(minL + ratio * (maxL - minL));
        const s = clamp(Math.round(base.s - Math.abs(ratio - 0.5) * 20), 14, 96);
        colors.push({ h: base.h, s, l });
      }
      break;
    }

    case 'tetradic': {
      const hues = [base.h, wrapHue(base.h + 90), wrapHue(base.h + 180), wrapHue(base.h + 270)];
      for (let i = 0; i < clampedCount; i++) {
        const h = hues[i % 4];
        const tier = Math.floor(i / 4);
        colors.push({
          h,
          s: clamp(base.s - tier * 18, 18, 94),
          l: clamp(tier === 0 ? base.l : base.l + (i % 2 === 0 ? 22 : -18), 16, 90),
        });
      }
      break;
    }

    case 'custom':
    default: {
      for (let i = 0; i < clampedCount; i++) {
        const shift = (i * 53) % 360;
        colors.push({
          h: wrapHue(base.h + shift),
          s: clamp(base.s + ((i % 3) - 1) * 12, 24, 92),
          l: clamp(base.l + ((i % 2 === 0 ? 1 : -1) * (i * 6)), 18, 86),
        });
      }
      break;
    }
  }

  return colors.map(hslToHex);
}

/**
 * Generates a vibrant, studio-curated random base color hex.
 */
/** Generates a balanced, studio-friendly random HEX color. */
export function randomStudioHex(): string {
  const h = Math.floor(Math.random() * 360);
  const s = 48 + Math.floor(Math.random() * 40);
  const l = 38 + Math.floor(Math.random() * 28);
  return hslToHex({ h, s, l });
}

interface NamedPigment {
  name: string;
  hex: string;
}

const STUDIO_PIGMENTS: NamedPigment[] = [
  { name: 'Midnight Plum', hex: '#27152E' },
  { name: 'Electric Iris', hex: '#7C5CFA' },
  { name: 'Soft Lavender', hex: '#C7B8FF' },
  { name: 'Warm Cream', hex: '#FAF7F2' },
  { name: 'Alabaster Linen', hex: '#F2ECE1' },
  { name: 'Oatmeal Clay', hex: '#DED4C5' },
  { name: 'Dusty Orchid', hex: '#B978C4' },
  { name: 'Amethyst Glow', hex: '#8F5BD6' },
  { name: 'Royal Mulberry', hex: '#5D2A6E' },
  { name: 'Berry Velvet', hex: '#8A2B60' },
  { name: 'Rose Quartz', hex: '#E8A5B8' },
  { name: 'Coral Bloom', hex: '#F26B6B' },
  { name: 'Terracotta Kiln', hex: '#D46A4C' },
  { name: 'Sunset Apricot', hex: '#F49D6E' },
  { name: 'Marigold Ink', hex: '#E8A838' },
  { name: 'Buttercup Tint', hex: '#F5DA7B' },
  { name: 'Honey Ochre', hex: '#C78A28' },
  { name: 'Olive Moss', hex: '#6F8546' },
  { name: 'Sage Mist', hex: '#9CB898' },
  { name: 'Botanical Emerald', hex: '#2D8A68' },
  { name: 'Mint Porcelain', hex: '#AEE3CB' },
  { name: 'Deep Pine', hex: '#1E5245' },
  { name: 'Cerulean Tide', hex: '#3886C8' },
  { name: 'Powder Sky', hex: '#A5CCF0' },
  { name: 'Cobalt Studio', hex: '#2F4EC2' },
  { name: 'Indigo Ink', hex: '#2B2B6E' },
  { name: 'Teal Lagoon', hex: '#267E87' },
  { name: 'Seafoam Glass', hex: '#7BC9C6' },
  { name: 'Crimson Studio', hex: '#C93048' },
  { name: 'Blush Petal', hex: '#F7D2DC' },
  { name: 'Espresso Bark', hex: '#4A3128' },
  { name: 'Warm Taupe', hex: '#9E8C81' },
  { name: 'Slate Graphite', hex: '#475063' },
  { name: 'Cloud Silver', hex: '#CBD2DC' },
  { name: 'Charcoal Obsidian', hex: '#1E1D24' },
  { name: 'Periwinkle Dusk', hex: '#7A8CE6' },
  { name: 'Magenta Spark', hex: '#D93B94' },
  { name: 'Citrus Lime', hex: '#A9CC41' },
  { name: 'Tangerine Pop', hex: '#F27D3B' },
  { name: 'Glacier Mist', hex: '#D9EFF7' },
];

/** Finds the nearest curated color name for a HEX value. */
export function getNearestColorName(hex: string): string {
  const target = hexToRgb(hex);
  let best = STUDIO_PIGMENTS[0];
  let bestDist = Infinity;

  for (const pigment of STUDIO_PIGMENTS) {
    const p = hexToRgb(pigment.hex);
    const dist =
      Math.pow(target.r - p.r, 2) * 0.3 +
      Math.pow(target.g - p.g, 2) * 0.59 +
      Math.pow(target.b - p.b, 2) * 0.11;
    if (dist < bestDist) {
      bestDist = dist;
      best = pigment;
    }
  }
  return best.name;
}

export function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'color';
}

export function buildGradientCss(
  type: 'linear' | 'radial',
  angle: number,
  radialShape: 'circle' | 'ellipse',
  radialPosition: string,
  stops: { color: string; opacity: number; position: number }[]
): string {
  const sorted = [...stops].sort((a, b) => a.position - b.position);
  const stopStrings = sorted.map((stop) => {
    const rgb = hexToRgb(stop.color);
    const col = stop.opacity < 1 ? formatRgba({ ...rgb, a: stop.opacity }) : stop.color;
    return `${col} ${stop.position}%`;
  });

  if (type === 'linear') {
    return `linear-gradient(${Math.round(angle)}deg, ${stopStrings.join(', ')})`;
  }
  return `radial-gradient(${radialShape} at ${radialPosition}, ${stopStrings.join(', ')})`;
}
