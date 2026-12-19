/**
 * Full Custom Design Studio renderer for Marriage Memories.
 * Gives users complete control over canvas ratio, background gradients/patterns,
 * borders, decorative motifs, layouts, photo shapes, typography, colors,
 * calendar visibility & marker style, and dynamic card content.
 */

export type CustomCanvasSize = 'portrait' | 'square' | 'story' | 'landscape';
export type CustomBgMode = 'solid' | 'linear' | 'radial' | 'diagonal';
export type CustomPattern = 'none' | 'dots' | 'linen' | 'stripes' | 'sparkles';
export type CustomBorder = 'none' | 'single' | 'double' | 'ornate' | 'dashed' | 'scalloped' | 'mat';
export type CustomMotif = 'none' | 'flowers' | 'butterflies' | 'hearts' | 'gold-foil' | 'lovebirds';
export type CustomLayout = 'classic' | 'split-left' | 'split-right' | 'top-photo' | 'overlay';
export type CustomPhotoShape = 'arch' | 'circle' | 'rounded' | 'heart' | 'oval' | 'square';
export type CustomFontStyle = 'romantic' | 'serif' | 'modern' | 'bangla';
export type CustomCalendarMarker = 'red-heart' | 'pink-heart' | 'gold-heart' | 'outline-heart' | 'circle';

export interface CustomDesignOptions {
  canvasSize: CustomCanvasSize;
  bgMode: CustomBgMode;
  bgColor1: string;
  bgColor2: string;
  pattern: CustomPattern;
  border: CustomBorder;
  borderColor: string;
  borderWidth: number;
  motif: CustomMotif;
  layout: CustomLayout;
  photoShape: CustomPhotoShape;
  photoBorderColor: string;
  photoBorderWidth: number;
  fontStyle: CustomFontStyle;
  titleColor: string;
  nameColor: string;
  accentColor: string;
  textColor: string;
  titleSize: number;
  nameSize: number;
  calendarMarker: CustomCalendarMarker;
  showBlessing: boolean;
  showHeadline: boolean;
  showNames: boolean;
  showSubtitle: boolean;
  showCalendar: boolean;
  showMessage: boolean;
  showHashtag: boolean;
  showVenue: boolean;
  // Content
  blessing: string;
  headline: string;
  name1: string;
  name2: string;
  subtitle: string;
  weddingDate: string;
  venue: string;
  eventTime: string;
  message: string;
  hashtag: string;
  // Photo
  couplePhoto: string;
  photoZoom: number;
  photoOffsetX: number;
  photoOffsetY: number;
}

export interface CustomStylePreset {
  id: string;
  label: string;
  swatch1: string;
  swatch2: string;
  accent: string;
  patch: Partial<CustomDesignOptions>;
}

export const CUSTOM_CANVAS_SIZES: Record<CustomCanvasSize, { label: string; w: number; h: number }> = {
  portrait: { label: 'A4 Portrait', w: 1000, h: 1414 },
  square: { label: 'Square (1:1)', w: 1200, h: 1200 },
  story: { label: 'Story (9:16)', w: 1000, h: 1580 },
  landscape: { label: 'Landscape', w: 1414, h: 1000 },
};

export const CUSTOM_STYLE_PRESETS: CustomStylePreset[] = [
  {
    id: 'royal-navy',
    label: 'Royal Navy & Gold',
    swatch1: '#0F172A',
    swatch2: '#1E293B',
    accent: '#D4AF37',
    patch: {
      bgMode: 'radial',
      bgColor1: '#1E2A4A',
      bgColor2: '#0B1120',
      pattern: 'sparkles',
      border: 'ornate',
      borderColor: '#D4AF37',
      borderWidth: 5,
      motif: 'gold-foil',
      titleColor: '#FDE68A',
      nameColor: '#FFFBEB',
      accentColor: '#D4AF37',
      textColor: '#E2E8F0',
      photoBorderColor: '#D4AF37',
      calendarMarker: 'gold-heart',
      fontStyle: 'romantic',
    },
  },
  {
    id: 'rose-ivory',
    label: 'Rose & Ivory',
    swatch1: '#FFF5F5',
    swatch2: '#FCE7E9',
    accent: '#BE123C',
    patch: {
      bgMode: 'linear',
      bgColor1: '#FFFDFB',
      bgColor2: '#FCE8EA',
      pattern: 'linen',
      border: 'double',
      borderColor: '#BE123C',
      borderWidth: 4,
      motif: 'flowers',
      titleColor: '#881337',
      nameColor: '#4C0519',
      accentColor: '#BE123C',
      textColor: '#57534E',
      photoBorderColor: '#D48A9B',
      calendarMarker: 'red-heart',
      fontStyle: 'romantic',
    },
  },
  {
    id: 'emerald-gold',
    label: 'Emerald Silk',
    swatch1: '#064E3B',
    swatch2: '#022C22',
    accent: '#EAB308',
    patch: {
      bgMode: 'diagonal',
      bgColor1: '#0F4C40',
      bgColor2: '#052E27',
      pattern: 'dots',
      border: 'ornate',
      borderColor: '#D4AF37',
      borderWidth: 5,
      motif: 'gold-foil',
      titleColor: '#F3DFAC',
      nameColor: '#FEF9E7',
      accentColor: '#D4AF37',
      textColor: '#D1FAE5',
      photoBorderColor: '#D4AF37',
      calendarMarker: 'gold-heart',
      fontStyle: 'serif',
    },
  },
  {
    id: 'peach-blush',
    label: 'Peach Pastel',
    swatch1: '#FDE8DC',
    swatch2: '#F6C2AB',
    accent: '#B45309',
    patch: {
      bgMode: 'linear',
      bgColor1: '#FFF2EA',
      bgColor2: '#F5C4AE',
      pattern: 'none',
      border: 'scalloped',
      borderColor: '#D9A760',
      borderWidth: 6,
      motif: 'flowers',
      titleColor: '#7C2D12',
      nameColor: '#431407',
      accentColor: '#B45309',
      textColor: '#57534E',
      photoBorderColor: '#D9A760',
      calendarMarker: 'outline-heart',
      fontStyle: 'romantic',
    },
  },
  {
    id: 'lavender-mist',
    label: 'Lavender Mist',
    swatch1: '#F5F3FF',
    swatch2: '#DDD6FE',
    accent: '#6D28D9',
    patch: {
      bgMode: 'radial',
      bgColor1: '#FFFFFF',
      bgColor2: '#E9E3FF',
      pattern: 'sparkles',
      border: 'dashed',
      borderColor: '#7C3AED',
      borderWidth: 3,
      motif: 'butterflies',
      titleColor: '#5B21B6',
      nameColor: '#2E1065',
      accentColor: '#7C3AED',
      textColor: '#4C1D95',
      photoBorderColor: '#A78BFA',
      calendarMarker: 'pink-heart',
      fontStyle: 'romantic',
    },
  },
  {
    id: 'minimal-slate',
    label: 'Minimal Editorial',
    swatch1: '#FAF8F4',
    swatch2: '#EAE4DA',
    accent: '#1B365D',
    patch: {
      bgMode: 'solid',
      bgColor1: '#FAF8F4',
      bgColor2: '#EAE4DA',
      pattern: 'none',
      border: 'mat',
      borderColor: '#1B365D',
      borderWidth: 4,
      motif: 'none',
      titleColor: '#1B365D',
      nameColor: '#18181B',
      accentColor: '#9E7B47',
      textColor: '#57534E',
      photoBorderColor: '#C5BFB3',
      calendarMarker: 'circle',
      fontStyle: 'serif',
    },
  },
];

export const DEFAULT_CUSTOM_DESIGN: CustomDesignOptions = {
  canvasSize: 'portrait',
  bgMode: 'linear',
  bgColor1: '#FFFDFB',
  bgColor2: '#FCE8EA',
  pattern: 'linen',
  border: 'double',
  borderColor: '#BE123C',
  borderWidth: 4,
  motif: 'flowers',
  layout: 'classic',
  photoShape: 'arch',
  photoBorderColor: '#D48A9B',
  photoBorderWidth: 6,
  fontStyle: 'romantic',
  titleColor: '#881337',
  nameColor: '#4C0519',
  accentColor: '#BE123C',
  textColor: '#57534E',
  titleSize: 56,
  nameSize: 64,
  calendarMarker: 'red-heart',
  showBlessing: true,
  showHeadline: true,
  showNames: true,
  showSubtitle: true,
  showCalendar: true,
  showMessage: true,
  showHashtag: true,
  showVenue: true,
  blessing: 'বিসমিল্লাহির রাহমানির রাহিম',
  headline: 'Forever Together',
  name1: 'Tanvir',
  name2: 'Fariha',
  subtitle: 'HAPPY WEDDING',
  weddingDate: '2026-04-04',
  venue: 'Rose Garden Hall, Dhaka',
  eventTime: '7:30 PM',
  message: 'Two hearts united in love, trust, and endless memories.',
  hashtag: '#TanvirAndFariha',
  couplePhoto: '',
  photoZoom: 1,
  photoOffsetX: 0,
  photoOffsetY: 0,
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function getFontFamilies(style: CustomFontStyle): {
  title: string;
  name: string;
  body: string;
} {
  switch (style) {
    case 'serif':
      return {
        title: '"Playfair Display", "Tiro Bangla", Georgia, serif',
        name: '"Playfair Display", "Tiro Bangla", Georgia, serif',
        body: '"Playfair Display", "Noto Sans Bengali", Georgia, serif',
      };
    case 'modern':
      return {
        title: 'Inter, "Hind Siliguri", Arial, sans-serif',
        name: 'Inter, "Hind Siliguri", Arial, sans-serif',
        body: 'Inter, "Noto Sans Bengali", Arial, sans-serif',
      };
    case 'bangla':
      return {
        title: '"Tiro Bangla", "Hind Siliguri", "Noto Sans Bengali", serif',
        name: '"Hind Siliguri", "Tiro Bangla", "Noto Sans Bengali", sans-serif',
        body: '"Noto Sans Bengali", "Hind Siliguri", Arial, sans-serif',
      };
    case 'romantic':
    default:
      return {
        title: '"Great Vibes", "Dancing Script", "Tiro Bangla", Georgia, serif',
        name: '"Dancing Script", "Great Vibes", "Hind Siliguri", Georgia, serif',
        body: '"Playfair Display", "Noto Sans Bengali", Georgia, serif',
      };
  }
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawHeartPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const topY = cy - size * 0.25;
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.52);
  ctx.bezierCurveTo(cx - size * 0.85, cy + size * 0.05, cx - size * 0.72, topY - size * 0.55, cx, topY);
  ctx.bezierCurveTo(cx + size * 0.72, topY - size * 0.55, cx + size * 0.85, cy + size * 0.05, cx, cy + size * 0.52);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${line} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxW) {
      line = candidate;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

function parseDateParts(isoDate: string) {
  const d = isoDate ? new Date(`${isoDate}T00:00:00`) : new Date();
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  return { year: safe.getFullYear(), month: safe.getMonth(), day: safe.getDate() };
}

function buildScallopedPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  const steps = 240;
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    const rad = r + Math.sin(a * 16) * 18;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function tracePhotoShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  shape: CustomPhotoShape
) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.beginPath();
  switch (shape) {
    case 'circle': {
      const r = Math.min(w, h) / 2;
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      break;
    }
    case 'oval':
      ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
      break;
    case 'arch': {
      const r = Math.min(w / 2, h * 0.52);
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + r);
      ctx.arc(cx, y + r, r, Math.PI, 0, false);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      break;
    }
    case 'heart': {
      const size = Math.min(w, h) * 0.96;
      drawHeartPath(ctx, cx, cy + size * 0.04, size);
      break;
    }
    case 'square':
      ctx.rect(x, y, w, h);
      break;
    case 'rounded':
    default:
      ctx.roundRect(x, y, w, h, 28);
      break;
  }
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom: number,
  offsetX: number,
  offsetY: number
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawH = h * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * zoom;
    drawH = drawW / imgRatio;
  }
  const dx = x + (w - drawW) / 2 + offsetX * 2.5;
  const dy = y + (h - drawH) / 2 + offsetY * 2.5;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawBackground(ctx: CanvasRenderingContext2D, opt: CustomDesignOptions, w: number, h: number) {
  if (opt.bgMode === 'solid') {
    ctx.fillStyle = opt.bgColor1;
  } else if (opt.bgMode === 'linear') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, opt.bgColor1);
    g.addColorStop(1, opt.bgColor2);
    ctx.fillStyle = g;
  } else if (opt.bgMode === 'diagonal') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, opt.bgColor1);
    g.addColorStop(1, opt.bgColor2);
    ctx.fillStyle = g;
  } else {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.08, w / 2, h / 2, Math.max(w, h) * 0.72);
    g.addColorStop(0, opt.bgColor1);
    g.addColorStop(1, opt.bgColor2);
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, w, h);
}

function drawPattern(ctx: CanvasRenderingContext2D, opt: CustomDesignOptions, w: number, h: number) {
  if (opt.pattern === 'none') return;
  ctx.save();
  ctx.fillStyle = opt.accentColor;
  ctx.strokeStyle = opt.accentColor;

  if (opt.pattern === 'dots') {
    ctx.globalAlpha = 0.12;
    for (let y = 28; y < h; y += 44) {
      for (let x = 28; x < w; x += 44) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (opt.pattern === 'linen') {
    ctx.globalAlpha = 0.06;
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let x = 0; x < w; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  } else if (opt.pattern === 'stripes') {
    ctx.globalAlpha = 0.07;
    ctx.lineWidth = 1.5;
    for (let i = -h; i < w + h; i += 36) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
    }
  } else if (opt.pattern === 'sparkles') {
    const rand = seededRandom(4242);
    for (let i = 0; i < 65; i += 1) {
      const sx = rand() * w;
      const sy = rand() * h;
      const sr = 2 + rand() * 5;
      ctx.globalAlpha = 0.15 + rand() * 0.25;
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr * 2);
      ctx.lineTo(sx + sr * 0.5, sy - sr * 0.5);
      ctx.lineTo(sx + sr * 2, sy);
      ctx.lineTo(sx + sr * 0.5, sy + sr * 0.5);
      ctx.lineTo(sx, sy + sr * 2);
      ctx.lineTo(sx - sr * 0.5, sy + sr * 0.5);
      ctx.lineTo(sx - sr * 2, sy);
      ctx.lineTo(sx - sr * 0.5, sy - sr * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCornerFlourish(ctx: CanvasRenderingContext2D, x: number, y: number, sx: number, sy: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 74);
  ctx.lineTo(0, 0);
  ctx.lineTo(74, 0);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(14, 52);
  ctx.lineTo(14, 14);
  ctx.lineTo(52, 14);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(14, 14, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBorder(ctx: CanvasRenderingContext2D, opt: CustomDesignOptions, w: number, h: number) {
  if (opt.border === 'none') return;
  ctx.save();
  ctx.strokeStyle = opt.borderColor;
  ctx.lineWidth = opt.borderWidth;

  if (opt.border === 'single') {
    ctx.strokeRect(36, 36, w - 72, h - 72);
  } else if (opt.border === 'double') {
    ctx.strokeRect(32, 32, w - 64, h - 64);
    ctx.lineWidth = Math.max(1.5, opt.borderWidth * 0.45);
    ctx.strokeRect(50, 50, w - 100, h - 100);
  } else if (opt.border === 'ornate') {
    ctx.strokeRect(34, 34, w - 68, h - 68);
    ctx.lineWidth = Math.max(1.5, opt.borderWidth * 0.4);
    ctx.strokeRect(54, 54, w - 108, h - 108);
    drawCornerFlourish(ctx, 68, 68, 1, 1, opt.borderColor);
    drawCornerFlourish(ctx, w - 68, 68, -1, 1, opt.borderColor);
    drawCornerFlourish(ctx, 68, h - 68, 1, -1, opt.borderColor);
    drawCornerFlourish(ctx, w - 68, h - 68, -1, -1, opt.borderColor);
  } else if (opt.border === 'dashed') {
    ctx.setLineDash([16, 12]);
    ctx.strokeRect(38, 38, w - 76, h - 76);
  } else if (opt.border === 'scalloped') {
    const r = Math.min(w, h) * 0.45;
    buildScallopedPath(ctx, w / 2, h / 2, r);
    ctx.stroke();
  } else if (opt.border === 'mat') {
    ctx.lineWidth = 28;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.lineWidth = 2;
    ctx.strokeStyle = opt.accentColor;
    ctx.strokeRect(48, 48, w - 96, h - 96);
  }
  ctx.restore();
}

function drawMotifs(ctx: CanvasRenderingContext2D, opt: CustomDesignOptions, w: number, h: number) {
  if (opt.motif === 'none') return;
  ctx.save();

  if (opt.motif === 'flowers') {
    const drawCluster = (cx: number, cy: number, seed: number) => {
      const rand = seededRandom(seed);
      for (let i = 0; i < 6; i += 1) {
        const a = rand() * Math.PI * 2;
        const d = 18 + rand() * 58;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        ctx.rotate(a);
        ctx.fillStyle = opt.accentColor;
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (let i = 0; i < 4; i += 1) {
        const fx = cx + (rand() - 0.5) * 65;
        const fy = cy + (rand() - 0.5) * 65;
        const fr = 16 + rand() * 14;
        ctx.fillStyle = i % 2 === 0 ? opt.accentColor : opt.borderColor;
        ctx.globalAlpha = 0.34;
        for (let p = 0; p < 6; p += 1) {
          const pa = (p / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(fx + Math.cos(pa) * fr * 0.55, fy + Math.sin(pa) * fr * 0.55, fr * 0.48, fr * 0.28, pa, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FACC15';
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(fx, fy, fr * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawCluster(76, 82, 11);
    drawCluster(w - 76, 82, 22);
    drawCluster(76, h - 82, 33);
    drawCluster(w - 76, h - 82, 44);
  } else if (opt.motif === 'butterflies') {
    const spots: Array<[number, number, number, number]> = [
      [110, 120, 1.0, -0.3], [w - 115, 130, 1.15, 0.35],
      [95, h - 140, 0.9, 0.25], [w - 105, h - 125, 1.1, -0.4],
      [160, h * 0.45, 0.75, 0.5], [w - 150, h * 0.52, 0.8, -0.45],
    ];
    for (const [x, y, s, r] of spots) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r);
      ctx.scale(s, s);
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = opt.accentColor;
      ctx.beginPath();
      ctx.ellipse(-13, -8, 13, 8, -0.4, 0, Math.PI * 2);
      ctx.ellipse(13, -8, 13, 8, 0.4, 0, Math.PI * 2);
      ctx.ellipse(-9, 6, 8, 6, 0.3, 0, Math.PI * 2);
      ctx.ellipse(9, 6, 8, 6, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (opt.motif === 'hearts') {
    const rand = seededRandom(777);
    for (let i = 0; i < 24; i += 1) {
      const x = rand() * w;
      const y = rand() * h;
      // Keep center softer
      if (x > w * 0.22 && x < w * 0.78 && y > h * 0.2 && y < h * 0.8) continue;
      ctx.globalAlpha = 0.18 + rand() * 0.25;
      drawHeartPath(ctx, x, y, 16 + rand() * 26);
      ctx.fillStyle = opt.accentColor;
      ctx.fill();
    }
  } else if (opt.motif === 'gold-foil') {
    const rand = seededRandom(999);
    const golds = ['#D4AF37', '#F5DF98', '#B8892E', '#E8C96A'];
    for (let i = 0; i < 56; i += 1) {
      const edge = i % 4;
      let fx = 0;
      let fy = 0;
      if (edge === 0) { fx = rand() * w; fy = rand() * 90; }
      else if (edge === 1) { fx = rand() * w; fy = h - rand() * 90; }
      else if (edge === 2) { fx = rand() * 90; fy = rand() * h; }
      else { fx = w - rand() * 90; fy = rand() * h; }
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(rand() * Math.PI);
      ctx.fillStyle = golds[i % golds.length];
      ctx.globalAlpha = 0.45 + rand() * 0.35;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(0, -8);
      ctx.lineTo(12, 0);
      ctx.lineTo(2, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (opt.motif === 'lovebirds') {
    const drawPair = (x: number, y: number, flip: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(flip, 1);
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = opt.accentColor;
      ctx.strokeStyle = opt.accentColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-45, 22);
      ctx.quadraticCurveTo(0, 8, 48, 16);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-16, -10, 13, 20, 0.25, 0, Math.PI * 2);
      ctx.arc(-8, -30, 9, 0, Math.PI * 2);
      ctx.ellipse(16, -8, 12, 18, -0.25, 0, Math.PI * 2);
      ctx.arc(8, -28, 8.5, 0, Math.PI * 2);
      ctx.fill();
      drawHeartPath(ctx, 0, -54, 18);
      ctx.fill();
      ctx.restore();
    };
    drawPair(118, h - 108, 1);
    drawPair(w - 118, h - 108, -1);
  }
  ctx.restore();
}

function drawMiniCalendar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  opt: CustomDesignOptions,
  fonts: { title: string; name: string; body: string }
) {
  const dp = parseDateParts(opt.weddingDate);
  const firstDay = new Date(dp.year, dp.month, 1).getDay();
  const totalDays = new Date(dp.year, dp.month + 1, 0).getDate();
  const colW = width / 7;
  const rowH = Math.max(32, Math.min(46, width * 0.11));

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = opt.titleColor;
  ctx.font = `700 ${Math.round(rowH * 0.72)}px ${fonts.title}`;
  ctx.fillText(`${MONTH_NAMES[dp.month]} ${dp.year}`, x + width / 2, y);

  const headY = y + rowH * 0.95;
  ctx.font = `600 ${Math.round(rowH * 0.36)}px ${fonts.body}`;
  ctx.fillStyle = opt.accentColor;
  WEEKDAYS.forEach((wd, idx) => {
    ctx.fillText(wd, x + colW * idx + colW / 2, headY);
  });

  ctx.strokeStyle = `${opt.accentColor}66`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 8, headY + rowH * 0.42);
  ctx.lineTo(x + width - 8, headY + rowH * 0.42);
  ctx.stroke();

  let row = 0;
  let col = firstDay;
  ctx.font = `600 ${Math.round(rowH * 0.48)}px ${fonts.body}`;
  for (let d = 1; d <= totalDays; d += 1) {
    const cx = x + col * colW + colW / 2;
    const cy = headY + rowH * (1.0 + row);

    if (d === dp.day) {
      if (opt.calendarMarker === 'circle') {
        ctx.fillStyle = opt.accentColor;
        ctx.beginPath();
        ctx.arc(cx, cy, rowH * 0.39, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
      } else if (opt.calendarMarker === 'outline-heart') {
        drawHeartPath(ctx, cx, cy, rowH * 0.88);
        ctx.strokeStyle = opt.accentColor;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = opt.textColor;
      } else {
        const heartCol =
          opt.calendarMarker === 'pink-heart'
            ? '#EC4899'
            : opt.calendarMarker === 'gold-heart'
              ? '#D4AF37'
              : '#E11D48';
        drawHeartPath(ctx, cx, cy, rowH * 0.9);
        ctx.fillStyle = heartCol;
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
      }
    } else {
      ctx.fillStyle = opt.textColor;
    }

    ctx.fillText(String(d), cx, cy + 1);
    col += 1;
    if (col === 7) {
      col = 0;
      row += 1;
    }
  }
  ctx.restore();
}

function drawPhotoBlock(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  opt: CustomDesignOptions
) {
  ctx.save();
  tracePhotoShape(ctx, x, y, w, h, opt.photoShape);
  ctx.clip();
  if (img) {
    drawCoverPhoto(ctx, img, x, y, w, h, opt.photoZoom, opt.photoOffsetX, opt.photoOffsetY);
  } else {
    ctx.fillStyle = `${opt.accentColor}1C`;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = opt.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 22px "Noto Sans Bengali", Arial, sans-serif';
    ctx.fillText('ছবি আপলোড করুন', x + w / 2, y + h / 2 - 12);
    ctx.font = '16px Arial, sans-serif';
    ctx.fillText('Upload Photo', x + w / 2, y + h / 2 + 16);
  }
  ctx.restore();

  if (opt.photoBorderWidth > 0) {
    ctx.save();
    tracePhotoShape(ctx, x, y, w, h, opt.photoShape);
    ctx.strokeStyle = opt.photoBorderColor;
    ctx.lineWidth = opt.photoBorderWidth;
    ctx.stroke();
    ctx.restore();
  }
}

export async function renderCustomMarriageDesign(
  canvas: HTMLCanvasElement,
  opt: CustomDesignOptions
): Promise<void> {
  const size = CUSTOM_CANVAS_SIZES[opt.canvasSize];
  const w = size.w;
  const h = size.h;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Continue safely
  }

  const fonts = getFontFamilies(opt.fontStyle);
  const photo = await loadImg(opt.couplePhoto);

  // Full-bleed overlay layout draws the photo as background first
  if (opt.layout === 'overlay') {
    if (photo) {
      drawCoverPhoto(ctx, photo, 0, 0, w, h, opt.photoZoom, opt.photoOffsetX, opt.photoOffsetY);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(0,0,0,0.32)');
      grad.addColorStop(0.45, 'rgba(0,0,0,0.22)');
      grad.addColorStop(1, 'rgba(0,0,0,0.78)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else {
      drawBackground(ctx, opt, w, h);
    }
    drawPattern(ctx, opt, w, h);
    drawMotifs(ctx, opt, w, h);
    drawBorder(ctx, opt, w, h);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (opt.showBlessing && opt.blessing.trim()) {
      ctx.fillStyle = opt.accentColor;
      ctx.font = `600 28px ${fonts.body}`;
      ctx.fillText(opt.blessing.trim(), w / 2, 128);
    }
    if (opt.showHeadline && opt.headline.trim()) {
      ctx.fillStyle = opt.titleColor;
      ctx.font = `700 ${opt.titleSize}px ${fonts.title}`;
      ctx.fillText(opt.headline.trim(), w / 2, 200);
    }

    let bottomY = h - 135;
    if (opt.showVenue && (opt.venue.trim() || opt.eventTime.trim())) {
      ctx.fillStyle = opt.textColor;
      ctx.font = `500 24px ${fonts.body}`;
      ctx.fillText([opt.venue.trim(), opt.eventTime.trim()].filter(Boolean).join(' · '), w / 2, bottomY);
      bottomY -= 44;
    }
    if (opt.showHashtag && opt.hashtag.trim()) {
      ctx.fillStyle = opt.accentColor;
      ctx.font = `600 28px ${fonts.name}`;
      ctx.fillText(opt.hashtag.trim(), w / 2, bottomY);
      bottomY -= 50;
    }
    if (opt.showMessage && opt.message.trim()) {
      ctx.fillStyle = opt.textColor;
      ctx.font = `italic 23px ${fonts.body}`;
      const lines = wrapText(ctx, opt.message.trim(), w - 200).slice(0, 2);
      lines.reverse().forEach((l) => {
        ctx.fillText(l, w / 2, bottomY);
        bottomY -= 34;
      });
      bottomY -= 12;
    }
    if (opt.showCalendar) {
      drawMiniCalendar(ctx, w / 2 - 200, bottomY - 260, 400, opt, fonts);
      bottomY -= 300;
    }
    if (opt.showNames) {
      ctx.fillStyle = opt.nameColor;
      ctx.font = `700 ${opt.nameSize}px ${fonts.name}`;
      ctx.fillText(`${opt.name1.trim() || 'Name 1'}  ♥  ${opt.name2.trim() || 'Name 2'}`, w / 2, bottomY);
      bottomY -= opt.nameSize * 0.85;
    }
    if (opt.showSubtitle && opt.subtitle.trim()) {
      ctx.fillStyle = opt.accentColor;
      ctx.font = `600 24px ${fonts.body}`;
      ctx.fillText(opt.subtitle.trim().toUpperCase(), w / 2, bottomY);
    }
    return;
  }

  // Standard backgrounds
  drawBackground(ctx, opt, w, h);
  drawPattern(ctx, opt, w, h);
  drawMotifs(ctx, opt, w, h);
  drawBorder(ctx, opt, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (opt.layout === 'split-left' || opt.layout === 'split-right') {
    const isLeft = opt.layout === 'split-left';
    const photoW = w * 0.38;
    const photoH = h * 0.56;
    const photoX = isLeft ? w * 0.08 : w - photoW - w * 0.08;
    const photoY = (h - photoH) / 2;
    const textX = isLeft ? w * 0.71 : w * 0.29;
    const textMaxW = w * 0.44;

    drawPhotoBlock(ctx, photo, photoX, photoY, photoW, photoH, opt);

    let y = Math.max(130, h * 0.14);
    if (opt.showBlessing && opt.blessing.trim()) {
      ctx.fillStyle = opt.accentColor;
      ctx.font = `600 24px ${fonts.body}`;
      ctx.fillText(opt.blessing.trim(), textX, y);
      y += 58;
    }
    if (opt.showHeadline && opt.headline.trim()) {
      ctx.fillStyle = opt.titleColor;
      ctx.font = `700 ${Math.round(opt.titleSize * 0.9)}px ${fonts.title}`;
      ctx.fillText(opt.headline.trim(), textX, y);
      y += Math.round(opt.titleSize * 1.15);
    }
    if (opt.showNames) {
      ctx.fillStyle = opt.nameColor;
      ctx.font = `700 ${Math.round(opt.nameSize * 0.88)}px ${fonts.name}`;
      ctx.fillText(`${opt.name1.trim() || 'Name 1'}  ♥  ${opt.name2.trim() || 'Name 2'}`, textX, y);
      y += Math.round(opt.nameSize * 0.85);
    }
    if (opt.showSubtitle && opt.subtitle.trim()) {
      ctx.fillStyle = opt.accentColor;
      ctx.font = `600 20px ${fonts.body}`;
      ctx.fillText(opt.subtitle.trim().toUpperCase(), textX, y);
      y += 46;
    }
    if (opt.showCalendar) {
      const calW = Math.min(390, textMaxW);
      drawMiniCalendar(ctx, textX - calW / 2, y, calW, opt, fonts);
      y += 285;
    }
    if (opt.showHashtag && opt.hashtag.trim()) {
      ctx.fillStyle = opt.accentColor;
      ctx.font = `700 32px ${fonts.name}`;
      ctx.fillText(opt.hashtag.trim(), textX, y);
      y += 48;
    }
    if (opt.showMessage && opt.message.trim()) {
      ctx.fillStyle = opt.textColor;
      ctx.font = `italic 21px ${fonts.body}`;
      wrapText(ctx, opt.message.trim(), textMaxW).slice(0, 3).forEach((l) => {
        ctx.fillText(l, textX, y);
        y += 30;
      });
      y += 12;
    }
    if (opt.showVenue && (opt.venue.trim() || opt.eventTime.trim())) {
      ctx.fillStyle = opt.textColor;
      ctx.font = `500 20px ${fonts.body}`;
      ctx.fillText([opt.venue.trim(), opt.eventTime.trim()].filter(Boolean).join(' · '), textX, Math.min(h - 90, y));
    }
    return;
  }

  // Classic Centered & Top-Photo layouts
  const isTopPhoto = opt.layout === 'top-photo';
  let y = isTopPhoto ? 86 : 115;

  if (!isTopPhoto) {
    if (opt.showBlessing && opt.blessing.trim()) {
      ctx.fillStyle = opt.accentColor;
      ctx.font = `600 26px ${fonts.body}`;
      ctx.fillText(opt.blessing.trim(), w / 2, y);
      y += 56;
    }
    if (opt.showHeadline && opt.headline.trim()) {
      ctx.fillStyle = opt.titleColor;
      ctx.font = `700 ${opt.titleSize}px ${fonts.title}`;
      ctx.fillText(opt.headline.trim(), w / 2, y);
      y += opt.titleSize * 0.85 + 24;
    }
  }

  const photoW = isTopPhoto ? w * 0.72 : Math.min(390, w * 0.42);
  const photoH = isTopPhoto ? h * 0.34 : Math.min(390, h * 0.3);
  drawPhotoBlock(ctx, photo, (w - photoW) / 2, y, photoW, photoH, opt);
  y += photoH + (isTopPhoto ? 56 : 52);

  if (isTopPhoto && opt.showHeadline && opt.headline.trim()) {
    ctx.fillStyle = opt.titleColor;
    ctx.font = `700 ${opt.titleSize}px ${fonts.title}`;
    ctx.fillText(opt.headline.trim(), w / 2, y);
    y += opt.titleSize * 0.85 + 16;
  }

  if (opt.showNames) {
    ctx.fillStyle = opt.nameColor;
    ctx.font = `700 ${opt.nameSize}px ${fonts.name}`;
    ctx.fillText(`${opt.name1.trim() || 'Name 1'}  ♥  ${opt.name2.trim() || 'Name 2'}`, w / 2, y);
    y += opt.nameSize * 0.78 + 14;
  }

  if (opt.showSubtitle && opt.subtitle.trim()) {
    ctx.fillStyle = opt.accentColor;
    ctx.font = `600 22px ${fonts.body}`;
    ctx.fillText(opt.subtitle.trim().toUpperCase(), w / 2, y);
    y += 42;
  }

  if (opt.showCalendar) {
    const calW = Math.min(410, w - 180);
    drawMiniCalendar(ctx, (w - calW) / 2, y + 6, calW, opt, fonts);
    y += 288;
  }

  if (opt.showHashtag && opt.hashtag.trim()) {
    ctx.fillStyle = opt.accentColor;
    ctx.font = `700 32px ${fonts.name}`;
    ctx.fillText(opt.hashtag.trim(), w / 2, y);
    y += 44;
  }

  if (opt.showMessage && opt.message.trim()) {
    ctx.fillStyle = opt.textColor;
    ctx.font = `italic 22px ${fonts.body}`;
    wrapText(ctx, opt.message.trim(), w - 200).slice(0, 3).forEach((line) => {
      ctx.fillText(line, w / 2, y);
      y += 32;
    });
    y += 10;
  }

  if (opt.showVenue && (opt.venue.trim() || opt.eventTime.trim())) {
    ctx.fillStyle = opt.textColor;
    ctx.font = `500 21px ${fonts.body}`;
    ctx.fillText([opt.venue.trim(), opt.eventTime.trim()].filter(Boolean).join(' · '), w / 2, Math.min(h - 86, y + 6));
  }
}
