import type { DesignToken, PaletteColor } from '../types/colorforge';
import {
  formatCmyk,
  formatHsl,
  formatRgb,
  getContrastRatio,
  getReadableInk,
  hexToCmyk,
  hexToHsl,
  hexToRgb,
  slugifyName,
} from './colorMath';

/** Exports palette colors or design tokens as CSS custom properties. */
export function exportAsCss(
  title: string,
  colors: PaletteColor[],
  tokens?: DesignToken[]
): string {
  const lines: string[] = [
    `/* ColorForge Export — ${title} */`,
    `:root {`,
  ];

  if (tokens && tokens.length > 0) {
    for (const token of tokens) {
      const slug = slugifyName(token.name);
      const rgb = hexToRgb(token.value);
      lines.push(`  --cf-${slug}: ${token.value}; /* ${formatRgb(rgb)} */`);
    }
  } else {
    colors.forEach((c, index) => {
      const slug = slugifyName(c.name);
      const rgb = hexToRgb(c.hex);
      lines.push(
        `  --color-${slug}-${index + 1}: ${c.hex}; /* ${formatRgb(rgb)} */`
      );
    });
  }

  lines.push(`}`);
  lines.push(``);
  lines.push(`/* Utility surface classes */`);

  const list =
    tokens && tokens.length > 0
      ? tokens.map((t) => ({ slug: `cf-${slugifyName(t.name)}`, hex: t.value }))
      : colors.map((c, idx) => ({
          slug: `color-${slugifyName(c.name)}-${idx + 1}`,
          hex: c.hex,
        }));

  for (const item of list) {
    lines.push(`.bg-${item.slug} { background-color: var(--${item.slug}); }`);
    lines.push(`.text-${item.slug} { color: var(--${item.slug}); }`);
  }

  return lines.join('\n');
}

/** Exports palette colors or design tokens as SCSS variables. */
export function exportAsScss(
  title: string,
  colors: PaletteColor[],
  tokens?: DesignToken[]
): string {
  const lines: string[] = [`// ColorForge SCSS Export — ${title}`, ``];
  const entries: { key: string; hex: string }[] =
    tokens && tokens.length > 0
      ? tokens.map((t) => ({ key: slugifyName(t.name), hex: t.value }))
      : colors.map((c, idx) => ({
          key: `${slugifyName(c.name)}-${idx + 1}`,
          hex: c.hex,
        }));

  for (const entry of entries) {
    lines.push(`$${entry.key}: ${entry.hex};`);
  }

  lines.push(``);
  lines.push(`$colorforge-palette: (`);
  entries.forEach((entry, idx) => {
    const comma = idx < entries.length - 1 ? ',' : '';
    lines.push(`  '${entry.key}': $${entry.key}${comma}`);
  });
  lines.push(`);`);
  lines.push(``);
  lines.push(`@function cf-color($name) {`);
  lines.push(`  @return map-get($colorforge-palette, $name);`);
  lines.push(`}`);

  return lines.join('\n');
}

/** Exports palette colors or design tokens in W3C Design Tokens JSON format. */
export function exportAsJson(
  title: string,
  colors: PaletteColor[],
  tokens?: DesignToken[]
): string {
  if (tokens && tokens.length > 0) {
    const grouped: Record<string, Record<string, { $type: string; $value: string; $description: string }>> = {};
    for (const token of tokens) {
      const cat = slugifyName(token.category);
      if (!grouped[cat]) grouped[cat] = {};
      grouped[cat][slugifyName(token.name)] = {
        $type: 'color',
        $value: token.value,
        $description: token.description || `${token.category} color token`,
      };
    }
    return JSON.stringify(
      {
        $schema: 'https://tr.designtokens.org/format/',
        name: title,
        generator: 'ColorForge',
        tokens: grouped,
      },
      null,
      2
    );
  }

  return JSON.stringify(
    {
      name: title,
      generator: 'ColorForge',
      exportedAt: new Date().toISOString(),
      swatches: colors.map((c) => {
        const rgb = hexToRgb(c.hex);
        const hsl = hexToHsl(c.hex);
        const cmyk = hexToCmyk(c.hex);
        return {
          name: c.name,
          hex: c.hex,
          rgb: formatRgb(rgb),
          hsl: formatHsl(hsl),
          cmyk: formatCmyk(cmyk),
        };
      }),
    },
    null,
    2
  );
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Generates a downloadable SVG swatch specification chart. */
export function generateSvgChart(
  title: string,
  subtitle: string,
  colors: PaletteColor[],
  darkSheet = false
): string {
  const safeColors = colors.length > 0 ? colors : [{ id: '1', hex: '#7C5CFA', name: 'Electric Iris' }];
  const width = 1200;
  const padding = 48;
  const headerH = 92;
  const gap = 18;
  const cols = Math.min(safeColors.length, 6);
  const rows = Math.ceil(safeColors.length / cols);
  const cardW = (width - padding * 2 - gap * (cols - 1)) / cols;
  const cardH = 310;
  const height = headerH + padding * 2 + rows * cardH + (rows - 1) * gap + 24;

  const bg = darkSheet ? '#1D0E23' : '#FAF7F2';
  const cardBg = darkSheet ? '#2A1833' : '#FFFFFF';
  const border = darkSheet ? '#422B4D' : '#E6DFD3';
  const ink = darkSheet ? '#FAF7F2' : '#27152E';
  const muted = darkSheet ? '#B9A8C4' : '#6A5675';

  const cards = safeColors
    .map((c, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = padding + col * (cardW + gap);
      const y = headerH + padding + row * (cardH + gap);
      const rgb = hexToRgb(c.hex);
      const hsl = hexToHsl(c.hex);
      const cmyk = hexToCmyk(c.hex);
      const swatchInk = getReadableInk(c.hex);
      const whiteRatio = getContrastRatio(c.hex, '#FFFFFF').toFixed(1);
      const darkRatio = getContrastRatio(c.hex, '#27152E').toFixed(1);

      return `
  <g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">
    <rect width="${cardW.toFixed(1)}" height="${cardH}" rx="12" fill="${cardBg}" stroke="${border}" stroke-width="1"/>
    <rect x="10" y="10" width="${(cardW - 20).toFixed(1)}" height="162" rx="8" fill="${c.hex}"/>
    <text x="20" y="158" fill="${swatchInk}" font-family="'JetBrains Mono', monospace" font-size="13" font-weight="600">${escapeXml(c.hex)}</text>
    <text x="14" y="196" fill="${ink}" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" font-weight="600">${escapeXml(c.name.slice(0, 22))}</text>
    <text x="14" y="218" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="10.5">RGB  ${rgb.r}, ${rgb.g}, ${rgb.b}</text>
    <text x="14" y="236" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="10.5">HSL  ${hsl.h}°, ${hsl.s}%, ${hsl.l}%</text>
    <text x="14" y="254" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="10.5">CMYK ${cmyk.c}, ${cmyk.m}, ${cmyk.y}, ${cmyk.k}</text>
    <line x1="14" y1="270" x2="${(cardW - 14).toFixed(1)}" y2="270" stroke="${border}" stroke-width="1"/>
    <text x="14" y="290" fill="${muted}" font-family="'JetBrains Mono', monospace" font-size="10">Contrast W:${whiteRatio} / D:${darkRatio}</text>
  </g>`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="${bg}"/>
  <text x="${padding}" y="58" fill="${ink}" font-family="'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif" font-size="30" font-weight="700">${escapeXml(title)}</text>
  <text x="${padding}" y="84" fill="${muted}" font-family="'Plus Jakarta Sans', sans-serif" font-size="14">${escapeXml(subtitle)} · ${safeColors.length} Swatches</text>
  <text x="${width - padding}" y="58" text-anchor="end" fill="#7C5CFA" font-family="'Bricolage Grotesque', sans-serif" font-size="16" font-weight="700">ColorForge</text>
  <line x1="${padding}" y1="${headerH + 14}" x2="${width - padding}" y2="${headerH + 14}" stroke="${border}" stroke-width="1"/>
  ${cards}
</svg>`;
}

/** Renders a high-resolution PNG swatch sheet onto an HTML5 canvas. */
export function renderPngSheetToCanvas(
  canvas: HTMLCanvasElement,
  title: string,
  subtitle: string,
  colors: PaletteColor[],
  darkSheet = false
): void {
  const safeColors = colors.length > 0 ? colors : [{ id: '1', hex: '#7C5CFA', name: 'Electric Iris' }];
  const width = 1600;
  const padding = 64;
  const headerH = 128;
  const gap = 24;
  const cols = Math.min(safeColors.length, 6);
  const rows = Math.ceil(safeColors.length / cols);
  const cardW = (width - padding * 2 - gap * (cols - 1)) / cols;
  const cardH = 400;
  const height = headerH + padding * 2 + rows * cardH + (rows - 1) * gap + 48;

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const bg = darkSheet ? '#1D0E23' : '#FAF7F2';
  const cardBg = darkSheet ? '#2A1833' : '#FFFFFF';
  const border = darkSheet ? '#422B4D' : '#E6DFD3';
  const ink = darkSheet ? '#FAF7F2' : '#27152E';
  const muted = darkSheet ? '#B9A8C4' : '#6A5675';

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Header
  ctx.fillStyle = ink;
  ctx.font = '700 40px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(title, padding, 76);

  ctx.fillStyle = muted;
  ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${subtitle} · ${safeColors.length} Swatches`, padding, 110);

  ctx.fillStyle = '#7C5CFA';
  ctx.font = '700 22px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('ColorForge Studio Sheet', width - padding, 76);
  ctx.textAlign = 'left';

  // Divider
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padding, headerH + 16);
  ctx.lineTo(width - padding, headerH + 16);
  ctx.stroke();

  const drawRoundedRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  safeColors.forEach((c, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = padding + col * (cardW + gap);
    const y = headerH + padding + row * (cardH + gap);
    const rgb = hexToRgb(c.hex);
    const hsl = hexToHsl(c.hex);
    const cmyk = hexToCmyk(c.hex);
    const swatchInk = getReadableInk(c.hex);

    // Card frame
    drawRoundedRect(x, y, cardW, cardH, 16);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Swatch surface
    drawRoundedRect(x + 14, y + 14, cardW - 28, 212, 10);
    ctx.fillStyle = c.hex;
    ctx.fill();

    // Hex on swatch
    ctx.fillStyle = swatchInk;
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(c.hex, x + 28, y + 208);

    // Name
    ctx.fillStyle = ink;
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(c.name.slice(0, 22), x + 18, y + 258);

    // Color spaces
    ctx.fillStyle = muted;
    ctx.font = '400 14px "JetBrains Mono", monospace';
    ctx.fillText(`RGB  ${rgb.r}, ${rgb.g}, ${rgb.b}`, x + 18, y + 288);
    ctx.fillText(`HSL  ${hsl.h}°, ${hsl.s}%, ${hsl.l}%`, x + 18, y + 312);
    ctx.fillText(`CMYK ${cmyk.c}, ${cmyk.m}, ${cmyk.y}, ${cmyk.k}`, x + 18, y + 336);

    // Footer contrast line
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 354);
    ctx.lineTo(x + cardW - 18, y + 354);
    ctx.stroke();

    const wRatio = getContrastRatio(c.hex, '#FFFFFF').toFixed(1);
    const dRatio = getContrastRatio(c.hex, '#27152E').toFixed(1);
    ctx.fillStyle = muted;
    ctx.font = '400 13px "JetBrains Mono", monospace';
    ctx.fillText(`WCAG W:${wRatio} / D:${dRatio}`, x + 18, y + 380);
  });

  // Bottom bar strip of all colors
  const stripY = height - 34;
  const stripW = (width - padding * 2) / safeColors.length;
  safeColors.forEach((c, idx) => {
    ctx.fillStyle = c.hex;
    ctx.fillRect(padding + idx * stripW, stripY, stripW + 0.5, 10);
  });
}

/** Triggers a browser download for a text or SVG file. */
export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Exports an HTML5 canvas as a downloadable PNG image. */
export function triggerCanvasPngDownload(
  canvas: HTMLCanvasElement,
  filename: string
): void {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 'image/png');
}
